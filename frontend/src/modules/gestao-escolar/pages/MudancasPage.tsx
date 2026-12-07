// LISTA DE MUDANÇAS DE DIRETOR (/gestao-escolar/mudancas): uma linha por troca entre dois anos seguidos,
// com filtros por período, GRE e município, busca, exportação para CSV e janela com o histórico da escola.
// Os filtros podem vir pela URL (usados pelo dashboard).
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EscolaHistorico, Registro, Troca } from '../types';
import { getRegistros } from '../api/gestao';
import { PERIODOS, calculaTrocas, downloadCsv, montaHistorico } from '../utils';
import Button from '@/core/components/ui/Button';
import Select from '@/core/components/ui/Select';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import EscolaModal from '../components/EscolaModal';

const PAGE_SIZE = 50;

export default function MudancasPage() {
  const [params] = useSearchParams();
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  const [search, setSearch] = useState('');
  const [periodo, setPeriodo] = useState(params.get('periodo') ?? '');
  const [gre, setGre] = useState(params.get('gre') ?? '');
  const [municipio, setMunicipio] = useState('');
  const [page, setPage] = useState(0);
  const [aberta, setAberta] = useState<EscolaHistorico | undefined>();

  useEffect(() => { getRegistros().then(setRegistros); }, []);

  const { escolas, trocas } = useMemo(() => {
    const { escolas } = montaHistorico(registros ?? []);
    return { escolas, trocas: calculaTrocas(escolas) };
  }, [registros]);

  const unicos = (get: (t: Troca) => string) => [...new Set(trocas.map(get).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const gres = useMemo(() => unicos((t) => t.gre), [trocas]); // eslint-disable-line react-hooks/exhaustive-deps
  const municipios = useMemo(() => unicos((t) => t.municipio), [trocas]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return trocas.filter((t) => {
      if (periodo && `${t.de}-${t.para}` !== periodo) return false;
      if (gre && t.gre !== gre) return false;
      if (municipio && t.municipio !== municipio) return false;
      return !term || [t.inep, t.escola, t.municipio, t.nomeDe, t.nomePara].some((x) => x.toLowerCase().includes(term));
    });
  }, [trocas, search, periodo, gre, municipio]);

  useEffect(() => { setPage(0); }, [search, periodo, gre, municipio]);
  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  const exportCsv = () =>
    downloadCsv('mudancas-diretores.csv', ['Período', 'INEP', 'Escola', 'GRE', 'Município', 'Diretor anterior', 'Novo diretor'],
      rows.map((t) => [`${t.de} → ${t.para}`, t.inep, t.escola, t.gre, t.municipio, t.nomeDe, t.nomePara]));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mudanças de diretor</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {trocas.length} troca(s)</p>
        </div>
        <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>Exportar CSV</Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por escola, diretor, INEP, município..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select placeholder="Todos os períodos" options={PERIODOS.map(([de, para]) => ({ value: `${de}-${para}`, label: `${de} → ${para}` }))} value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        <Select placeholder="Todas as GREs" options={opts(gres)} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select placeholder="Todos os municípios" options={opts(municipios)} value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
      </div>

      {!registros ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm"><tbody className="divide-y divide-gray-100">{Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}</tbody></table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhuma mudança encontrada" description="Ajuste os filtros" />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Período', 'Escola', 'GRE / município', 'Diretor anterior', 'Novo diretor'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageRows.map((t) => (
                  <tr key={`${t.inep}-${t.de}`} className="hover:bg-gray-50 cursor-pointer" onClick={() => setAberta(escolas.find((e) => e.inep === t.inep))}>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600">{t.de} → {t.para}</td>
                    <td className="px-4 py-3 text-gray-900 max-w-xs"><p className="truncate" title={t.escola}>{t.escola}</p><p className="text-xs text-gray-500">INEP {t.inep}</p></td>
                    <td className="px-4 py-3 text-gray-600"><p>{t.gre}</p><p className="text-xs">{t.municipio}</p></td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={t.nomeDe}>{t.nomeDe}</td>
                    <td className="px-4 py-3 text-gray-900 max-w-xs truncate" title={t.nomePara}>{t.nomePara}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-3 mt-4 text-sm text-gray-600">
              <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</Button>
              <span>Página {page + 1} de {pages}</span>
              <Button variant="secondary" size="sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Próxima</Button>
            </div>
          )}
        </>
      )}
      <EscolaModal escola={aberta} onClose={() => setAberta(undefined)} />
    </div>
  );
}
