// DASHBOARD DO PRÉ-ENEM: totais por tipo de ação, alunos presenciais, visualizações e ranking por GRE.
// Também é um slide do Modo Painel (TV).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PreEnemAcao } from '../types';
import { TIPOS_ACAO } from '../constants/tipos';
import { getAcoes } from '../api/acoes';
import { formatMoney, formatNumber } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

// Identifica os campos que guardam "visualizações" (para somar).
const isViewsField = (key: string) => key === 'quantidadeDeVisualizacoes' || key === 'visualizacaoTotal';

export default function DashboardPage() {
  const [acoes, setAcoes] = useState<PreEnemAcao[] | null>(null);
  useEffect(() => { getAcoes().then(setAcoes); }, []);

  // Calcula todos os totais a partir da lista de ações (recalcula só quando as ações mudam).
  const stats = useMemo(() => {
    if (!acoes) return null;
    const porTipo = TIPOS_ACAO.map((t) => {
      const list = acoes.filter((a) => a.tipo === t.id);
      const moneyKeys = t.fields.filter((f) => f.kind === 'money').map((f) => f.key);
      return {
        tipo: t,
        total: list.length,
        alunos: list.reduce((s, a) => s + (a.alunosPresenciais ?? 0), 0),
        valor: list.reduce((s, a) => s + moneyKeys.reduce((m, k) => m + (Number(a.dados[k]) || 0), 0), 0),
        views: list.reduce((s, a) => s + Object.entries(a.dados).reduce((v, [k, x]) => v + (isViewsField(k) ? Number(x) || 0 : 0), 0), 0),
      };
    });

    const greMap = new Map<string, number>();
    acoes.forEach((a) => {
      const gre = a.gre?.replace(/\D/g, '');
      if (gre) greMap.set(gre, (greMap.get(gre) ?? 0) + 1);
    });
    const porGre = [...greMap.entries()].sort((a, b) => b[1] - a[1]);

    return {
      total: acoes.length,
      alunos: porTipo.reduce((s, t) => s + t.alunos, 0),
      valor: porTipo.reduce((s, t) => s + t.valor, 0),
      views: porTipo.reduce((s, t) => s + t.views, 0),
      municipios: new Set(acoes.map((a) => a.municipio?.trim().toLowerCase()).filter(Boolean)).size,
      porTipo,
      porGre,
    };
  }, [acoes]);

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

  const maxGre = stats.porGre[0]?.[1] ?? 1;
  const kpis = [
    { label: 'Ações Realizadas', value: formatNumber(stats.total) },
    { label: 'Alunos Presenciais', value: formatNumber(stats.alunos) },
    { label: 'Visualizações', value: formatNumber(stats.views) },
    { label: 'Municípios Sedes da Ação', value: formatNumber(stats.municipios) },
    { label: 'Valores Registrados', value: formatMoney(stats.valor) },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral das ações do Pré-Enem</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 mb-8">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center">
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1 truncate" title={k.value}>{k.value}</p>
          </div>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Por tipo de ação</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {stats.porTipo.map(({ tipo, total, alunos, valor }) => (
          <Link
            key={tipo.id}
            to={`/pre-enem/acoes/${tipo.id}`}
            className="bg-white rounded-xl border border-gray-200 p-5 text-center hover:border-blue-400 hover:shadow-sm transition"
          >
            <p className="font-medium text-gray-900">{tipo.label}</p>
            <p className={`text-2xl font-bold mt-1 ${total ? 'text-blue-600' : 'text-gray-300'}`}>{total}</p>
            <p className="text-xs text-gray-500 mt-1">
              {total === 0
                ? 'Nenhuma ação registrada'
                : `${formatNumber(alunos)} alunos${valor ? ` · ${formatMoney(valor)}` : ''}`}
            </p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Ações por GRE</h3>
        </div>
        {stats.porGre.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">Sem dados de GRE</p>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            {stats.porGre.map(([gre, count]) => (
              <div key={gre} className="flex items-center gap-3 text-sm">
                <span className="w-12 text-gray-600 shrink-0">{gre}ª GRE</span>
                <div className="flex-1 bg-gray-100 rounded h-2.5">
                  <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(count / maxGre) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-gray-700">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
