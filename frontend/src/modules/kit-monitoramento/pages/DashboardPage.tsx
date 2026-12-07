// DASHBOARD DO MÓDULO MONITORAMENTO DE KITS (/monitoramento-kits).
// Mostra: totais (polos, kits, transferências), quantidade de municípios com e sem kits, kits por modelo,
// ranking de escolas com mais kits de mediação, escolas sem kit e as últimas transferências.
// Várias listas podem ser exportadas para Excel (botões "Exportar").
// Esta mesma página é um dos slides do Modo Painel (TV).
//
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { getStats, getTransfers } from '../api/transfers';
import { Stats, TransferRecord } from '../types';
import Modal from '@/core/components/ui/Modal';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import { Skeleton, SkeletonCard } from '@/core/components/ui/Skeleton';

export default function HomePage() {
  // stats = números vindos do servidor | recentTransfers = últimas transferências | loading = carregando
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentTransfers, setRecentTransfers] = useState<TransferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  // Controles de "ver mais / ver menos" e da janela de escolas sem kit.
  const [showAllRanking, setShowAllRanking] = useState(false);
  const [showAllSemKit, setShowAllSemKit] = useState(false);
  const [escolasSemKitOpen, setEscolasSemKitOpen] = useState(false);

  // Ao abrir: busca estatísticas e transferências ao mesmo tempo (guarda só as 10 mais recentes).
  useEffect(() => {
    Promise.all([getStats(), getTransfers()]).then(([statsRes, transfersRes]) => {
      setStats(statsRes.data);
      setRecentTransfers(transfersRes.data.slice(0, 10));
      setLoading(false);
    });
  }, []);

  // Os três cartões do topo (nome, valor e para onde levam ao clicar).
  const statCards = [
    { label: 'Polos Cadastrados', value: stats?.totalSchools, link: '/escolas' },
    { label: 'Kits Registrados', value: stats?.totalKits, link: '/monitoramento-kits/kits' },
    { label: 'Transferências', value: stats?.totalTransfers, link: '/monitoramento-kits/transferencias' },
  ];

  // Gera e baixa uma planilha Excel (xlsx) com os municípios que não têm nenhum kit.
  function exportMunicipiosSemKits() {
    if (!stats?.listaMunicipiosSemKits?.length) return;
    const rows: { Município: string; 'Total de Escolas': number; Escola: string; INEP: string; GRE: string }[] = [];
    for (const m of stats.listaMunicipiosSemKits) {
      if (m.escolas.length === 0) {
        rows.push({ Município: m.municipio, 'Total de Escolas': 0, Escola: '', INEP: '', GRE: '' });
      } else {
        for (const escola of m.escolas) {
          rows.push({ Município: m.municipio, 'Total de Escolas': m.totalEscolas, Escola: escola.name, INEP: escola.inep, GRE: escola.gre });
        }
      }
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 30 }, { wch: 18 }, { wch: 50 }, { wch: 12 }, { wch: 25 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Municípios sem Kits');
    XLSX.writeFile(wb, 'municipios_sem_kits.xlsx');
  }

  // Planilha Excel das escolas sem kit.
  function exportEscolasSemKit() {
    if (!stats?.escolasSemKit?.length) return;
    const rows = stats.escolasSemKit.map((e) => ({ Escola: e.name, INEP: e.inep, GRE: e.gre, Município: e.municipio || '' }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 50 }, { wch: 12 }, { wch: 25 }, { wch: 25 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Escolas sem Kit');
    XLSX.writeFile(wb, 'escolas_sem_kit.xlsx');
  }

  // Planilha Excel das escolas sem kit de mediação.
  function exportEscolasSemKitMediacao() {
    if (!stats?.escolasSemKitMediacao?.length) return;
    const rows = stats.escolasSemKitMediacao.map((e) => ({
      Escola: e.name,
      INEP: e.inep,
      GRE: e.gre,
      Município: e.municipio || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 50 }, { wch: 12 }, { wch: 25 }, { wch: 25 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sem Kit de Mediação');
    XLSX.writeFile(wb, 'escolas_sem_kit_mediacao.xlsx');
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral do sistema de monitoramento de kits</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
          : statCards.map((card) => (
              <Link
                key={card.label}
                to={card.link}
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow flex flex-col items-center justify-center text-center"
              >
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
              </Link>
            ))}
      </div>

      {/* Municípios stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-green-200 p-6 flex flex-col items-center justify-center text-center">
              <p className="text-sm text-gray-500">Municípios com Kits</p>
              <p className="text-3xl font-bold text-green-600 mt-1">{stats?.municipiosComKits ?? '—'}</p>
              <p className="text-xs text-gray-400 mt-1">Possuem ao menos 1 escola com kit cadastrado</p>
            </div>
            <div className="bg-white rounded-xl border border-orange-200 p-6 flex flex-col items-center justify-center text-center gap-3">
              <div>
                <p className="text-sm text-gray-500">Municípios sem Kits</p>
                <p className="text-3xl font-bold text-orange-500 mt-1">{stats?.municipiosSemKits ?? '—'}</p>
                <p className="text-xs text-gray-400 mt-1">Nenhuma escola possui kit cadastrado</p>
              </div>
              {(stats?.municipiosSemKits ?? 0) > 0 && (
                <button
                  onClick={exportMunicipiosSemKits}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium hover:bg-orange-100 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Exportar planilha
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEscolasSemKitOpen(true)}
              className="bg-white rounded-xl border border-red-200 p-6 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow cursor-pointer"
            >
              <p className="text-sm text-gray-500">Escolas sem Kit</p>
              <p className="text-3xl font-bold text-red-600 mt-1">{stats?.escolasSemKit?.length ?? '—'}</p>
              <p className="text-xs text-gray-400 mt-1">
                de {stats?.totalEscolas ?? '—'} escolas (CETI, CEJA e U.E.) · polos extras não contam
              </p>
            </button>
          </>
        )}
      </div>

      <Modal open={escolasSemKitOpen} onClose={() => setEscolasSemKitOpen(false)} title={`Escolas sem Kit: ${stats?.escolasSemKit?.length ?? 0}`} size="lg">
        <div className="flex flex-col gap-4">
          <div className="max-h-[60vh] overflow-y-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b sticky top-0">
                <tr className="text-left text-xs text-gray-500 uppercase">
                  <th className="px-4 py-2.5">Escola</th>
                  <th className="px-4 py-2.5">INEP</th>
                  <th className="px-4 py-2.5">GRE</th>
                  <th className="px-4 py-2.5">Município</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(stats?.escolasSemKit ?? []).map((e) => (
                  <tr key={`${e.inep}-${e.name}`}>
                    <td className="px-4 py-2 font-medium text-gray-900">{e.name}</td>
                    <td className="px-4 py-2 font-mono text-gray-500">{e.inep}</td>
                    <td className="px-4 py-2 text-gray-500">{e.gre || '—'}</td>
                    <td className="px-4 py-2 text-gray-500">{e.municipio || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-400">Consideradas escolas: nomes que começam com CETI, CEJA ou U.E. Os demais são polos extras.</p>
            <button
              onClick={exportEscolasSemKit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium hover:bg-orange-100 transition-colors"
            >
              Exportar planilha
            </button>
          </div>
        </div>
      </Modal>

      {/* Municípios sem kits — lista */}
      {!loading && stats && (stats.listaMunicipiosSemKits?.length ?? 0) > 0 && (
        <div className="bg-white rounded-xl border border-orange-200 mb-8">
          <div className="px-6 py-4 border-b border-orange-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Municípios sem Kits Cadastrados</h2>
              <p className="text-xs text-gray-400 mt-0.5">Municípios onde nenhuma escola possui kit registrado</p>
            </div>
            <span className="text-sm font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-3 py-0.5">
              {stats.listaMunicipiosSemKits.length} municípios
            </span>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b bg-gray-50">
                  <th className="px-6 py-3 w-8">#</th>
                  <th className="px-6 py-3">Município</th>
                  <th className="px-6 py-3 text-right">Escolas cadastradas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.listaMunicipiosSemKits.map((item, i) => (
                  <tr key={item.municipio} className="hover:bg-orange-50 transition-colors">
                    <td className="px-6 py-2.5 text-gray-400 text-xs">{i + 1}</td>
                    <td className="px-6 py-2.5 font-medium text-gray-900">{item.municipio}</td>
                    <td className="px-6 py-2.5 text-right text-gray-500">{item.totalEscolas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 border-t border-orange-100 flex justify-end">
            <button
              onClick={exportMunicipiosSemKits}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium hover:bg-orange-100 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Exportar planilha completa
            </button>
          </div>
        </div>
      )}

      {/* Kits by model */}
      {!loading && stats && stats.kitsByModel.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Kits por Modelo</h2>
          <div className="space-y-3">
            {stats.kitsByModel.map((item) => (
              <div key={item.model} className="flex items-center gap-3">
                <Badge label={item.model} variant={getModelColor(item.model)} />
                <div className="flex-1 bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-500 rounded-full h-2 transition-all"
                    style={{ width: `${Math.min(100, (item.count / (stats.totalKits || 1)) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-8 text-right">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ranking mediação */}
      {!loading && stats && (
        <div className="bg-white rounded-xl border border-gray-200 mb-8">
          <div className="px-6 py-4 border-b">
            <h2 className="text-base font-semibold text-gray-900">Top 20 Escolas — Kits de Mediação</h2>
          </div>
          {!stats.rankingMediacao || stats.rankingMediacao.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">Nenhum kit de mediação registrado</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b bg-gray-50">
                      <th className="px-6 py-3 w-8">#</th>
                      <th className="px-6 py-3">Escola</th>
                      <th className="px-6 py-3">Município</th>
                      <th className="px-6 py-3 text-right">Kits de Mediação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(showAllRanking ? stats.rankingMediacao : stats.rankingMediacao.slice(0, 10)).map((item, i) => (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 text-gray-400 font-medium">{i + 1}</td>
                        <td className="px-6 py-3 font-medium text-gray-900">{item.schoolName}</td>
                        <td className="px-6 py-3 text-gray-500">{item.municipio || '—'}</td>
                        <td className="px-6 py-3 text-right">
                          <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold text-xs">
                            {item.count}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {stats.rankingMediacao.length > 10 && (
                <div className="px-6 py-3 border-t flex justify-center">
                  <button
                    onClick={() => setShowAllRanking((v) => !v)}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {showAllRanking ? 'Recolher 10' : 'Mais escolas'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Escolas sem kit de mediação */}
      {!loading && stats && (stats.escolasSemKitMediacao?.length ?? 0) > 0 && (
        <div className="bg-white rounded-xl border border-orange-200 mb-8">
          <div className="px-6 py-4 border-b border-orange-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Polos sem Kit de Mediação</h2>
              <p className="text-xs text-gray-400 mt-0.5">Escolas que ainda não possuem nenhum Kit de Mediação Tecnológica</p>
            </div>
            <span className="text-sm font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-3 py-0.5">
              {stats.escolasSemKitMediacao.length} escolas
            </span>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b bg-gray-50">
                  <th className="px-6 py-3 w-8">#</th>
                  <th className="px-6 py-3">Escola</th>
                  <th className="px-6 py-3">INEP</th>
                  <th className="px-6 py-3">GRE</th>
                  <th className="px-6 py-3">Município</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(showAllSemKit ? stats.escolasSemKitMediacao : stats.escolasSemKitMediacao.slice(0, 10)).map((item, i) => (
                  <tr key={`${item.inep}-${item.name}`} className="hover:bg-orange-50 transition-colors">
                    <td className="px-6 py-2.5 text-gray-400 text-xs">{i + 1}</td>
                    <td className="px-6 py-2.5 font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-2.5 font-mono text-gray-500">{item.inep}</td>
                    <td className="px-6 py-2.5 text-gray-500">{item.gre || '—'}</td>
                    <td className="px-6 py-2.5 text-gray-500">{item.municipio || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 border-t border-orange-100 flex items-center justify-between">
            {stats.escolasSemKitMediacao.length > 10 ? (
              <button
                onClick={() => setShowAllSemKit((v) => !v)}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {showAllSemKit ? 'Recolher 10' : 'Mais escolas'}
              </button>
            ) : <span />}
            <button
              onClick={exportEscolasSemKitMediacao}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium hover:bg-orange-100 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Exportar planilha
            </button>
          </div>
        </div>
      )}

      {/* Recent transfers */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-base font-semibold text-gray-900">Transferências Recentes</h2>
          <Link to="/monitoramento-kits/transferencias" className="text-sm text-blue-600 hover:text-blue-700">
            Ver todas →
          </Link>
        </div>
        {loading ? (
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="px-6 py-3 flex items-center gap-4">
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        ) : recentTransfers.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">Nenhuma transferência registrada</p>
        ) : (
          <div className="divide-y">
            {recentTransfers.map((t) => (
              <div key={t.id} className="px-6 py-3 flex items-center gap-4 text-sm">
                <div className="flex-1">
                  <Link to={`/monitoramento-kits/kits/${t.kitId}`} className="font-medium text-blue-600 hover:underline font-mono text-xs">
                    {t.kit?.code ?? t.kitId.slice(0, 8)}
                  </Link>
                  <span className="text-gray-500 ml-2">
                    {t.fromSchoolName} → {t.toSchoolName}
                  </span>
                </div>
                <span className="text-gray-400 text-xs">
                  {new Date(t.transferDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
