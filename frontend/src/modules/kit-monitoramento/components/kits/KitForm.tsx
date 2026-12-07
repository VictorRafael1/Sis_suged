// FORMULÁRIO DE CADASTRO DE KIT: escolhe o modelo, a escola, ajusta a lista de equipamentos,
// escreve observações e (opcionalmente) anexa fotos.
// Ao escolher um modelo, a lista de equipamentos é preenchida com a lista-padrão dele (e pode ser alterada só para este kit).
// Se receber "preSelectedSchoolId", a escola já vem escolhida (usado na tela de detalhe da escola).
//
import { useState, useEffect } from 'react';
import { KitModel, Equipment } from '../../types';
import { School } from '@/core/types';
import { getKitModels, createKit, uploadKitPhotos } from '../../api/kits';
import { getSchools } from '@/core/api/schools';
import Select from '@/core/components/ui/Select';
import Button from '@/core/components/ui/Button';
import Textarea from '@/core/components/ui/Textarea';
import PhotoUploader from './PhotoUploader';

interface KitFormProps {
  preSelectedSchoolId?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function KitForm({ preSelectedSchoolId, onSuccess, onCancel }: KitFormProps) {
  // models/schools = opções das caixas | selectedModelId/selectedSchoolId = o que foi escolhido
  const [models, setModels] = useState<KitModel[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState(preSelectedSchoolId ?? '');
  // Lista de equipamentos deste kit (editável) | photoFiles = fotos escolhidas para enviar junto.
  const [equipment, setEquipment] = useState<Omit<Equipment, 'id'>[]>([]);
  const [notes, setNotes] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Ao abrir: carrega modelos e escolas para preencher as caixas de seleção.
  useEffect(() => {
    getKitModels().then((r) => setModels(r.data));
    getSchools().then((r) => setSchools(r.data));
  }, []);

  // Ao trocar o modelo: copia a lista-padrão de equipamentos dele.
  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId);
    const model = models.find((m) => m.id === modelId);
    if (model) {
      setEquipment(model.equipment.map(({ name, quantity, notes }) => ({ name, quantity, notes: notes ?? undefined })));
    }
  };

  // Altera um campo (nome, quantidade, observação) de uma linha da lista.
  const updateEquipment = (index: number, field: keyof Omit<Equipment, 'id'>, value: string | number) => {
    setEquipment((eq) => eq.map((e, i) => (i === index ? { ...e, [field]: value } : e)));
  };

  const addEquipmentRow = () => {
    setEquipment((eq) => [...eq, { name: '', quantity: 1 }]);
  };

  const removeEquipmentRow = (index: number) => {
    setEquipment((eq) => eq.filter((_, i) => i !== index));
  };

  // Salvar: exige modelo e escola; cria o kit e, se houver fotos, envia as fotos em seguida.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModelId || !selectedSchoolId) {
      setServerError('Selecione o modelo e a escola');
      return;
    }
    setLoading(true);
    try {
      const { data: kit } = await createKit({ kitModelId: selectedModelId, schoolId: selectedSchoolId, notes: notes || undefined, equipment });
      if (photoFiles.length > 0) {
        try {
          await uploadKitPhotos(kit.id, photoFiles);
        } catch {
          window.alert('Kit cadastrado, mas houve um erro ao enviar as fotos. Você pode adicioná-las depois na página do kit.');
        }
      }
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao cadastrar kit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{serverError}</div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Modelo do Kit"
          required
          value={selectedModelId}
          onChange={(e) => handleModelChange(e.target.value)}
          options={models.map((m) => ({ value: m.id, label: m.name }))}
          placeholder="Selecione o modelo..."
        />
        <Select
          label="Escola"
          required
          value={selectedSchoolId}
          onChange={(e) => setSelectedSchoolId(e.target.value)}
          options={schools.map((s) => ({ value: s.id, label: s.name }))}
          placeholder="Selecione a escola..."
          disabled={!!preSelectedSchoolId}
        />
      </div>

      {equipment.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">Equipamentos</label>
            <button
              type="button"
              onClick={addEquipmentRow}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              + Adicionar item
            </button>
          </div>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Equipamento</th>
                  <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-24">Qtd</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {equipment.map((eq, i) => (
                  <tr key={i}>
                    <td className="px-3 py-1.5">
                      <input
                        className="w-full border-0 focus:outline-none text-sm bg-transparent"
                        value={eq.name}
                        onChange={(e) => updateEquipment(i, 'name', e.target.value)}
                        required
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        min={1}
                        className="w-full border-0 focus:outline-none text-sm bg-transparent"
                        value={eq.quantity}
                        onChange={(e) => updateEquipment(i, 'quantity', parseInt(e.target.value) || 1)}
                      />
                    </td>
                    <td className="px-2">
                      <button
                        type="button"
                        onClick={() => removeEquipmentRow(i)}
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
        </div>
      )}

      <div>
        <label className="text-sm font-medium text-gray-700 block mb-2">Registro Fotográfico</label>
        <PhotoUploader mode="deferred" onFilesChange={setPhotoFiles} />
      </div>

      <Textarea
        label="Observações"
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Observações sobre o kit (opcional)"
      />

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>Cadastrar Kit</Button>
      </div>
    </form>
  );
}
