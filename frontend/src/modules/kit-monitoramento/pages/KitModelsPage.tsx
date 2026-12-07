// MODELOS DE KIT (/monitoramento-kits/configuracoes/modelos) — somente MASTER.
// Permite criar modelos, editar a lista-padrão de equipamentos ("template"), sincronizar essa lista
// com os kits já existentes do modelo e excluir modelos sem kits.
// Contém dois formulários auxiliares: EquipmentEditor (editar a lista) e NewModelForm (novo modelo).
//
import { useEffect, useState } from 'react';
import { KitModel, Equipment } from '../types';
import { getKitModels, updateKitModelEquipment, createKitModel, deleteKitModel, syncKitModelEquipment } from '../api/kits';
import { useAuth } from '@/core/hooks/useAuth';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import Input from '@/core/components/ui/Input';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';

interface EquipmentEditorProps {
  model: KitModel;
  onSuccess: () => void;
  onCancel: () => void;
}

// Editor da lista-padrão de equipamentos de um modelo.
function EquipmentEditor({ model, onSuccess, onCancel }: EquipmentEditorProps) {
  const [equipment, setEquipment] = useState<Omit<Equipment, 'id'>[]>(
    model.equipment.map(({ name, quantity, notes }) => ({ name, quantity, notes: notes ?? undefined }))
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (i: number, field: keyof Omit<Equipment, 'id'>, value: string | number) => {
    setEquipment((eq) => eq.map((e, idx) => (idx === i ? { ...e, [field]: value } : e)));
  };

  const addRow = () => setEquipment((eq) => [...eq, { name: '', quantity: 1 }]);

  const removeRow = (i: number) => setEquipment((eq) => eq.filter((_, idx) => idx !== i));

  // Salva; não aceita equipamento sem nome.
  const handleSave = async () => {
    if (equipment.some((e) => !e.name.trim())) {
      setError('Todos os equipamentos devem ter um nome');
      return;
    }
    setLoading(true);
    try {
      await updateKitModelEquipment(model.id, equipment);
      onSuccess();
    } catch {
      setError('Erro ao salvar equipamentos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Equipamento</th>
              <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-28">Quantidade</th>
              <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Observação</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {equipment.map((eq, i) => (
              <tr key={i}>
                <td className="px-3 py-2">
                  <input
                    className="w-full focus:outline-none text-sm bg-transparent"
                    value={eq.name}
                    placeholder="Nome do equipamento"
                    onChange={(e) => update(i, 'name', e.target.value)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={1}
                    className="w-16 focus:outline-none text-sm bg-transparent"
                    value={eq.quantity}
                    onChange={(e) => update(i, 'quantity', parseInt(e.target.value) || 1)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    className="w-full focus:outline-none text-sm bg-transparent text-gray-500"
                    value={eq.notes ?? ''}
                    placeholder="Opcional"
                    onChange={(e) => update(i, 'notes', e.target.value)}
                  />
                </td>
                <td className="px-2">
                  <button
                    onClick={() => removeRow(i)}
                    className="text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={addRow}
        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
      >
        + Adicionar equipamento
      </button>

      <div className="flex justify-end gap-3 pt-2 border-t">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button onClick={handleSave} loading={loading}>Salvar Template</Button>
      </div>
    </div>
  );
}

interface NewModelFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

// Formulário de "Novo modelo" (só o nome).
function NewModelForm({ onSuccess, onCancel }: NewModelFormProps) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) { setError('Informe o nome do modelo'); return; }
    setLoading(true);
    setError('');
    try {
      await createKitModel(name.trim());
      onSuccess();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error ?? 'Erro ao criar modelo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Input
        label="Nome do Modelo"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={error}
        placeholder="Ex: Kit de Robótica"
      />
      <div className="flex justify-end gap-3 pt-2 border-t">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button onClick={handleCreate} loading={loading}>Criar Modelo</Button>
      </div>
    </div>
  );
}

// PÁGINA PRINCIPAL: um cartão por modelo, com seus equipamentos e ações.
export default function KitModelsPage() {
  const { isMaster } = useAuth();
  const [models, setModels] = useState<KitModel[]>([]);
  const [editingModel, setEditingModel] = useState<KitModel | undefined>();
  const [creatingModel, setCreatingModel] = useState(false);
  const [syncingModel, setSyncingModel] = useState<KitModel | undefined>();
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const load = () => getKitModels().then((r) => setModels(r.data));
  useEffect(() => { load(); }, []);

  // Exclui o modelo (o servidor recusa se ainda houver kits dele).
  const handleDelete = async (model: KitModel) => {
    if (!confirm(`Excluir o modelo "${model.name}"? Essa ação não pode ser desfeita.`)) return;
    setDeleteError('');
    try {
      await deleteKitModel(model.id);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setDeleteError(e.response?.data?.error ?? 'Erro ao excluir modelo');
    }
  };

  // Sincroniza: copia a lista-padrão para TODOS os kits desse modelo (substitui o que foi ajustado em cada kit).
  const handleSync = async () => {
    if (!syncingModel) return;
    setSyncLoading(true);
    try {
      const r = await syncKitModelEquipment(syncingModel.id);
      setSyncResult(`${r.data.updated} kit(s) atualizado(s) com o template atual.`);
      setSyncingModel(undefined);
      load();
    } finally {
      setSyncLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Modelos de Kit</h1>
          <p className="text-gray-500 text-sm mt-1">
            Edite os equipamentos padrão de cada modelo. Novos kits herdam essa lista ao serem cadastrados.
          </p>
        </div>
        {isMaster && (
          <Button onClick={() => setCreatingModel(true)}>+ Novo Modelo</Button>
        )}
      </div>

      {deleteError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{deleteError}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {models.map((model) => (
          <div key={model.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b bg-gray-50">
              <Badge label={model.name} variant={getModelColor(model.name)} />
              <div className="flex items-center gap-2">
                {isMaster && (model._count?.kits ?? 0) > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSyncingModel(model)}
                    title="Reaplica o template atual em todos os kits que já usam este modelo"
                  >
                    Sincronizar com Kits
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditingModel(model)}
                >
                  Editar Equipamentos
                </Button>
                {isMaster && (
                  <button
                    onClick={() => handleDelete(model)}
                    title="Excluir modelo"
                    className="text-gray-300 hover:text-red-500 transition-colors p-1"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
            <div className="divide-y divide-gray-100">
              {model.equipment.length === 0 ? (
                <p className="text-sm text-gray-400 px-5 py-4">Nenhum equipamento cadastrado</p>
              ) : (
                model.equipment.map((eq) => (
                  <div key={eq.id} className="flex items-center justify-between px-5 py-2.5">
                    <span className="text-sm text-gray-800">{eq.name}</span>
                    <div className="flex items-center gap-3">
                      {eq.notes && (
                        <span className="text-xs text-gray-400">{eq.notes}</span>
                      )}
                      <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        x{eq.quantity}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="px-5 py-2 bg-gray-50 border-t">
              <p className="text-xs text-gray-400">
                {model.equipment.length} itens no template · {model._count?.kits ?? 0} kit(s) usando este modelo
              </p>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={!!editingModel}
        onClose={() => setEditingModel(undefined)}
        title={`Editar Template — ${editingModel?.name}`}
        size="lg"
      >
        {editingModel && (
          <EquipmentEditor
            model={editingModel}
            onSuccess={() => { setEditingModel(undefined); load(); }}
            onCancel={() => setEditingModel(undefined)}
          />
        )}
      </Modal>

      <Modal
        open={creatingModel}
        onClose={() => setCreatingModel(false)}
        title="Novo Modelo de Kit"
      >
        <NewModelForm
          onSuccess={() => { setCreatingModel(false); load(); }}
          onCancel={() => setCreatingModel(false)}
        />
      </Modal>

      <ConfirmDialog
        open={!!syncingModel}
        onClose={() => setSyncingModel(undefined)}
        onConfirm={handleSync}
        title="Sincronizar Equipamentos"
        message={`Isso vai substituir a lista de equipamentos de TODOS os ${syncingModel?._count?.kits ?? 0} kit(s) que usam o modelo "${syncingModel?.name}" pelo template atual (${syncingModel?.equipment.length ?? 0} itens). Qualquer personalização feita em kits individuais será perdida. Essa ação não pode ser desfeita.`}
        confirmLabel="Sincronizar"
        loading={syncLoading}
      />

      <Modal open={!!syncResult} onClose={() => setSyncResult('')} title="Sincronização concluída" size="sm">
        <p className="text-sm text-gray-600 mb-4">{syncResult}</p>
        <div className="flex justify-end">
          <Button onClick={() => setSyncResult('')}>Fechar</Button>
        </div>
      </Modal>
    </div>
  );
}
