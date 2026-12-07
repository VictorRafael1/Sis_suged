// FORMULÁRIO DE ATIVIDADE DO GRÊMIO (criar ou editar): título, data e descrição.
//
import { useState } from 'react';
import { Atividade } from '../../types';
import { createAtividade, updateAtividade } from '../../api/gremios';
import Input from '@/core/components/ui/Input';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface AtividadeFormProps {
  gremioId: string;
  atividade?: Atividade;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AtividadeForm({ gremioId, atividade, onSuccess, onCancel }: AtividadeFormProps) {
  const [titulo, setTitulo] = useState(atividade?.titulo ?? '');
  const [data, setData] = useState(atividade?.data ? atividade.data.slice(0, 10) : '');
  const [descricao, setDescricao] = useState(atividade?.descricao ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const validate = () => {
    const e: Record<string, string> = {};
    if (!titulo.trim()) e.titulo = 'Informe o título';
    if (!data) e.data = 'Informe a data';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      const payload = { titulo, descricao: descricao || undefined, data: new Date(data).toISOString() };
      if (atividade) await updateAtividade(atividade.id, payload);
      else await createAtividade(gremioId, payload);
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao salvar atividade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {serverError}
        </div>
      )}
      <Input
        label="Título"
        required
        value={titulo}
        onChange={(e) => { setTitulo(e.target.value); setErrors((er) => ({ ...er, titulo: '' })); }}
        error={errors.titulo}
        placeholder="Ex: Feira cultural"
      />
      <Input
        label="Data"
        type="date"
        required
        value={data}
        onChange={(e) => { setData(e.target.value); setErrors((er) => ({ ...er, data: '' })); }}
        error={errors.data}
      />
      <Textarea
        label="Descrição"
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        rows={3}
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          {atividade ? 'Salvar Alterações' : 'Adicionar Atividade'}
        </Button>
      </div>
    </form>
  );
}
