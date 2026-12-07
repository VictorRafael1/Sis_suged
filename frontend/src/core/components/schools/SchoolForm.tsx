// FORMULÁRIO DE ESCOLA (usado para cadastrar e para editar, dentro de uma janela).
// Se receber "school", é edição; senão, cadastro novo.
//
import { useState } from 'react';
import { School, GRE_OPTIONS } from '@/core/types';
import { createSchool, updateSchool } from '@/core/api/schools';
import { parseCoordPair } from '@/core/utils/coords';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Button from '@/core/components/ui/Button';

interface SchoolFormProps {
  school?: School;
  onSuccess: () => void;
  onCancel: () => void;
}

// Opções da caixa de GRE (vêm de GRE_OPTIONS em core/types.ts).
const GRE_SELECT_OPTIONS = GRE_OPTIONS.map((g) => ({ value: g, label: g }));

// Formata o telefone enquanto digita: (86) 99999-9999.
const formatPhone = (v: string) =>
  v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{1,4})$/, '$1-$2')
    .slice(0, 15);

export default function SchoolForm({ school, onSuccess, onCancel }: SchoolFormProps) {
  // Valores dos campos. As coordenadas ficam num único campo de texto "latitude, longitude".
  const [form, setForm] = useState({
    name: school?.name ?? '',
    inep: school?.inep ?? '',
    gre: school?.gre ?? '',
    municipio: school?.municipio ?? '',
    coords: school?.lat ? `${school.lat}, ${school.lng}` : '',
    principalName: school?.principalName ?? '',
    principalPhone: school?.principalPhone ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const set = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
    setServerError('');
  };

  // Regras: nome 3+ letras, INEP com 8 dígitos, GRE escolhida, coordenadas válidas dentro do Piauí,
  // nome e telefone do diretor.
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name || form.name.length < 3) e.name = 'Nome deve ter ao menos 3 caracteres';
    if (!form.inep || !/^\d{8}$/.test(form.inep)) e.inep = 'INEP deve ter exatamente 8 dígitos';
    if (!form.gre) e.gre = 'Selecione a GRE';
    const coordPair = parseCoordPair(form.coords);
    if (!coordPair || coordPair[0] < -11.1 || coordPair[0] > -2.7 || coordPair[1] < -45.9 || coordPair[1] > -40.2)
      e.coords = 'Coordenadas inválidas. Use o formato: -5.0892, -42.8019 (também aceita vírgula decimal: -5,0892, -42,8019)';
    if (!form.principalName || form.principalName.length < 3) e.principalName = 'Nome deve ter ao menos 3 caracteres';
    if (!form.principalPhone || form.principalPhone.replace(/\D/g, '').length < 10) e.principalPhone = 'Telefone inválido';
    return e;
  };

  // Salvar: atualiza se for edição, cria se for novo.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      const coordPair = parseCoordPair(form.coords)!;
      const data = {
        name: form.name,
        inep: form.inep,
        gre: form.gre,
        municipio: form.municipio,
        lat: coordPair[0],
        lng: coordPair[1],
        principalName: form.principalName,
        principalPhone: form.principalPhone,
      };
      if (school) await updateSchool(school.id, data);
      else await createSchool(data);
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao salvar escola');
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
        label="Nome da Escola"
        required
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
        error={errors.name}
        placeholder="Ex: E.E. João Pessoa"
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="INEP"
          required
          value={form.inep}
          onChange={(e) => set('inep', e.target.value.replace(/\D/g, '').slice(0, 8))}
          error={errors.inep}
          placeholder="12345678"
          maxLength={8}
        />
        <Select
          label="GRE"
          required
          value={form.gre}
          onChange={(e) => set('gre', e.target.value)}
          error={errors.gre}
          options={GRE_SELECT_OPTIONS}
          placeholder="Selecione..."
        />
      </div>
      <Input
        label="Município"
        value={form.municipio}
        onChange={(e) => set('municipio', e.target.value)}
        error={errors.municipio}
        placeholder="Ex: Teresina"
      />
      <Input
        label="Coordenadas (Latitude, Longitude)"
        required
        value={form.coords}
        onChange={(e) => set('coords', e.target.value)}
        error={errors.coords}
        placeholder="-5.0892, -42.8019"
      />
      <Input
        label="Nome do Diretor(a)"
        required
        value={form.principalName}
        onChange={(e) => set('principalName', e.target.value)}
        error={errors.principalName}
        placeholder="Ex: Maria Silva"
      />
      <Input
        label="Telefone do Diretor(a)"
        required
        value={form.principalPhone}
        onChange={(e) => set('principalPhone', formatPhone(e.target.value))}
        error={errors.principalPhone}
        placeholder="(86) 99999-9999"
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          {school ? 'Salvar Alterações' : 'Cadastrar Escola'}
        </Button>
      </div>
    </form>
  );
}
