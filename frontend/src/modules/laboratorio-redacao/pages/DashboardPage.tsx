// DASHBOARD DO LABORATÓRIO DE REDAÇÃO: totais, média das notas, média por competência (C1 a C5),
// distribuição por faixa de nota, GREs, professores mais ativos e escolas com melhor média.
// Dá para filtrar por GRE. Clicar em uma GRE ou professor abre o detalhe. Também é um slide do Modo Painel (TV).
//
import { useEffect, useState } from 'react';
import { LabStats, COMPETENCIAS } from '../types';
import { getFiltros, getStats } from '../api/redacoes';
import { formatMedia, formatNumber, notaClasses } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';
import Modal from '@/core/components/ui/Modal';
import CorretorDetail from '../components/CorretorDetail';
import GreDetail from '../components/GreDetail';

// Barra horizontal proporcional (value em relação ao max).
function Bar({ value, max, color = 'bg-blue-500' }: { value: number; max: number; color?: string }) {
  return (
    <div className="flex-1 bg-gray-100 rounded h-2.5">
      <div className={`${color} h-2.5 rounded`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  );
}

// Cartão com título usado para agrupar cada bloco do dashboard.
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-5 py-4 border-b">
        <h3 className="font-semibold text-gray-900">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export default function DashboardPage() {
  // gres = opções do filtro | gre = GRE escolhida | stats = números | corretor/greAberta = detalhes abertos
  const [gres, setGres] = useState<number[]>([]);
  const [gre, setGre] = useState('');
  const [stats, setStats] = useState<LabStats | null>(null);
  const [corretor, setCorretor] = useState<string | undefined>();
  const [greAberta, setGreAberta] = useState<number | undefined>();

  // Carrega as GREs disponíveis para o filtro.
  useEffect(() => { getFiltros().then((f) => setGres(f.gres)); }, []);
  // Recarrega as estatísticas sempre que a GRE escolhida muda.
  useEffect(() => {
    setStats(null);
    getStats(gre).then(setStats);
  }, [gre]);

  const header = (
    <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do Laboratório de Redação</p>
      </div>
      <select
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={gre}
        onChange={(e) => setGre(e.target.value)}
      >
        <option value="">Todas as GREs</option>
        {gres.map((g) => <option key={g} value={g}>{g}ª GRE</option>)}
      </select>
    </div>
  );

  if (!stats) {
    return (
      <div className="p-8">
        {header}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  // Calcula porcentagem sobre o total de redações.
  const pct = (n: number) => (stats.total ? `${Math.round((n / stats.total) * 100)}%` : '0%');
  const kpis = [
    { label: 'Redações Corrigidas', value: formatNumber(stats.total) },
    { label: 'Alunos', value: formatNumber(stats.alunos) },
    { label: 'Escolas', value: formatNumber(stats.escolas) },
    { label: 'Nota Final Média', value: formatMedia(stats.mediaFinal) },
    { label: 'Corrigidas por IA', value: `${formatNumber(stats.ia)} (${pct(stats.ia)})` },
    { label: 'Corrigidas por Professores', value: `${formatNumber(stats.professor)} (${pct(stats.professor)})` },
  ];
  const maxFaixa = Math.max(...stats.faixas.map((f) => f.total), 1);
  const maxGre = Math.max(...stats.porGre.map((g) => g.total), 1);

  return (
    <div className="p-8">
      {header}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4 mb-8">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center">
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1 truncate" title={k.value}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Panel title="Distribuição das notas finais">
          <div className="flex flex-col gap-3">
            {stats.faixas.map((f) => (
              <div key={f.faixa} className="flex items-center gap-3 text-sm">
                <span className="w-16 text-gray-600 shrink-0">{f.faixa}</span>
                <Bar value={f.total} max={maxFaixa} />
                <span className="w-24 text-right text-gray-700 shrink-0">{formatNumber(f.total)} ({pct(f.total)})</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Média por competência (0 a 200)">
          <div className="flex flex-col gap-3">
            {COMPETENCIAS.map((c, i) => (
              <div key={c.key} className="flex items-center gap-3 text-sm">
                <span className="w-44 text-gray-600 shrink-0">{c.label}</span>
                <Bar value={stats.competencias[i] ?? 0} max={200} color="bg-green-500" />
                <span className="w-12 text-right text-gray-700 shrink-0">{formatMedia(stats.competencias[i])}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {!gre && (
        <div className="mb-6">
          <Panel title="Desempenho por GRE">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase">
                    <th className="pb-2 font-medium">GRE</th>
                    <th className="pb-2 w-1/2"></th>
                    <th className="pb-2 font-medium text-right">Redações</th>
                    <th className="pb-2 font-medium text-right">Nota média</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats.porGre.map((g) => (
                    <tr key={g.gre}>
                      <td className="py-2 whitespace-nowrap">
                        <button type="button" className="text-blue-600 hover:underline" onClick={() => setGreAberta(g.gre)}>
                          {g.gre}ª GRE
                        </button>
                      </td>
                      <td className="py-2 pr-3"><Bar value={g.total} max={maxGre} /></td>
                      <td className="py-2 text-right text-gray-700">{formatNumber(g.total)}</td>
                      <td className="py-2 text-right">
                        <span className={`px-2 py-0.5 rounded font-semibold ${notaClasses(g.media)}`}>{formatMedia(g.media)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      <div className="mb-6">

        <Panel title="Escolas com melhor média">
          {stats.escolasTop.length === 0 ? (
            <p className="text-center text-gray-400 text-sm">Nenhuma escola com 20 redações ou mais </p>
          ) : (
            <table className="w-full text-sm"  >
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase">
                  <th className="pb-2 font-medium">Escola</th>
                  <th className="pb-2 font-medium text-right">Redações</th>
                  <th className="pb-2 font-medium text-right">Nota média</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.escolasTop.map((e) => (
                  <tr key={e.escola}>
                    <td className="py-2 text-gray-800">{e.escola}{e.gre ? <span className="text-gray-400"> · {e.gre}ª GRE</span> : null}</td>
                    <td className="py-2 text-right text-gray-700">{formatNumber(e.total)}</td>
                    <td className="py-2 text-right text-gray-700">{formatMedia(e.media)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      {/* Janelas de detalhe da GRE e do professor */}
      <Modal open={greAberta !== undefined} onClose={() => setGreAberta(undefined)} title="Professores da GRE" size="lg">
        {greAberta !== undefined && <GreDetail gre={greAberta} />}
      </Modal>

      {/* Detalhe do professor */}
      <Modal open={!!corretor} onClose={() => setCorretor(undefined)} title="Detalhes do professor" size="lg">
        {corretor && <CorretorDetail nome={corretor} />}
      </Modal>
    </div>
  );
}
