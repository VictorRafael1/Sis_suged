// HISTÓRICO POR ESCOLA (/gestao-escolar/historico): uma linha por escola com o diretor de cada ano (2023 a 2026).
// Filtros por GRE e município, busca, "só com trocas" e exportação para CSV. Clicar na linha abre todos os registros da escola.
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EscolaHistorico, Registro } from '../types';
import { getRegistros } from '../api/gestao';
import { ANOS, PERIODOS, downloadCsv, mesmaPessoa, montaHistorico, trocasDaEscola } from '../utils';
import Button from '@/core/components/ui/Button';
import Badge from '@/core/components/ui/Badge';
import Select from '@/core/components/ui/Select';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import EscolaModal from '../components/EscolaModal';

const PAGE_SIZE = 50;

export default function HistoricoPage() {
  const [params] = useSearchParams();
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  const [search, setSearch] = useState(params.get('busca') ?? '');
  const [gre, setGre] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [soTrocas, setSoTrocas] = useState(false);
  const [page, setPage] = useState(0);
  const [aberta, setAberta] = useState<EscolaHistorico | undefined>();

  useEffect(() => { getRegistros().then(setRegistros); }, []);

  const escolas = useMemo(() => montaHistorico(registros ?? []).escolas.sort((a, b) => a.gre.localeCompare(b.gre, 'pt-BR') || a.municipio.localeCompare(b.municipio, 'pt-BR') || a.escola.localeCompare(b.escola, 'pt-BR')), [registros]);
  const unicos = (get: (e: EscolaHistorico) => string) => [...new Set(escolas.map(get).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const gres = useMemo(() => unicos((e) => e.gre), [escolas]); // eslint-disable-line react-hooks/exhaustive-deps
  const municipios = useMemo(() => unicos((e) => e.municipio), [escolas]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return escolas.filter((e) => {
      if (gre && e.gre !== gre) return false;
      if (municipio && e.municipio !== municipio) return false;
      if (soTrocas && trocasDaEscola(e) === 0) return false;
      return !term || [e.inep, e.escola, e.municipio, ...Object.values(e.diretores).flat()].some((x) => x.toLowerCase().includes(term));
    });
  }, [escolas, search, gre, municipio, soTrocas]);

  useEffect(() => { setPage(0); }, [search, gre, municipio, soTrocas]);
  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  // Destaca em amarelo o diretor de um ano que é diferente do ano anterior.
  const mudou = (e: EscolaHistorico, ano: number) => {
    const par = PERIODOS.find(([, para]) => para === ano);
    const a = par && e.diretores[par[0]];
    const d = e.diretores[ano];
    return !!(a?.length && d?.length && !a.some((x) => d.some((y) => mesmaPessoa(x, y))));
  };

  const exportCsv = () =>
    downloadCsv('historico-diretores.csv', ['INEP', 'Escola', 'GRE', 'Município', ...ANOS.map(String), 'Trocas'],
      rows.map((e) => [e.inep, e.escola, e.gre, e.municipio, ...ANOS.map((a) => (e.diretores[a] ?? []).join(' / ')), trocasDaEscola(e)]));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Histórico por escola</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {escolas.length} escola(s) · fundo amarelo = diretor diferente do ano anterior</p>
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
        <Select placeholder="Todas as GREs" options={opts(gres)} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select placeholder="Todos os municípios" options={opts(municipios)} value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-gray-700 pb-2">
          <input type="checkbox" checked={soTrocas} onChange={(e) => setSoTrocas(e.target.checked)} /> Só escolas com troca
        </label>
      </div>

      {!registros ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm"><tbody className="divide-y divide-gray-100">{Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}</tbody></table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhuma escola encontrada" description="Ajuste os filtros" />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Escola</th>
                  {ANOS.map((a) => <th key={a} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{a}</th>)}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageRows.map((e) => {
                  const n = trocasDaEscola(e);
                  return (
                    <tr key={e.inep} className="hover:bg-gray-50 cursor-pointer" onClick={() => setAberta(e)}>
                      <td className="px-4 py-3 text-gray-900 max-w-xs">
                        <p className="truncate" title={e.escola}>{e.escola}</p>
                        <p className="text-xs text-gray-500">{e.municipio} · INEP {e.inep}</p>
                      </td>
                      {ANOS.map((a) => (
                        <td key={a} className={`px-4 py-3 max-w-[12rem] truncate ${mudou(e, a) ? 'bg-yellow-50 text-gray-900' : 'text-gray-600'}`} title={(e.diretores[a] ?? []).join(' / ')}>
                          {(e.diretores[a] ?? []).join(' / ') || '—'}
                        </td>
                      ))}
                      <td className="px-4 py-3">{n > 0 && <Badge size="sm" label={`${n} troca${n > 1 ? 's' : ''}`} variant="orange" />}</td>
                    </tr>
                  );
                })}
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
