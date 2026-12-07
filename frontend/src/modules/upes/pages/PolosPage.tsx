// POLOS (/upes/polos): lista dos polos UAB; clicar em um polo mostra os cursos dele. Cadastro,
// edição e exclusão para quem tem "canManageUpes".
//
import { Fragment, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/hooks/useAuth';
import { UpesOferta, UpesPolo } from '../types';
import { getOfertas, getPolos, deletePolo } from '../api/upes';
import { formatNumber } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import PoloForm from '../components/PoloForm';

export default function PolosPage() {
  const { can } = useAuth();
  const canManage = can('canManageUpes');

  const [polos, setPolos] = useState<UpesPolo[] | null>(null);
  const [ofertas, setOfertas] = useState<UpesOferta[]>([]);
  const [search, setSearch] = useState('');
  // Polo expandido na lista (mostra os cursos dele).
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<UpesPolo | 'new' | undefined>();
  const [deleting, setDeleting] = useState<UpesPolo | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => Promise.all([getPolos(), getOfertas()]).then(([p, o]) => { setPolos(p); setOfertas(o); });
  useEffect(() => { load(); }, []);

  // Polos que passam pela busca.
  const rows = useMemo(() => {
    if (!polos) return [];
    const term = search.toLowerCase();
    return polos
      .filter((p) => !term || `${p.nome} ${p.mantenedor}`.toLowerCase().includes(term))
      .map((p) => {
        const list = ofertas.filter((o) => o.poloId === p.id);
        return { polo: p, list, alunos: list.reduce((s, o) => s + o.alunos, 0) };
      });
  }, [polos, ofertas, search]);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deletePolo(deleting.id);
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
          <h1 className="text-2xl font-bold text-gray-900">Polos</h1>
          <p className="text-gray-500 text-sm mt-1">{polos?.length ?? 0} polo(s) cadastrado(s)</p>
        </div>
        {canManage && <Button onClick={() => setEditing('new')}>+ Novo Polo</Button>}
      </div>

      <input
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Buscar polo ou mantenedor..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {!polos ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhum polo encontrado" description="Cadastre um polo ou importe a planilha em Cursos ofertados" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Polo', 'Mantenedor', 'Cursos', 'Alunos', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ polo, list, alunos }) => (
                <Fragment key={polo.id}>
                  <tr className="hover:bg-gray-50 cursor-pointer" onClick={() => setOpen(open === polo.id ? null : polo.id)}>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <span className="inline-block w-4 text-gray-400">{open === polo.id ? '▾' : '▸'}</span>
                      {polo.nome}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{polo.mantenedor || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{list.length}</td>
                    <td className="px-4 py-3 text-gray-700">{formatNumber(alunos)}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      {canManage && (
                        <div className="flex gap-2 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => setEditing(polo)}>Editar</Button>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(polo)}>Excluir</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                  {open === polo.id && (
                    <tr className="bg-gray-50">
                      <td colSpan={5} className="px-4 py-3">
                        {list.length === 0 ? (
                          <p className="text-sm text-gray-400">Nenhum curso ofertado neste polo.</p>
                        ) : (
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-gray-500">
                                {['Curso', 'Grau', 'IES', 'Programa', 'Alunos', 'Entrada', 'Saída'].map((h) => (
                                  <th key={h} className="text-left px-2 py-1 font-medium">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {list.map((o) => (
                                <tr key={o.id}>
                                  <td className="px-2 py-1.5">{o.curso}</td>
                                  <td className="px-2 py-1.5">{o.grau}</td>
                                  <td className="px-2 py-1.5">{o.ies}</td>
                                  <td className="px-2 py-1.5">{o.programa}</td>
                                  <td className="px-2 py-1.5">{o.alunos}</td>
                                  <td className="px-2 py-1.5">{o.anoEntrada}</td>
                                  <td className="px-2 py-1.5">{o.previsaoSaida}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro/edição de polo */}
      <Modal open={!!editing} onClose={() => setEditing(undefined)} title={editing === 'new' ? 'Novo polo' : 'Editar polo'}>
        {editing && (
          <PoloForm
            polo={editing === 'new' ? undefined : editing}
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
        title="Excluir polo"
        message={`Excluir o polo "${deleting?.nome}" e todas as suas ofertas de curso? Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
