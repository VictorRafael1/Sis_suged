// LISTA DE AÇÕES DO PRÉ-ENEM (/pre-enem/acoes/:tipo): um tipo de ação por vez, com abas laterais,
// busca, cadastro, edição e exclusão. As colunas da tabela vêm da definição do tipo (constants/tipos.ts).
//
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { PreEnemAcao } from '../types';
import { TIPOS_ACAO, getTipo } from '../constants/tipos';
import { getAcoes, deleteAcao } from '../api/acoes';
import { formatValue } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import AcaoForm from '../components/AcaoForm';

export default function AcoesPage() {
  // O tipo de ação vem do endereço da página.
  const { tipo: tipoId } = useParams();
  const { can } = useAuth();
  const canManage = can('canManagePreEnem');
  const tipo = getTipo(tipoId);

  const [acoes, setAcoes] = useState<PreEnemAcao[] | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<PreEnemAcao | 'new' | undefined>();
  const [deleting, setDeleting] = useState<PreEnemAcao | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => getAcoes().then(setAcoes);
  useEffect(() => { load(); }, []);

  // Quantidade de ações de cada tipo (mostrada nas abas).
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    acoes?.forEach((a) => { map[a.tipo] = (map[a.tipo] ?? 0) + 1; });
    return map;
  }, [acoes]);

  // Ações do tipo atual que combinam com a busca.
  const rows = useMemo(() => {
    if (!acoes || !tipo) return [];
    const term = search.toLowerCase();
    return acoes
      .filter((a) => a.tipo === tipo.id)
      .filter((a) => !term || Object.values(a.dados).some((v) => String(v).toLowerCase().includes(term)));
  }, [acoes, tipo, search]);

  // Tipo inexistente: redireciona para o primeiro tipo.
  if (!tipo) return <Navigate to={`/pre-enem/acoes/${TIPOS_ACAO[0].id}`} replace />;

  // Colunas da tabela: até 7 campos, sem os de texto longo.
  const columns = tipo.fields.filter((f) => f.kind !== 'textarea' && f.key !== 'preenchidoPor').slice(0, 7);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteAcao(deleting.id);
      setDeleting(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ações do Pré-Enem</h1>
          <p className="text-gray-500 text-sm mt-1">{acoes?.length ?? 0} ação(ões) registrada(s) no total</p>
        </div>
        {canManage && <Button onClick={() => setEditing('new')}>+ Nova Ação</Button>}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {TIPOS_ACAO.map((t) => (
          <Link
            key={t.id}
            to={`/pre-enem/acoes/${t.id}`}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm border transition ${
              t.id === tipo.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {t.label} <span className="opacity-70">({counts[t.id] ?? 0})</span>
          </Link>
        ))}
      </div>

      <input
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder={`Buscar em ${tipo.label}...`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {!acoes ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhuma ação registrada" description={`Ainda não há registros de ${tipo.label}`} />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {columns.map((f) => (
                  <th key={f.key} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{f.label}</th>
                ))}
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  {columns.map((f) => {
                    const value = a.dados[f.key];
                    return (
                      <td key={f.key} className="px-4 py-3 text-gray-700 max-w-xs truncate">
                        {f.kind === 'url' && value ? (
                          <a href={String(value)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Abrir</a>
                        ) : (
                          formatValue(f, value)
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>{canManage ? 'Editar' : 'Ver'}</Button>
                      {canManage && (
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(a)}>
                          Excluir
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro/edição/visualização de ação */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing === 'new' ? `Nova ação — ${tipo.label}` : `${tipo.label}`}
        size="lg"
      >
        {editing && (
          <AcaoForm
            key={editing === 'new' ? 'new' : editing.id}
            tipo={tipo}
            acao={editing === 'new' ? undefined : editing}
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
        title="Excluir Ação"
        message="Excluir este registro de ação? Esta operação não pode ser desfeita."
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
