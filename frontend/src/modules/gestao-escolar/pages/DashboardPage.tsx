// DASHBOARD DA GESTÃO ESCOLAR: quantas escolas têm diretor em cada ano, quantas trocas houve em cada período,
// trocas por GRE e as escolas que mais trocaram de diretor. Clicar em um cartão ou barra abre a lista já filtrada.
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Registro } from '../types';
import { getRegistros } from '../api/gestao';
import { ANOS, DIRETOR, PERIODOS, calculaTrocas, formatNumber, montaHistorico, trocasDaEscola } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

const MUDANCAS = '/gestao-escolar/mudancas';

export default function DashboardPage() {
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  useEffect(() => { getRegistros().then(setRegistros); }, []);

  const stats = useMemo(() => {
    if (!registros) return null;
    const { escolas, semInep } = montaHistorico(registros);
    const trocas = calculaTrocas(escolas);
    const porAno = ANOS.map((a) => ({ ano: a, n: escolas.filter((e) => e.diretores[a]?.length).length }));
    const porPeriodo = PERIODOS.map(([de, para]) => ({
      de, para,
      comparaveis: escolas.filter((e) => e.diretores[de]?.length && e.diretores[para]?.length).length,
      trocas: trocas.filter((t) => t.de === de).length,
    }));
    const porGre = new Map<string, number>();
    trocas.forEach((t) => porGre.set(t.gre, (porGre.get(t.gre) ?? 0) + 1));
    const top = escolas.map((e) => ({ e, n: trocasDaEscola(e) })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 10);
    return {
      escolas: escolas.length, semInep, trocas: trocas.length,
      diretores: registros.filter((r) => r.funcao === DIRETOR).length,
      porAno, porPeriodo, top,
      porGre: [...porGre.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [registros]);

  if (!stats) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      </div>
    );
  }

  const maxGre = Math.max(1, ...stats.porGre.map(([, n]) => n));
  const card = 'bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center hover:border-blue-400 hover:shadow-sm transition';

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Mudanças de diretores das escolas de 2023 a 2026</p>

      <h2 className="font-semibold text-gray-900 mb-3">Escolas com diretor informado, por ano</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {stats.porAno.map(({ ano, n }) => (
          <div key={ano} className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-sm text-gray-500">{ano}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(n)}</p>
          </div>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Trocas de diretor por período</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.porPeriodo.map((p) => (
          <Link key={p.de} to={`${MUDANCAS}?periodo=${p.de}-${p.para}`} className={card}>
            <p className="text-sm text-gray-500">{p.de} → {p.para}</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{formatNumber(p.trocas)}</p>
            <p className="text-xs text-gray-500 mt-1">
              de {formatNumber(p.comparaveis)} escolas comparáveis ({p.comparaveis ? Math.round((p.trocas / p.comparaveis) * 100) : 0}%)
            </p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Trocas por GRE (2023–2026)</h3></div>
          <div className="p-5 flex flex-col gap-2">
            {stats.porGre.map(([k, n]) => (
              <Link key={k} to={`${MUDANCAS}?gre=${encodeURIComponent(k)}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
                <span className="w-48 text-gray-600 shrink-0 truncate" title={k}>{k}</span>
                <div className="flex-1 bg-gray-100 rounded h-2.5 overflow-hidden"><div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(n / maxGre) * 100}%` }} /></div>
                <span className="w-10 text-right text-gray-700">{n}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Escolas que mais trocaram de diretor</h3></div>
          <div className="p-5 flex flex-col gap-2 text-sm">
            {stats.top.length === 0 && <p className="text-gray-500">Nenhuma escola com 2 ou mais trocas.</p>}
            {stats.top.map(({ e, n }) => (
              <Link key={e.inep} to={`/gestao-escolar/historico?busca=${e.inep}`} className="flex justify-between gap-3 hover:bg-gray-50 rounded">
                <span className="truncate text-gray-700" title={e.escola}>{e.escola} <span className="text-gray-400">· {e.municipio}</span></span>
                <span className="font-medium text-gray-900 shrink-0">{n} trocas</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-6">
        {formatNumber(stats.escolas)} escolas com histórico · {formatNumber(stats.diretores)} registros de diretor.
        Nomes escritos de forma ligeiramente diferente entre os anos (acento, "DE", abreviação) contam como a mesma pessoa.
        {stats.semInep > 0 && ` ${formatNumber(stats.semInep)} registros sem INEP não entram na comparação.`}
      </p>
    </div>
  );
}
