// DASHBOARD DO GESTORES ESCOLAR: total de gestores, situação educacional, pendências de cadastro (telefone, e-mail,
// situação) e gestores por GRE. Clicar em um cartão ou barra abre a lista já filtrada.
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gestor } from '../types';
import { getGestores } from '../api/gestores';
import { PENDENCIA_LABEL, Pendencia, SITUACAO_SEM, formatNumber, pendencias } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

const LISTA = '/gestores-escolar/gestores';

export default function DashboardPage() {
  const [gestores, setGestores] = useState<Gestor[] | null>(null);
  useEffect(() => { getGestores().then(setGestores); }, []);

  // Soma os gestores por GRE e situação, e conta cada pendência de cadastro.
  const stats = useMemo(() => {
    if (!gestores) return null;
    const conta = (key: (g: Gestor) => string) => {
      const m = new Map<string, number>();
      for (const g of gestores) m.set(key(g), (m.get(key(g)) ?? 0) + 1);
      return [...m.entries()];
    };
    const porPendencia = Object.fromEntries((Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((k) => [k, 0])) as Record<Pendencia, number>;
    for (const g of gestores) pendencias(g).forEach((p) => { porPendencia[p] += 1; });
    return {
      total: gestores.length,
      municipios: new Set(gestores.map((g) => g.municipio)).size,
      gres: new Set(gestores.map((g) => g.gre)).size,
      porGre: conta((g) => g.gre).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')),
      porSituacao: conta((g) => g.situacao).sort((a, b) => b[1] - a[1]),
      porPendencia,
    };
  }, [gestores]);

  if (!stats) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const maxGre = Math.max(1, ...stats.porGre.map(([, n]) => n));
  const card = 'bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center hover:border-blue-400 hover:shadow-sm transition';

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral dos gestores das escolas e unidades</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Link to={LISTA} className={card}>
          <p className="text-sm text-gray-500">Gestores</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(stats.total)}</p>
        </Link>
        <Link to={LISTA} className={card}>
          <p className="text-sm text-gray-500">GREs</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(stats.gres)}</p>
        </Link>
        <Link to={LISTA} className={card}>
          <p className="text-sm text-gray-500">Municípios</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(stats.municipios)}</p>
        </Link>
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Situação educacional</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.porSituacao.map(([s, n]) => (
          <Link key={s} to={`${LISTA}?situacao=${encodeURIComponent(s)}`} className={card}>
            <p className="font-medium text-gray-900">{s === SITUACAO_SEM ? 'Sem situação na SEDUC' : s}</p>
            <p className={`text-2xl font-bold mt-1 ${s === SITUACAO_SEM ? 'text-gray-500' : 'text-blue-600'}`}>{formatNumber(n)}</p>
          </Link>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Pendências de cadastro</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {(Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((p) => (
          <Link key={p} to={`${LISTA}?pendencia=${p}`} className={card}>
            <p className="text-sm font-medium text-gray-900">{PENDENCIA_LABEL[p]}</p>
            <p className={`text-2xl font-bold mt-1 ${stats.porPendencia[p] ? 'text-red-600' : 'text-gray-300'}`}>{formatNumber(stats.porPendencia[p])}</p>
          </Link>
        ))}
      </div>

      <div>
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Gestores por GRE</h3></div>
          <div className="p-5 flex flex-col gap-2">
            {stats.porGre.map(([k, n]) => (
              <Link key={k} to={`${LISTA}?gre=${encodeURIComponent(k)}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
                <span className="w-56 text-gray-600 shrink-0 truncate" title={k}>{k}</span>
                <div className="flex-1 bg-gray-100 rounded h-2.5 overflow-hidden">
                  <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(n / maxGre) * 100}%` }} />
                </div>
                <span className="w-10 text-right text-gray-700">{n}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
