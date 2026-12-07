// DASHBOARD DO CACE: total de conselhos, regulares e com pendências (assinatura, ata, calendário,
// composição e mandato vencido), por GRE e por território. Clicar em um cartão abre o detalhamento.
// Também é um slide do Modo Painel (TV).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaceConselho } from '../types';
import { getConselhos } from '../api/conselhos';
import { PENDENCIA_LABEL, Pendencia, compareGre, formatNumber, pendencias } from '../utils';
import Modal from '@/core/components/ui/Modal';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

// Conteúdo da janela de detalhamento (título, link, cabeçalhos e linhas da tabela).
interface Detalhe {
  title: string;
  link: string;
  headers: string[];
  rows: (string | number)[][];
}

export default function DashboardPage() {
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  const [conselhos, setConselhos] = useState<CaceConselho[] | null>(null);
  useEffect(() => { getConselhos().then(setConselhos); }, []);

  // Calcula os totais a partir da lista de conselhos.
  const stats = useMemo(() => {
    if (!conselhos) return null;
    const porPendencia = Object.fromEntries((Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((k) => [k, 0])) as Record<Pendencia, number>;
    let regulares = 0;
    const porGre = new Map<string, { total: number; regulares: number }>();
    const porTerritorio = new Map<string, { total: number; regulares: number }>();
    for (const c of conselhos) {
      const p = pendencias(c);
      p.forEach((k) => { porPendencia[k] += 1; });
      if (p.length === 0) regulares += 1;
      for (const [map, key] of [[porGre, c.gre], [porTerritorio, c.territorio]] as const) {
        if (!key) continue;
        const cur = map.get(key) ?? { total: 0, regulares: 0 };
        cur.total += 1;
        if (p.length === 0) cur.regulares += 1;
        map.set(key, cur);
      }
    }
    return {
      total: conselhos.length,
      regulares,
      estudantes: conselhos.reduce((s, c) => s + (c.estudantes ?? 0), 0),
      conselheiros: conselhos.reduce((s, c) => s + (c.conselheiros ?? 0), 0),
      municipios: new Set(conselhos.map((c) => c.municipio?.trim().toUpperCase()).filter(Boolean)).size,
      porPendencia,
      porGre: [...porGre.entries()].sort((a, b) => compareGre(a[0], b[0])),
      porTerritorio: [...porTerritorio.entries()].sort((a, b) => b[1].total - a[1].total),
    };
  }, [conselhos]);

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

  const lista = conselhos ?? [];
  // Agrupa os conselhos por uma chave (GRE ou território) e soma valores.
  const agrupar = (key: (c: CaceConselho) => string | null, valor: (c: CaceConselho) => number[]) => {
    const map = new Map<string, number[]>();
    for (const c of lista) {
      const k = key(c) ?? 'Sem informação';
      const cur = map.get(k) ?? [];
      valor(c).forEach((v, i) => { cur[i] = (cur[i] ?? 0) + v; });
      map.set(k, cur);
    }
    return [...map.entries()];
  };
  // Monta a tabela de detalhamento por GRE.
  const porGreDetalhe = (headers: string[], valor: (c: CaceConselho) => number[], total = true): Pick<Detalhe, 'headers' | 'rows'> => {
    const entries = agrupar((c) => (c.gre ? `${c.gre} GRE` : null), valor).sort((a, b) => compareGre(a[0], b[0]));
    const rows = entries.map(([k, v]) => [k, ...v.map(formatNumber)]);
    if (total) {
      const sum = headers.slice(1).map((_, i) => formatNumber(entries.reduce((s, [, v]) => s + (v[i] ?? 0), 0)));
      rows.push(['Total', ...sum]);
    }
    return { headers, rows };
  };

  // Os cartões do topo (cada um com o detalhamento que abre ao clicar).
  const kpis: { label: string; value: string; detalhe: Detalhe }[] = [
    {
      label: 'Conselhos Escolares',
      value: formatNumber(stats.total),
      detalhe: {
        title: 'Conselhos Escolares por território',
        link: '/cace/conselhos',
        headers: ['Território', 'Conselhos', 'Regulares'],
        rows: stats.porTerritorio.map(([k, v]) => [k, formatNumber(v.total), formatNumber(v.regulares)]),
      },
    },
    {
      label: 'Regulares (sem pendências)',
      value: `${formatNumber(stats.regulares)} (${Math.round((stats.regulares / (stats.total || 1)) * 100)}%)`,
      detalhe: {
        title: 'Conselhos regulares por GRE',
        link: '/cace/conselhos?pendencia=regular',
        ...porGreDetalhe(['GRE', 'Regulares', 'Total'], (c) => [pendencias(c).length === 0 ? 1 : 0, 1]),
      },
    },
    {
      label: 'Conselheiros',
      value: formatNumber(stats.conselheiros),
      detalhe: { title: 'Conselheiros por GRE', link: '/cace/conselhos', ...porGreDetalhe(['GRE', 'Conselheiros'], (c) => [c.conselheiros ?? 0]) },
    },
    {
      label: 'Estudantes',
      value: formatNumber(stats.estudantes),
      detalhe: { title: 'Estudantes por GRE', link: '/cace/conselhos', ...porGreDetalhe(['GRE', 'Estudantes'], (c) => [c.estudantes ?? 0]) },
    },
    {
      label: 'Municípios',
      value: formatNumber(stats.municipios),
      detalhe: {
        title: 'Municípios com conselhos',
        link: '/cace/conselhos',
        headers: ['Município', 'GRE', 'Conselhos'],
        rows: [...lista.reduce((m, c) => {
          const k = c.municipio?.trim().toUpperCase();
          if (!k) return m;
          const cur = m.get(k) ?? { gre: c.gre ?? '—', n: 0 };
          cur.n += 1;
          return m.set(k, cur);
        }, new Map<string, { gre: string; n: number }>())]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([k, v]) => [k, v.gre, v.n]),
      },
    },
  ];

  // Desenha um gráfico de barras por GRE/território.
  const bars = (title: string, data: [string, { total: number; regulares: number }][], suffix: string, filterKey: 'gre' | 'territorio') => {
    const max = Math.max(1, ...data.map(([, v]) => v.total));
    return (
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">{title}</h3></div>
        <div className="p-5 flex flex-col gap-2">
          {data.map(([key, v]) => (
            <Link key={key} to={`/cace/conselhos?${filterKey}=${encodeURIComponent(key)}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
              <span className="w-28 text-gray-600 shrink-0 truncate" title={key}>{key}{suffix}</span>
              <div className="flex-1 bg-gray-100 rounded h-2.5 overflow-hidden">
                <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(v.total / max) * 100}%` }} />
              </div>
              <span className="w-20 text-right text-gray-700">{v.regulares}/{v.total}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral dos conselhos escolares (CACE)</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 mb-8">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setDetalhe(k.detalhe)}
            className="bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center hover:border-blue-400 hover:shadow-sm transition cursor-pointer"
          >
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1 truncate" title={k.value}>{k.value}</p>
          </button>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Pendências</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {(Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((k) => (
          <Link
            key={k}
            to={`/cace/conselhos?pendencia=${k}`}
            className="bg-white rounded-xl border border-gray-200 p-5 text-center hover:border-blue-400 hover:shadow-sm transition"
          >
            <p className="font-medium text-gray-900">{PENDENCIA_LABEL[k]}</p>
            <p className={`text-2xl font-bold mt-1 ${stats.porPendencia[k] ? 'text-red-600' : 'text-gray-300'}`}>{formatNumber(stats.porPendencia[k])}</p>
          </Link>
        ))}
      </div>

      <p className="text-xs text-gray-500 mb-3">Nas barras: conselhos regulares / total. Clique para filtrar a lista.</p>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {bars('Por território', stats.porTerritorio, '', 'territorio')}
        {bars('Por GRE', stats.porGre, ' GRE', 'gre')}
      </div>

      {/* Janela de detalhamento do cartão clicado */}
      <Modal open={!!detalhe} onClose={() => setDetalhe(null)} title={detalhe?.title ?? ''} size="lg">
        {detalhe && (
          <div className="flex flex-col gap-4">
            <div className="max-h-[60vh] overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    {detalhe.headers.map((h, i) => (
                      <th key={h} className={`px-4 py-2.5 text-xs font-medium text-gray-500 uppercase ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {detalhe.rows.map((r) => (
                    <tr key={String(r[0])} className={r[0] === 'Total' ? 'font-semibold bg-gray-50' : ''}>
                      {r.map((cell, i) => (
                        <td key={i} className={`px-4 py-2 text-gray-700 ${i === 0 ? '' : 'text-right'}`}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <Link to={detalhe.link} className="text-sm font-medium text-blue-700 hover:underline">Ver lista de conselhos →</Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
