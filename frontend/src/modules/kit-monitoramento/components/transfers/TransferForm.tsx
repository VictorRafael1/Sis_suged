// FORMULÁRIO DE TRANSFERÊNCIA DE UM KIT (a partir da tela de detalhe do kit):
// escolha da escola de destino, data e observação.
//
import { useState, useEffect } from 'react';
import { Kit } from '../../types';
import { School } from '@/core/types';
import { getSchools } from '@/core/api/schools';
import { transferKit } from '../../api/kits';
import Select from '@/core/components/ui/Select';
import Input from '@/core/components/ui/Input';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface TransferFormProps {
  kit: Kit;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function TransferForm({ kit, onSuccess, onCancel }: TransferFormProps) {
  const [schools, setSchools] = useState<School[]>([]);
  const [toSchoolId, setToSchoolId] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Carrega as escolas para a caixa de destino.
  useEffect(() => {
    getSchools().then((r) => setSchools(r.data.filter((s) => s.id !== kit.schoolId)));
  }, [kit.schoolId]);

  // Confirma a transferência.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toSchoolId) { setError('Selecione a escola de destino'); return; }
    setLoading(true);
    try {
      await transferKit(kit.id, {
        toSchoolId,
        transferDate: new Date(transferDate).toISOString(),
        notes: notes || undefined,
      });
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error ?? 'Erro ao realizar transferência');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}
      <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm">
        <p className="text-gray-500">Escola atual:</p>
        <p className="font-medium">{kit.school?.name}</p>
      </div>
      <Select
        label="Escola de Destino"
        required
        value={toSchoolId}
        onChange={(e) => { setToSchoolId(e.target.value); setError(''); }}
        options={schools.map((s) => ({ value: s.id, label: s.name }))}
        placeholder="Selecione a escola..."
      />
      <Input
        label="Data da Transferência"
        required
        type="date"
        value={transferDate}
        max={new Date().toISOString().slice(0, 10)}
        onChange={(e) => setTransferDate(e.target.value)}
      />
      <Textarea
        label="Observações"
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Motivo da transferência, etc. (opcional)"
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>Confirmar Transferência</Button>
      </div>
    </form>
  );
}
