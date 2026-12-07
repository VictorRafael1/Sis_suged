// RELATÓRIO DO CACE (/cace/relatorio): resumo por GRE e lista de conselhos com pendências, com
// exportação em CSV e botão Imprimir. Pode ser filtrado por território.
//
import { useEffect, useMemo, useState } from 'react';
import { CaceConselho } from '../types';
import { getConselhos } from '../api/conselhos';
import { PENDENCIA_LABEL, Pendencia, compareGre, diasEmAtraso, downloadCsv, formatIsoDate, formatNumber, pendencias } from '../utils';
import Button from '@/core/components/ui/Button';
import Select from '@/core/components/ui/Select';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

const KEYS = Object.keys(PENDENCIA_LABEL) as Pendencia[];

export default function RelatorioPage() {
  const [conselhos, setConselhos] = useState<CaceConselho[] | null>(null);
  const [territorio, setTerritorio] = useState('');
  useEffect(() => { getConselhos().then(setConselhos); }, []);

  const territorios = useMemo(
    () => [...new Set((conselhos ?? []).map((c) => c.territorio).filter(Boolean) as string[])].sort(),
    [conselhos],
  );

  // Agrupa por GRE e conta cada tipo de pendência.
  const data = useMemo(() => {
    if (!conselhos) return null;
    const scope = conselhos.filter((c) => !territorio || c.territorio === territorio);
    const porGre = new Map<string, { total: number; regulares: number } & Record<Pendencia, number>>();
    for (const c of scope) {
      const key = c.gre ?? 'Sem GRE';
      const cur = porGre.get(key) ?? { total: 0, regulares: 0, ...Object.fromEntries(KEYS.map((k) => [k, 0])) } as never;
      const p = pendencias(c);
      cur.total += 1;
      if (!p.length) cur.regulares += 1;
      p.forEach((k) => { cur[k] += 1; });
      porGre.set(key, cur);
    }
    const comPendencia = scope
      .map((c) => ({ c, p: pendencias(c) }))
      .filter((x) => x.p.length > 0)
      .sort((a, b) => b.p.length - a.p.length || compareGre(a.c.gre ?? '', b.c.gre ?? ''));
    return { scope, linhas: [...porGre.entries()].sort((a, b) => compareGre(a[0], b[0])), comPendencia };
  }, [conselhos, territorio]);

  if (!data) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Relatório</h1>
        <SkeletonCard />
      </div>
    );
  }

  // Soma geral das colunas.
  const totals = data.linhas.reduce(
    (acc, [, v]) => {
      acc.total += v.total;
      acc.regulares += v.regulares;
      KEYS.forEach((k) => { acc[k] += v[k]; });
      return acc;
    },
    { total: 0, regulares: 0, ...Object.fromEntries(KEYS.map((k) => [k, 0])) } as { total: number; regulares: number } & Record<Pendencia, number>,
  );

  const exportResumo = () =>
    downloadCsv(
      'cace-resumo-por-gre.csv',
      ['GRE', 'Conselhos', 'Regulares', ...KEYS.map((k) => PENDENCIA_LABEL[k])],
      data.linhas.map(([gre, v]) => [gre, v.total, v.regulares, ...KEYS.map((k) => v[k])]),
    );

  const exportPendencias = () =>
    downloadCsv(
      'cace-pendencias.csv',
      ['INEP', 'Território', 'GRE', 'Município', 'Entidade', 'Pendências', 'Término da vigência', 'Dias em atraso', 'Observação'],
      data.comPendencia.map(({ c, p }) => [c.inep, c.territorio, c.gre, c.municipio, c.entidade, p.map((k) => PENDENCIA_LABEL[k]).join(' | '), formatIsoDate(c.vigenciaFim), diasEmAtraso(c.vigenciaFim), c.observacao]),
    );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatório</h1>
          <p className="text-gray-500 text-sm mt-1">Situação dos conselhos escolares por GRE</p>
        </div>
        <div className="flex gap-2 items-center print:hidden">
          <Select placeholder="Todos os territórios" options={territorios.map((t) => ({ value: t, label: t }))} value={territorio} onChange={(e) => setTerritorio(e.target.value)} />
          <Button variant="secondary" onClick={exportResumo}>Resumo CSV</Button>
          <Button variant="secondary" onClick={exportPendencias}>Pendências CSV</Button>
          <Button onClick={() => window.print()}>Imprimir</Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto mb-8">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">GRE</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Conselhos</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Regulares</th>
              {KEYS.map((k) => (
                <th key={k} className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">{PENDENCIA_LABEL[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.linhas.map(([gre, v]) => (
              <tr key={gre} className="hover:bg-gray-50">
                <td className="px-4 py-2.5 text-gray-900 whitespace-nowrap">{gre === 'Sem GRE' ? gre : `${gre} GRE`}</td>
                <td className="px-4 py-2.5 text-right text-gray-700">{formatNumber(v.total)}</td>
                <td className="px-4 py-2.5 text-right text-green-700">{formatNumber(v.regulares)}</td>
                {KEYS.map((k) => (
                  <td key={k} className={`px-4 py-2.5 text-right ${v[k] ? 'text-red-600' : 'text-gray-300'}`}>{formatNumber(v[k])}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t font-semibold">
            <tr>
              <td className="px-4 py-3">Total</td>
              <td className="px-4 py-3 text-right">{formatNumber(totals.total)}</td>
              <td className="px-4 py-3 text-right text-green-700">{formatNumber(totals.regulares)}</td>
              {KEYS.map((k) => <td key={k} className="px-4 py-3 text-right">{formatNumber(totals[k])}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Conselhos com pendências ({data.comPendencia.length})</h2>
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['GRE', 'Município', 'Entidade', 'Pendências', 'Observação'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.comPendencia.map(({ c, p }) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{c.gre ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{c.municipio ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-900">{c.entidade}</td>
                <td className="px-4 py-2.5 text-red-600">{p.map((k) => PENDENCIA_LABEL[k]).join(', ')}</td>
                <td className="px-4 py-2.5 text-gray-500 max-w-md">{c.observacao ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
