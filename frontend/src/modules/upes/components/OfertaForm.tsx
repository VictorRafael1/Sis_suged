// FORMULÁRIO DE OFERTA DE CURSO NO POLO UAB (criar/editar/visualizar): polo, curso, grau, IES, programa,
// nº de alunos, ano de entrada e previsão de saída (formato 2025.1 = ano.semestre).
//
import { useState } from 'react';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Button from '@/core/components/ui/Button';
import { createOferta, updateOferta } from '../api/upes';
import { UpesOferta, UpesPolo } from '../types';
import { GRAUS } from '../utils';

interface Props {
  oferta?: UpesOferta;
  polos: UpesPolo[];
  ieses: string[];
  programas: string[];
  readOnly?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

// Formato aceito para ano de entrada/saída.
const SEMESTRE = /^\d{4}\.[12]$/;

export default function OfertaForm({ oferta, polos, ieses, programas, readOnly, onSuccess, onCancel }: Props) {
  const [form, setForm] = useState({
    poloId: oferta?.poloId ?? '',
    curso: oferta?.curso ?? '',
    grau: oferta?.grau ?? '',
    ies: oferta?.ies ?? '',
    programa: oferta?.programa ?? '',
    alunos: String(oferta?.alunos ?? ''),
    anoEntrada: oferta?.anoEntrada ?? '',
    previsaoSaida: oferta?.previsaoSaida ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  // Confere cada campo e preenche a mensagem de erro dos inválidos.
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.poloId) e.poloId = 'Selecione o polo';
    if (!form.curso.trim()) e.curso = 'Informe o curso';
    if (!form.grau) e.grau = 'Selecione o grau';
    if (!form.ies.trim()) e.ies = 'Informe a IES';
    if (!form.programa.trim()) e.programa = 'Informe o programa';
    if (form.alunos === '' || Number(form.alunos) < 0 || !Number.isInteger(Number(form.alunos))) e.alunos = 'Número inteiro ≥ 0';
    if (!SEMESTRE.test(form.anoEntrada)) e.anoEntrada = 'Formato 2025.1';
    if (!SEMESTRE.test(form.previsaoSaida)) e.previsaoSaida = 'Formato 2027.2';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (readOnly || !validate()) return;
    setLoading(true);
    setServerError('');
    try {
      const data = {
        poloId: form.poloId,
        curso: form.curso.trim(),
        grau: form.grau,
        ies: form.ies.trim().toUpperCase(),
        programa: form.programa.trim(),
        alunos: Number(form.alunos),
        anoEntrada: form.anoEntrada,
        previsaoSaida: form.previsaoSaida,
      };
      if (oferta) await updateOferta(oferta.id, data);
      else await createOferta(data);
      onSuccess();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { error?: string } } };
      setServerError(typeof e2.response?.data?.error === 'string' ? e2.response.data.error : 'Erro ao salvar a oferta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset disabled={readOnly} className="space-y-4 min-w-0">
        <Select
          label="Polo" required placeholder="Selecione..." value={form.poloId} onChange={set('poloId')}
          options={polos.map((p) => ({ value: p.id, label: p.mantenedor ? `${p.nome} — ${p.mantenedor}` : p.nome }))}
          error={errors.poloId}
        />
        <Input label="Curso" required value={form.curso} onChange={set('curso')} error={errors.curso} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Grau acadêmico" required placeholder="Selecione..." value={form.grau} onChange={set('grau')}
            options={GRAUS.map((g) => ({ value: g, label: g }))} error={errors.grau}
          />
          <Input label="IES ofertante" required list="upes-ies" value={form.ies} onChange={set('ies')} error={errors.ies} />
          <Input label="Programa" required list="upes-programas" value={form.programa} onChange={set('programa')} error={errors.programa} />
          <Input label="Alunos cursantes" required type="number" min={0} value={form.alunos} onChange={set('alunos')} error={errors.alunos} />
          <Input label="Ano de entrada" required placeholder="2025.1" value={form.anoEntrada} onChange={set('anoEntrada')} error={errors.anoEntrada} />
          <Input label="Previsão de saída" required placeholder="2028.2" value={form.previsaoSaida} onChange={set('previsaoSaida')} error={errors.previsaoSaida} />
        </div>
      </fieldset>
      <datalist id="upes-ies">{ieses.map((i) => <option key={i} value={i} />)}</datalist>
      <datalist id="upes-programas">{programas.map((p) => <option key={p} value={p} />)}</datalist>
      {serverError && <p className="text-sm text-red-600">{serverError}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>{oferta ? 'Salvar' : 'Cadastrar'}</Button>}
      </div>
    </form>
  );
}
