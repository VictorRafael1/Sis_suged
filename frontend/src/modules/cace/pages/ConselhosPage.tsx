// LISTA DE CONSELHOS (/cace/conselhos): tabela paginada (50 por página) com busca, filtros por território,
// GRE e pendência, exportação para CSV e cadastro/edição/exclusão (quem tem permissão "canManageCace").
// Os filtros podem vir pela URL (usados pelos cartões do dashboard).
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { CaceConselho } from '../types';
import { getConselhos, deleteConselho } from '../api/conselhos';
import { PENDENCIA_LABEL, Pendencia, compareGre, diasEmAtraso, downloadCsv, formatIsoDate, pendencias } from '../utils';
import Button from '@/core/components/ui/Button';
import Badge from '@/core/components/ui/Badge';
import Modal from '@/core/components/ui/Modal';
import Select from '@/core/components/ui/Select';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import ConselhoForm from '../components/ConselhoForm';
import ImportCaceModal from '../components/ImportCaceModal';

const PAGE_SIZE = 50;

// Define a cor da etiqueta: cinza = não informado, verde = situação correta, vermelho = problema.
const statusVariant = (value: string | null, ok: string): 'green' | 'red' | 'gray' =>
  !value || value === 'NÃO INFORMADO' ? 'gray' : value === ok ? 'green' : 'red';

export default function ConselhosPage() {
  const { can, isMaster } = useAuth();
  const canManage = can('canManageCace');
  const [params] = useSearchParams();

  // Dados e filtros da tela.
  const [conselhos, setConselhos] = useState<CaceConselho[] | null>(null);
  const [search, setSearch] = useState('');
  const [territorio, setTerritorio] = useState(params.get('territorio') ?? '');
  const [gre, setGre] = useState(params.get('gre') ?? '');
  const [pendencia, setPendencia] = useState(params.get('pendencia') ?? '');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<CaceConselho | 'new' | undefined>();
  const [deleting, setDeleting] = useState<CaceConselho | undefined>();
  const [importOpen, setImportOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => getConselhos().then(setConselhos);
  useEffect(() => { load(); }, []);

  // Lista de territórios existentes (para o filtro).
  const territorios = useMemo(
    () => [...new Set((conselhos ?? []).map((c) => c.territorio).filter(Boolean) as string[])].sort(),
    [conselhos],
  );
  const gres = useMemo(
    () => [...new Set((conselhos ?? []).map((c) => c.gre).filter(Boolean) as string[])].sort(compareGre),
    [conselhos],
  );

  // Conselhos que passam pelos filtros e pela busca.
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (conselhos ?? []).filter((c) => {
      if (territorio && c.territorio !== territorio) return false;
      if (gre && c.gre !== gre) return false;
      if (pendencia === 'regular' && pendencias(c).length > 0) return false;
      if (pendencia && pendencia !== 'regular' && !pendencias(c).includes(pendencia as Pendencia)) return false;
      if (!term) return true;
      return [c.inep, c.entidade, c.municipio, c.observacao].some((x) => x?.toLowerCase().includes(term));
    });
  }, [conselhos, search, territorio, gre, pendencia]);

  // Ao mudar qualquer filtro, volta para a primeira página.
  useEffect(() => { setPage(0); }, [search, territorio, gre, pendencia]);

  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteConselho(deleting.id);
      setDeleting(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  // Baixa a lista filtrada em CSV.
  const exportCsv = () =>
    downloadCsv(
      'conselhos-escolares.csv',
      ['INEP', 'Território', 'GRE', 'Município', 'Entidade', 'Assinatura', 'Tesoureiro', 'Ata', 'Calendário', 'Estudantes', 'Conselheiros', 'Conselheiro/Estudante', 'Término da vigência', 'Dias em atraso', 'Observação'],
      rows.map((c) => [c.inep, c.territorio, c.gre, c.municipio, c.entidade, c.assinatura, c.tesoureiro, c.ata, c.calendario, c.estudantes, c.conselheiros, c.adequacao, formatIsoDate(c.vigenciaFim), diasEmAtraso(c.vigenciaFim), c.observacao]),
    );

  const selectOpts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Conselhos Escolares</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {conselhos?.length ?? 0} conselho(s)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>Exportar CSV</Button>
          {isMaster && <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar Planilha</Button>}
          {canManage && <Button onClick={() => setEditing('new')}>+ Novo Conselho</Button>}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por INEP, entidade, município..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select placeholder="Todos os territórios" options={selectOpts(territorios)} value={territorio} onChange={(e) => setTerritorio(e.target.value)} />
        <Select placeholder="Todas as GREs" options={gres.map((g) => ({ value: g, label: `${g} GRE` }))} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select
          placeholder="Todas as situações"
          options={[{ value: 'regular', label: 'Regular (sem pendências)' }, ...(Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((k) => ({ value: k, label: PENDENCIA_LABEL[k] }))]}
          value={pendencia}
          onChange={(e) => setPendencia(e.target.value)}
        />
      </div>

      {!conselhos ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhum conselho encontrado" description="Ajuste os filtros ou cadastre um novo conselho" />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['INEP', 'Entidade', 'GRE', 'Município', 'Assinatura', 'Ata', 'Calendário', 'Cons./Estud.', 'Vigência', 'Atraso (dias)'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageRows.map((c) => {
                  const atraso = diasEmAtraso(c.vigenciaFim);
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{c.inep}</td>
                      <td className="px-4 py-3 text-gray-900 max-w-xs truncate" title={c.observacao ? `${c.entidade} — ${c.observacao}` : c.entidade}>{c.entidade}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{c.gre ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{c.municipio ?? '—'}</td>
                      <td className="px-4 py-3"><Badge size="sm" label={c.assinatura ?? '—'} variant={statusVariant(c.assinatura, 'CONSTA')} /></td>
                      <td className="px-4 py-3"><Badge size="sm" label={c.ata ?? '—'} variant={statusVariant(c.ata, 'VIGENTE')} /></td>
                      <td className="px-4 py-3"><Badge size="sm" label={c.calendario ?? '—'} variant={statusVariant(c.calendario, 'ATUALIZADO')} /></td>
                      <td className="px-4 py-3"><Badge size="sm" label={c.adequacao ?? '—'} variant={statusVariant(c.adequacao, 'ADEQUADO')} /></td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatIsoDate(c.vigenciaFim)}</td>
                      <td className={`px-4 py-3 whitespace-nowrap ${atraso !== null && atraso > 0 ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>{atraso ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => setEditing(c)}>{canManage ? 'Editar' : 'Ver'}</Button>
                          {canManage && (
                            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(c)}>Excluir</Button>
                          )}
                        </div>
                      </td>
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

      {/* Janela de cadastro/edição */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing === 'new' ? 'Novo conselho escolar' : editing?.entidade ?? ''}
        size="lg"
      >
        {editing && (
          <ConselhoForm
            key={editing === 'new' ? 'new' : editing.id}
            conselho={editing === 'new' ? undefined : editing}
            territorios={territorios}
            readOnly={!canManage}
            onSuccess={() => { setEditing(undefined); load(); }}
            onCancel={() => setEditing(undefined)}
          />
        )}
      </Modal>

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={handleDelete}
        title="Excluir Conselho"
        message={`Excluir o conselho de "${deleting?.entidade}"? Esta operação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
      {/* Importação de planilha (só MASTER) */}
      {isMaster && (
        <ImportCaceModal open={importOpen} conselhos={conselhos ?? []} onClose={() => setImportOpen(false)} onSuccess={load} />
      )}
    </div>
  );
}
