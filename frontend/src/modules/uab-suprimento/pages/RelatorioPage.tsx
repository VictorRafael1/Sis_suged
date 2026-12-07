// RELATÓRIO DO UAB / SUPRIMENTO (/uab-suprimento/relatorio): quadro de valores por polo e trimestre
// e lista de prestações de contas pendentes, com exportação CSV e botão Imprimir.
//
import { useEffect, useMemo, useState } from 'react';
import { UabProcesso } from '../types';
import { getProcessos } from '../api/processos';
import { SITUACAO_LABEL, compareNum, downloadCsv, formatIsoDate, formatMoney, formatNumber, repasseLabel, situacao } from '../utils';
import Button from '@/core/components/ui/Button';
import Select from '@/core/components/ui/Select';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

export default function RelatorioPage() {
  const [processos, setProcessos] = useState<UabProcesso[] | null>(null);
  const [repasse, setRepasse] = useState('');
  useEffect(() => { getProcessos().then(setProcessos); }, []);

  const repasses = useMemo(() => [...new Set((processos ?? []).map((p) => p.repasse))].sort((a, b) => a - b), [processos]);

  // Agrupa os valores por polo e por trimestre e separa as prestações pendentes.
  const data = useMemo(() => {
    if (!processos) return null;
    const scope = processos.filter((p) => !repasse || p.repasse === Number(repasse));
    const porPolo = new Map<string, { gre: number | null; territorio: string | null; byRepasse: Map<number, number>; total: number }>();
    for (const p of scope) {
      const cur = porPolo.get(p.polo) ?? { gre: p.gre, territorio: p.territorio, byRepasse: new Map(), total: 0 };
      cur.byRepasse.set(p.repasse, (cur.byRepasse.get(p.repasse) ?? 0) + p.total);
      cur.total += p.total;
      porPolo.set(p.polo, cur);
    }
    const colunas = [...new Set(scope.map((p) => p.repasse))].sort((a, b) => a - b);
    const pendentes = scope
      .filter((p) => ['vencida', 'vence-breve', 'no-prazo', 'sem-prazo'].includes(situacao(p)))
      .sort((a, b) => (a.dataLimite ?? '9999').localeCompare(b.dataLimite ?? '9999') || compareNum(a.gre, b.gre));
    return { scope, colunas, polos: [...porPolo.entries()].sort((a, b) => compareNum(a[1].gre, b[1].gre) || a[0].localeCompare(b[0])), pendentes };
  }, [processos, repasse]);

  if (!data) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Relatório</h1>
        <SkeletonCard />
      </div>
    );
  }

  const totalGeral = data.scope.reduce((s, p) => s + p.total, 0);
  const totalCol = (r: number) => data.polos.reduce((s, [, v]) => s + (v.byRepasse.get(r) ?? 0), 0);

  const exportResumo = () =>
    downloadCsv(
      'uab-suprimento-por-polo.csv',
      ['GRE', 'Polo', 'Território', ...data.colunas.map(repasseLabel), 'Total'],
      data.polos.map(([polo, v]) => [v.gre, polo, v.territorio, ...data.colunas.map((r) => v.byRepasse.get(r) ?? 0), v.total]),
    );

  const exportPendentes = () =>
    downloadCsv(
      'uab-prestacoes-pendentes.csv',
      ['Trimestre', 'GRE', 'Polo', 'Coordenador', 'Processo', 'Total', 'Data limite', 'Situação'],
      data.pendentes.map((p) => [p.repasse, p.gre, p.polo, p.coordenador, p.processo, p.total, formatIsoDate(p.dataLimite), SITUACAO_LABEL[situacao(p)]]),
    );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatório</h1>
          <p className="text-gray-500 text-sm mt-1">Valores por polo e prestações de contas em aberto</p>
        </div>
        <div className="flex gap-2 items-center print:hidden">
          <Select placeholder="Todos os trimestres" options={repasses.map((r) => ({ value: String(r), label: repasseLabel(r) }))} value={repasse} onChange={(e) => setRepasse(e.target.value)} />
          <Button variant="secondary" onClick={exportResumo}>Resumo CSV</Button>
          <Button variant="secondary" onClick={exportPendentes}>Pendentes CSV</Button>
          <Button onClick={() => window.print()}>Imprimir</Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto mb-8">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">GRE</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Polo</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Território</th>
              {data.colunas.map((r) => <th key={r} className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">{repasseLabel(r)}</th>)}
              <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.polos.map(([polo, v]) => (
              <tr key={polo} className="hover:bg-gray-50">
                <td className="px-4 py-2.5 text-gray-600">{v.gre ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-900 whitespace-nowrap">{polo}</td>
                <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{v.territorio ?? '—'}</td>
                {data.colunas.map((r) => <td key={r} className="px-4 py-2.5 text-right text-gray-700">{v.byRepasse.has(r) ? formatMoney(v.byRepasse.get(r)!) : '—'}</td>)}
                <td className="px-4 py-2.5 text-right font-medium text-gray-900">{formatMoney(v.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t font-semibold">
            <tr>
              <td className="px-4 py-3" colSpan={3}>Total ({formatNumber(data.polos.length)} polos)</td>
              {data.colunas.map((r) => <td key={r} className="px-4 py-3 text-right">{formatMoney(totalCol(r))}</td>)}
              <td className="px-4 py-3 text-right">{formatMoney(totalGeral)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Prestações de contas em aberto ({data.pendentes.length})</h2>
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {['Trimestre', 'GRE', 'Polo', 'Coordenador', 'Processo', 'Total', 'Data limite', 'Situação'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.pendentes.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2.5 text-gray-600">{p.repasse}º</td>
                <td className="px-4 py-2.5 text-gray-600">{p.gre ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-900 whitespace-nowrap">{p.polo}</td>
                <td className="px-4 py-2.5 text-gray-600">{p.coordenador ?? '—'}</td>
                <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                  {p.processo && p.linkSei ? (
                    <a href={p.linkSei} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{p.processo}</a>
                  ) : (p.processo ?? '—')}
                </td>
                <td className="px-4 py-2.5 text-gray-700 whitespace-nowrap">{formatMoney(p.total)}</td>
                <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">{formatIsoDate(p.dataLimite)}</td>
                <td className={`px-4 py-2.5 ${situacao(p) === 'vencida' ? 'text-red-600 font-medium' : 'text-gray-600'}`}>{SITUACAO_LABEL[situacao(p)]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
