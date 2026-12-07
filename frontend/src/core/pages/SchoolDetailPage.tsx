// TELA DE DETALHE DA ESCOLA (/escolas/:id): dados da escola e os kits dela, com opção de editar a escola,
// adicionar kit e excluir kit.
//
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { School } from '@/core/types';
import { Kit } from '@/modules/kit-monitoramento/types';
import { getSchool } from '@/core/api/schools';
import { deleteKit } from '@/modules/kit-monitoramento/api/kits';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import SchoolForm from '@/core/components/schools/SchoolForm';
import KitForm from '@/modules/kit-monitoramento/components/kits/KitForm';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';

export default function SchoolDetailPage() {
  // O "id" vem do endereço da página (/escolas/ID).
  const { id } = useParams<{ id: string }>();
  const [school, setSchool] = useState<(School & { kits?: Kit[] }) | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [kitModalOpen, setKitModalOpen] = useState(false);
  const [deletingKit, setDeletingKit] = useState<Kit | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => { if (id) getSchool(id).then((r) => setSchool(r.data)); };
  useEffect(() => { load(); }, [id]);

  // Enquanto a escola não chega do servidor, mostra "Carregando...".
  if (!school) return <div className="p-8 text-gray-500">Carregando...</div>;

  const handleDeleteKit = async () => {
    if (!deletingKit) return;
    setDeleteLoading(true);
    try {
      await deleteKit(deletingKit.id);
      setDeletingKit(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-2">
        <Link to="/escolas" className="text-sm text-gray-400 hover:text-gray-600">← Escolas</Link>
      </div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{school.name}</h1>
          <p className="text-gray-500 text-sm mt-1">INEP: {school.inep} · {school.gre}</p>
        </div>
        <Button variant="secondary" onClick={() => setEditOpen(true)}>Editar</Button>
      </div>

      {/* Info card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Diretor(a)</p>
            <p className="font-medium text-gray-900 mt-1">{school.principalName}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Telefone</p>
            <p className="font-medium text-gray-900 mt-1">{school.principalPhone}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Localização</p>
            <p className="font-medium text-gray-900 mt-1 font-mono text-sm">{school.lat}, {school.lng}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Kits</p>
            <p className="font-medium text-gray-900 mt-1">{school.kits?.length ?? 0}</p>
          </div>
        </div>
      </div>

      {/* Kits section */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Kits desta Escola</h2>
        <Button size="sm" onClick={() => setKitModalOpen(true)}>+ Adicionar Kit</Button>
      </div>

      {!school.kits || school.kits.length === 0 ? (
        <EmptyState message="Nenhum kit cadastrado" description="Adicione um kit a esta escola" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">ID do Kit</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Modelo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Equipamentos</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Cadastrado em</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {school.kits.map((kit) => (
                <tr key={kit.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    <Link to={`/monitoramento-kits/kits/${kit.id}`} className="text-blue-600 hover:underline">
                      {kit.id.slice(0, 8)}...
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={kit.kitModel.name} variant={getModelColor(kit.kitModel.name)} />
                  </td>
                  <td className="px-4 py-3 text-gray-600">{kit.equipment?.length ?? 0} itens</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(kit.createdAt).toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Link to={`/monitoramento-kits/kits/${kit.id}`}>
                        <Button variant="ghost" size="sm">Ver</Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingKit(kit)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de editar a escola */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar Escola" size="lg">
        <SchoolForm school={school} onSuccess={() => { setEditOpen(false); load(); }} onCancel={() => setEditOpen(false)} />
      </Modal>

      {/* Janela de adicionar kit */}
      <Modal open={kitModalOpen} onClose={() => setKitModalOpen(false)} title="Adicionar Kit" size="lg">
        <KitForm preSelectedSchoolId={school.id} onSuccess={() => { setKitModalOpen(false); load(); }} onCancel={() => setKitModalOpen(false)} />
      </Modal>

      {/* Confirmação de exclusão de kit */}
      <ConfirmDialog
        open={!!deletingKit}
        onClose={() => setDeletingKit(undefined)}
        onConfirm={handleDeleteKit}
        title="Excluir Kit"
        message={`Excluir o kit ${deletingKit?.id.slice(0, 8)}...? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
