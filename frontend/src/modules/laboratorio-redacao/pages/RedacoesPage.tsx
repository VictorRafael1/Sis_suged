// LISTA DE REDAÇÕES (/laboratorio-redacao/redacoes): tabela paginada com busca por aluno/escola/município,
// filtros (GRE, tipo de correção, professor, faixa de nota) e ordenação. Clicar em uma linha abre o detalhe.
//
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Filtros, RedacoesPage as RedacoesResult, RedacoesQuery } from '../types';
import { getFiltros, getRedacoes } from '../api/redacoes';
import { formatIsoDate, formatNumber, notaClasses } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import Badge from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import RedacaoDetail from '../components/RedacaoDetail';
import DoubleScroll from '../components/DoubleScroll';
import ImportLabModal from '../components/ImportLabModal';

const selectClass = 'border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function RedacoesPage() {
  const { isMaster } = useAuth();
  const [importOpen, setImportOpen] = useState(false);
  const [filtros, setFiltros] = useState<Filtros>({ gres: [], corretores: [] });
  const [searchParams] = useSearchParams();
  // query = tudo que é enviado ao servidor (página, ordem, filtros). Pode vir preenchida pela URL (?corretor=).
  const [query, setQuery] = useState<RedacoesQuery>({ page: 1, ordem: 'envio_desc', corretor: searchParams.get('corretor') ?? undefined });
  const [search, setSearch] = useState('');
  // result = página de resultados recebida | selectedId = redação aberta no detalhe.
  const [result, setResult] = useState<RedacoesResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | undefined>();

  useEffect(() => { getFiltros().then(setFiltros); }, []);

  // Espera 300 ms depois da última tecla antes de buscar, para não consultar a cada letra.
  // Busca por texto com debounce para não consultar a cada tecla
  useEffect(() => {
    const t = setTimeout(() => setQuery((q) => ({ ...q, search, page: 1 })), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    getRedacoes(query).then((r) => { if (!cancelled) setResult(r); });
    return () => { cancelled = true; };
  }, [query]);

  // Muda um filtro e volta para a página 1.
  const setFilter = (key: keyof RedacoesQuery, value: string) => setQuery((q) => ({ ...q, [key]: value, page: 1 }));
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Redações</h1>
          <p className="text-gray-500 text-sm mt-1">
            {result ? `${formatNumber(result.total)} redação(ões) encontrada(s)` : 'Carregando...'}
          </p>
        </div>
        {isMaster && <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar Relatório</Button>}
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar aluno, escola ou município..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className={selectClass} value={query.gre ?? ''} onChange={(e) => setFilter('gre', e.target.value)}>
          <option value="">Todas as GREs</option>
          {filtros.gres.map((g) => <option key={g} value={g}>{g}ª GRE</option>)}
        </select>
        <select className={selectClass} value={query.correcao ?? ''} onChange={(e) => setFilter('correcao', e.target.value)}>
          <option value="">Todas as correções</option>
          <option value="IA">Só IA (sem professor)</option>
          <option value="PROFESSOR">IA + professor</option>
        </select>
        <select className={selectClass} value={query.corretor ?? ''} onChange={(e) => setFilter('corretor', e.target.value)}>
          <option value="">Todos os professores</option>
          {filtros.corretores.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          type="number" min={0} max={1000} step={20} placeholder="Nota mín."
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={query.notaMin ?? ''} onChange={(e) => setFilter('notaMin', e.target.value)}
        />
        <input
          type="number" min={0} max={1000} step={20} placeholder="Nota máx."
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={query.notaMax ?? ''} onChange={(e) => setFilter('notaMax', e.target.value)}
        />
        <select className={selectClass} value={query.ordem} onChange={(e) => setFilter('ordem', e.target.value)}>
          <option value="envio_desc">Mais recentes</option>
          <option value="nota_desc">Maior nota</option>
          <option value="nota_asc">Menor nota</option>
          <option value="aluno">Aluno (A–Z)</option>
        </select>
      </div>

      {!result ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
            </tbody>
          </table>
        </div>
      ) : result.items.length === 0 ? (
        <EmptyState message="Nenhuma redação encontrada" description="Ajuste os filtros para ver resultados" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <DoubleScroll>
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {[
                    ['Aluno / Envio', ''], ['Escola / GRE', ''], ['Correção', ''],
                    ['C1', 'Competência 1'], ['C2', 'Competência 2'], ['C3', 'Competência 3'], ['C4', 'Competência 4'], ['C5', 'Competência 5'],
                    ['Prof.', 'Nota professor'], ['IA', 'Nota IA'], ['Final', 'Nota final (média)'],
                  ].map(([h, title]) => (
                    <th key={h} title={title} className="text-left px-2 py-3 font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                  <th className="px-2 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {result.items.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-2 py-2 min-w-[140px]">
                      <p className="font-medium text-gray-900 text-sm break-words">{r.aluno}</p>
                      <p className="text-gray-500">{formatIsoDate(r.envio)}</p>
                    </td>
                    <td className="px-2 py-2 min-w-[140px]">
                      <p className="text-gray-700 break-words">{r.escolaSede ?? r.escolaMatricula ?? '—'}</p>
                      <p className="text-gray-500">{r.gre ? `${r.gre}ª GRE` : 'Sem GRE'}</p>
                    </td>
                    <td className="px-2 py-2">
                      <Badge label={r.correcao === 'IA' ? 'Só IA' : 'IA + Prof.'} variant={r.correcao === 'IA' ? 'gray' : 'green'} size="sm" />
                    </td>
                    {[r.c1Nota, r.c2Nota, r.c3Nota, r.c4Nota, r.c5Nota, r.notaProfessor, r.notaIa].map((n, i) => (
                      <td key={i} className="px-2 py-2 text-gray-600">{n}</td>
                    ))}
                    <td className="px-2 py-2">
                      <span className={`px-1.5 py-0.5 rounded font-semibold ${notaClasses(r.notaFinal)}`}>{r.notaFinal}</span>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(r.id)}>Ver</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DoubleScroll>
        </div>
      )}

      {result && result.total > 0 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          <span>Página {result.page} de {formatNumber(totalPages)}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={result.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}>Anterior</Button>
            <Button variant="secondary" size="sm" disabled={result.page >= totalPages} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}>Próxima</Button>
          </div>
        </div>
      )}

      {/* Importação do relatório da plataforma (só MASTER) */}
      {isMaster && (
        <ImportLabModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onSuccess={() => { getFiltros().then(setFiltros); setQuery((q) => ({ ...q, page: 1 })); }}
        />
      )}

      {/* Janela de detalhe da redação */}
      <Modal open={!!selectedId} onClose={() => setSelectedId(undefined)} title="Detalhes da redação" size="lg">
        {selectedId && <RedacaoDetail id={selectedId} />}
      </Modal>
    </div>
  );
}
