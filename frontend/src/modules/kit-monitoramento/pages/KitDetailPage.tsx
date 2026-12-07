// DETALHE DE UM KIT (/monitoramento-kits/kits/:id): modelo, código, escola atual, lista de equipamentos
// (editável), fotos (enviar/excluir) e histórico de transferências, além do botão "Transferir".
//
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Kit, Equipment, KitPhoto } from '../types';
import { getKit, updateKit, deleteKitPhoto } from '../api/kits';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import TransferForm from '../components/transfers/TransferForm';
import PhotoUploader from '../components/kits/PhotoUploader';
import PhotoGallery from '../components/kits/PhotoGallery';

export default function KitDetailPage() {
  // O "id" vem do endereço da página.
  const { id } = useParams<{ id: string }>();
  // kit = dados do kit | equipment = lista em edição | editEquipment = modo edição ligado?
  const [kit, setKit] = useState<Kit | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editEquipment, setEditEquipment] = useState(false);
  const [equipment, setEquipment] = useState<Omit<Equipment, 'id'>[]>([]);
  const [saving, setSaving] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  // Foto marcada para exclusão (aguardando confirmação).
  const [photoToDelete, setPhotoToDelete] = useState<KitPhoto | null>(null);
  const [deletingPhoto, setDeletingPhoto] = useState(false);

  // Busca o kit no servidor.
  const load = () => { if (id) getKit(id).then((r) => { setKit(r.data); setEquipment(r.data.equipment); }); };
  useEffect(() => { load(); }, [id]);

  // Enquanto o kit não chega, mostra "Carregando...".
  if (!kit) return <div className="p-8 text-gray-500">Carregando...</div>;

  // Copia o código do kit para a área de transferência.
  const copyId = () => {
    navigator.clipboard.writeText(kit.id);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // Altera um campo de um equipamento na lista em edição.
  const updateEquipmentRow = (i: number, field: keyof Omit<Equipment, 'id'>, value: string | number) => {
    setEquipment((eq) => eq.map((e, idx) => (idx === i ? { ...e, [field]: value } : e)));
  };

  // Salva a lista de equipamentos editada.
  const saveEquipment = async () => {
    setSaving(true);
    try {
      await updateKit(kit.id, { notes: kit.notes, equipment });
      setEditEquipment(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  // Exclui a foto escolhida.
  const confirmDeletePhoto = async () => {
    if (!photoToDelete) return;
    setDeletingPhoto(true);
    try {
      await deleteKitPhoto(kit.id, photoToDelete.id);
      setPhotoToDelete(null);
      load();
    } finally {
      setDeletingPhoto(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-2">
        <Link to="/monitoramento-kits/kits" className="text-sm text-gray-400 hover:text-gray-600">← Kits</Link>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge label={kit.kitModel.name} variant={getModelColor(kit.kitModel.name)} size="md" />
          </div>
          <div className="flex items-center gap-2">
            {kit.code && (
              <span className="text-2xl font-bold font-mono text-gray-900">{kit.code}</span>
            )}
            <code className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{kit.id.slice(0, 8)}...</code>
            <button
              onClick={copyId}
              className="text-xs text-gray-500 hover:text-blue-600 transition-colors"
              title="Copiar ID completo"
            >
              {copySuccess ? '✓ Copiado' : 'Copiar ID'}
            </button>
          </div>
        </div>
        <Button onClick={() => setTransferOpen(true)}>
          Transferir Kit
        </Button>
      </div>

      {/* Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Localização Atual</h3>
          <Link to={`/escolas/${kit.schoolId}`} className="text-blue-600 font-medium hover:underline">
            {kit.school?.name}
          </Link>
          <p className="text-sm text-gray-500 mt-1">{kit.school?.gre}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Informações</h3>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Cadastrado em:</span>
              <span>{new Date(kit.createdAt).toLocaleDateString('pt-BR')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Transferências:</span>
              <span>{kit.transfers?.length ?? 0}</span>
            </div>
          </div>
          {kit.notes && <p className="text-sm text-gray-600 mt-3 border-t pt-3">{kit.notes}</p>}
        </div>
      </div>

      {/* Equipment */}
      <div className="bg-white rounded-xl border border-gray-200 mb-8">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Equipamentos ({equipment.length} itens)</h3>
          <div className="flex gap-2">
            {editEquipment ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => { setEditEquipment(false); setEquipment(kit.equipment); }}>
                  Cancelar
                </Button>
                <Button size="sm" loading={saving} onClick={saveEquipment}>
                  Salvar
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEquipment((eq) => [...eq, { name: '', quantity: 1 }])}
                >
                  + Item
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setEditEquipment(true)}>
                  Editar
                </Button>
              </>
            )}
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">Equipamento</th>
              <th className="text-left px-4 py-2 text-xs font-medium text-gray-500 w-24">Quantidade</th>
              {editEquipment && <th className="w-8"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {equipment.map((eq, i) => (
              <tr key={i}>
                <td className="px-4 py-2">
                  {editEquipment ? (
                    <input
                      className="w-full focus:outline-none text-sm"
                      value={eq.name}
                      onChange={(e) => updateEquipmentRow(i, 'name', e.target.value)}
                    />
                  ) : (
                    eq.name
                  )}
                </td>
                <td className="px-4 py-2">
                  {editEquipment ? (
                    <input
                      type="number"
                      min={1}
                      className="w-16 focus:outline-none text-sm"
                      value={eq.quantity}
                      onChange={(e) => updateEquipmentRow(i, 'quantity', parseInt(e.target.value) || 1)}
                    />
                  ) : (
                    eq.quantity
                  )}
                </td>
                {editEquipment && (
                  <td className="px-2">
                    <button
                      onClick={() => setEquipment((eq) => eq.filter((_, idx) => idx !== i))}
                      className="text-gray-300 hover:text-red-500"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Photos */}
      <div className="bg-white rounded-xl border border-gray-200 mb-8">
        <div className="px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Registro Fotográfico ({kit.photos?.length ?? 0} fotos)</h3>
        </div>
        <div className="p-5 space-y-4">
          <PhotoGallery photos={kit.photos ?? []} onDelete={setPhotoToDelete} />
          <PhotoUploader mode="immediate" kitId={kit.id} onUploaded={load} />
        </div>
      </div>

      {/* Transfer history */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Histórico de Transferências</h3>
        </div>
        {!kit.transfers || kit.transfers.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">Nenhuma transferência registrada</p>
        ) : (
          <div className="divide-y">
            {kit.transfers.map((t, i) => (
              <div key={t.id} className="px-5 py-4 flex items-start gap-4">
                <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0">
                  {kit.transfers!.length - i}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-gray-700">{(t as any).fromSchoolName ?? t.fromSchoolId}</span>
                    <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                    <span className="font-medium text-gray-700">{(t as any).toSchoolName ?? t.toSchoolId}</span>
                  </div>
                  {t.notes && <p className="text-xs text-gray-500 mt-1">{t.notes}</p>}
                </div>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(t.transferDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Janela de transferência do kit */}
      <Modal open={transferOpen} onClose={() => setTransferOpen(false)} title="Transferir Kit" size="md">
        <TransferForm kit={kit} onSuccess={() => { setTransferOpen(false); load(); }} onCancel={() => setTransferOpen(false)} />
      </Modal>

      {/* Confirmação de exclusão de foto */}
      <ConfirmDialog
        open={!!photoToDelete}
        onClose={() => setPhotoToDelete(null)}
        onConfirm={confirmDeletePhoto}
        title="Excluir foto"
        message="Tem certeza que deseja excluir esta foto? Essa ação não pode ser desfeita."
        confirmLabel="Excluir"
        loading={deletingPhoto}
      />
    </div>
  );
}
