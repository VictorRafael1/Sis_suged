// LISTA DE GESTORES (/gestores-escolar/gestores): tabela paginada (50 por página) com busca e filtros por GRE, município,
// situação e pendência de cadastro, exportação para CSV e cadastro/edição/exclusão (quem tem "canManageGestores").
// Os filtros podem vir pela URL (usados pelos cartões do dashboard).
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Gestor } from '../types';
import { getGestores, deleteGestor } from '../api/gestores';
import { PENDENCIA_LABEL, Pendencia, SITUACAO_SEM, downloadCsv, pendencias, whatsappLink } from '../utils';
import Button from '@/core/components/ui/Button';
import Badge from '@/core/components/ui/Badge';
import Modal from '@/core/components/ui/Modal';
import Select from '@/core/components/ui/Select';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import GestorForm from '../components/GestorForm';

const PAGE_SIZE = 50;

// Cor da etiqueta da situação: verde = ativo, cinza = sem situação na SEDUC.
const situacaoVariant = (s: string): 'green' | 'gray' => (s === SITUACAO_SEM ? 'gray' : 'green');

export default function GestoresPage() {
  const { can } = useAuth();
  const canManage = can('canManageGestores');
  const [params] = useSearchParams();

  const [gestores, setGestores] = useState<Gestor[] | null>(null);
  const [search, setSearch] = useState('');
  const [gre, setGre] = useState(params.get('gre') ?? '');
  const [municipio, setMunicipio] = useState(params.get('municipio') ?? '');
  const [situacao, setSituacao] = useState(params.get('situacao') ?? '');
  const [pendencia, setPendencia] = useState(params.get('pendencia') ?? '');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Gestor | 'new' | undefined>();
  const [deleting, setDeleting] = useState<Gestor | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => getGestores().then(setGestores);
  useEffect(() => { load(); }, []);

  // Listas existentes (para os filtros).
  const unicos = (get: (g: Gestor) => string) => [...new Set((gestores ?? []).map(get).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const gres = useMemo(() => unicos((g) => g.gre), [gestores]); // eslint-disable-line react-hooks/exhaustive-deps
  const municipios = useMemo(() => unicos((g) => g.municipio), [gestores]); // eslint-disable-line react-hooks/exhaustive-deps

  // Gestores que passam pelos filtros e pela busca.
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (gestores ?? []).filter((g) => {
      if (gre && g.gre !== gre) return false;
      if (municipio && g.municipio !== municipio) return false;
      if (situacao && g.situacao !== situacao) return false;
      if (pendencia && !pendencias(g).includes(pendencia as Pendencia)) return false;
      if (!term) return true;
      return [g.inep, g.entidade, g.gestor, g.municipio, g.email, g.contato].some((x) => x?.toLowerCase().includes(term));
    });
  }, [gestores, search, gre, municipio, situacao, pendencia]);

  // Ao mudar qualquer filtro, volta para a primeira página.
  useEffect(() => { setPage(0); }, [search, gre, municipio, situacao, pendencia]);

  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteGestor(deleting.id);
      setDeleting(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  // Baixa a lista filtrada em CSV.
  const exportCsv = () =>
    downloadCsv(
      'gestores-escolar.csv',
      ['INEP', 'GRE', 'Município', 'Escola / unidade', 'Gestor', 'Telefone', 'E-mail', 'Endereço', 'Segundo contato', 'Telefone do segundo contato', 'Tempo na gestão', 'Situação'],
      rows.map((g) => [g.inep, g.gre, g.municipio, g.entidade, g.gestor, g.contato, g.email, g.endereco, g.segundoContato, g.segundoContatoTelefone, g.tempoGestao, g.situacao]),
    );

  const selectOpts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestores</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {gestores?.length ?? 0} gestor(es)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>Exportar CSV</Button>
          {canManage && <Button onClick={() => setEditing('new')}>+ Novo Gestor</Button>}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por gestor, escola, INEP, município..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select placeholder="Todas as GREs" options={selectOpts(gres)} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select placeholder="Todos os municípios" options={selectOpts(municipios)} value={municipio} onChange={(e) => setMunicipio(e.target.value)} />
        <Select placeholder="Todas as situações" options={selectOpts([...new Set((gestores ?? []).map((g) => g.situacao))].sort())} value={situacao} onChange={(e) => setSituacao(e.target.value)} />
        <Select
          placeholder="Todos os cadastros"
          options={(Object.keys(PENDENCIA_LABEL) as Pendencia[]).map((k) => ({ value: k, label: PENDENCIA_LABEL[k] }))}
          value={pendencia}
          onChange={(e) => setPendencia(e.target.value)}
        />
      </div>

      {!gestores ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhum gestor encontrado" description="Ajuste os filtros ou cadastre um novo gestor" />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Escola / unidade', 'Gestor', 'Telefone', 'E-mail', 'GRE', 'Município', 'Situação'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageRows.map((g) => {
                  const zap = whatsappLink(g.contato);
                  return (
                    <tr key={g.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-900 max-w-xs">
                        <p className="truncate" title={g.entidade}>{g.entidade}</p>
                        <p className="text-xs text-gray-500">INEP {g.inep}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-900 max-w-xs truncate" title={g.gestor}>{g.gestor}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {g.contato ? (zap ? <a href={zap} target="_blank" rel="noopener noreferrer" className="text-green-700 hover:underline" title="Abrir no WhatsApp">{g.contato}</a> : g.contato) : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-[14rem] truncate" title={g.email ?? ''}>{g.email ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{g.gre}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{g.municipio}</td>
                      <td className="px-4 py-3"><Badge size="sm" label={g.situacao === SITUACAO_SEM ? 'Sem situação SEDUC' : g.situacao} variant={situacaoVariant(g.situacao)} /></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => setEditing(g)}>{canManage ? 'Editar' : 'Ver'}</Button>
                          {canManage && (
                            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(g)}>Excluir</Button>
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
        title={editing === 'new' ? 'Novo gestor' : editing?.entidade ?? ''}
        size="lg"
      >
        {editing && (
          <GestorForm
            key={editing === 'new' ? 'new' : editing.id}
            gestor={editing === 'new' ? undefined : editing}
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
        title="Excluir Gestor"
        message={`Excluir o gestor de "${deleting?.entidade}"? Esta operação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
