// FORMULÁRIO DE AÇÃO DO PRÉ-ENEM. Os campos são montados automaticamente a partir da definição do
// tipo de ação (constants/tipos.ts): cada tipo de ação tem os seus campos. Em modo "readOnly" só exibe.
//
import { useState } from 'react';
import { PreEnemAcao } from '../types';
import { FieldConfig, TipoConfig } from '../constants/tipos';
import { createAcao, updateAcao } from '../api/acoes';
import Input from '@/core/components/ui/Input';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface AcaoFormProps {
  tipo: TipoConfig;
  acao?: PreEnemAcao;
  readOnly?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

const toInputValue = (v: unknown) => (v === undefined || v === null ? '' : String(v));

// Escolhe o campo certo (texto, texto grande, número, dinheiro, data ou link) conforme o tipo do campo.
function fieldInput(field: FieldConfig, value: string, onChange: (v: string) => void) {
  const common = { label: field.label, value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) };
  switch (field.kind) {
    case 'textarea':
      return <Textarea key={field.key} rows={3} {...common} />;
    case 'date':
      return <Input key={field.key} type="date" {...common} />;
    case 'number':
      return <Input key={field.key} type="number" min={0} step={1} {...common} />;
    case 'money':
      return <Input key={field.key} type="number" min={0} step={0.01} {...common} />;
    case 'url':
      return <Input key={field.key} type="url" placeholder="https://" {...common} />;
    default:
      return <Input key={field.key} {...common} />;
  }
}

export default function AcaoForm({ tipo, acao, readOnly, onSuccess, onCancel }: AcaoFormProps) {
  // Valores dos campos digitados.
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(tipo.fields.map((f) => [f.key, toInputValue(acao?.dados[f.key])]))
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Salvar: separa os campos "especiais" (data, GRE, município, alunos presenciais), que ficam em colunas
  // próprias do banco, dos demais, que são guardados juntos no campo "dados".
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dados: Record<string, string | number> = {};
    for (const f of tipo.fields) {
      const raw = values[f.key]?.trim();
      if (!raw) continue;
      dados[f.key] = f.kind === 'number' || f.kind === 'money' ? Number(raw) : raw;
    }

    const byRole = (role: FieldConfig['role']) => {
      const field = tipo.fields.find((f) => f.role === role);
      return field ? dados[field.key] : undefined;
    };
    const payload = {
      tipo: tipo.id,
      data: (byRole('data') as string | undefined) ?? null,
      gre: (byRole('gre') as string | undefined) ?? null,
      municipio: (byRole('municipio') as string | undefined) ?? null,
      alunosPresenciais: (byRole('alunos') as number | undefined) ?? null,
      dados,
    };

    setLoading(true);
    setServerError('');
    try {
      if (acao) await updateAcao(acao.id, payload);
      else await createAcao(payload);
      onSuccess();
    } catch {
      setServerError('Erro ao salvar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        {tipo.fields.map((f) => (
          <div key={f.key} className={f.kind === 'textarea' ? 'md:col-span-2' : ''}>
            {fieldInput(f, values[f.key], (v) => setValues((prev) => ({ ...prev, [f.key]: v })))}
          </div>
        ))}
      </fieldset>
      {serverError && <p className="text-sm text-red-600">{serverError}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>Salvar</Button>}
      </div>
    </form>
  );
}
