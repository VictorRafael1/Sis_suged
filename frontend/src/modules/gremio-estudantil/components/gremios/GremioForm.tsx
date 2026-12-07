// FORMULÁRIO DE GRÊMIO (criar ou editar): escolha da escola (só escolas que ainda não têm grêmio),
// situação, oferta, localização (urbana/rural), técnico responsável, estatuto e observações.
//
import { useEffect, useState } from 'react';
import { School } from '@/core/types';
import { getSchools } from '@/core/api/schools';
import { Gremio, GremioStatus, GREMIO_STATUS_OPTIONS } from '../../types';
import { createGremio, updateGremio, uploadEstatuto, getGremios } from '../../api/gremios';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';
import DocumentField from './DocumentField';

interface GremioFormProps {
  gremio?: Gremio;
  onSuccess: () => void;
  onCancel: () => void;
}

// Textos exibidos para cada situação.
const STATUS_LABELS: Record<GremioStatus, string> = {
  ATIVO: 'Ativo',
  EM_ATUALIZACAO: 'Em atualização',
  INATIVO: 'Inativo',
};

const STATUS_SELECT_OPTIONS = GREMIO_STATUS_OPTIONS.map((s) => ({ value: s, label: STATUS_LABELS[s] }));

export default function GremioForm({ gremio, onSuccess, onCancel }: GremioFormProps) {
  // Escolas disponíveis (sem grêmio) para a caixa de seleção.
  const [availableSchools, setAvailableSchools] = useState<School[]>([]);
  const [loadingSchools, setLoadingSchools] = useState(!gremio);
  const [form, setForm] = useState({
    schoolId: gremio?.schoolId ?? '',
    estatutoUrl: gremio?.estatutoUrl ?? '',
    oferta: gremio?.oferta ?? '',
    localizacao: gremio?.localizacao ?? '',
    tecnico: gremio?.tecnico ?? '',
    status: gremio?.status ?? ('EM_ATUALIZACAO' as GremioStatus),
    observacao: gremio?.observacao ?? '',
  });
  const [estatutoFile, setEstatutoFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Ao criar um grêmio novo: carrega as escolas que ainda não têm grêmio.
  useEffect(() => {
    if (gremio) return;
    Promise.all([getSchools(), getGremios()]).then(([schoolsRes, gremiosRes]) => {
      const takenSchoolIds = new Set(gremiosRes.data.map((g) => g.schoolId));
      setAvailableSchools(schoolsRes.data.filter((s) => !takenSchoolIds.has(s.id)));
      setLoadingSchools(false);
    });
  }, [gremio]);

  const set = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
    setServerError('');
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!gremio && !form.schoolId) e.schoolId = 'Selecione a escola';
    return e;
  };

  // Salva o grêmio e, se um arquivo de estatuto foi escolhido, envia-o em seguida.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      let savedId: string;
      if (gremio) {
        const r = await updateGremio(gremio.id, {
          estatutoUrl: estatutoFile ? gremio.estatutoUrl : (form.estatutoUrl || undefined),
          oferta: form.oferta.trim() || null,
          localizacao: (form.localizacao || null) as 'URBANA' | 'RURAL' | null,
          tecnico: form.tecnico.trim() || null,
          status: form.status,
          observacao: form.observacao || undefined,
        });
        savedId = r.data.id;
      } else {
        const r = await createGremio({
          schoolId: form.schoolId,
          estatutoUrl: estatutoFile ? undefined : (form.estatutoUrl || undefined),
          oferta: form.oferta.trim() || null,
          localizacao: (form.localizacao || null) as 'URBANA' | 'RURAL' | null,
          tecnico: form.tecnico.trim() || null,
          status: form.status,
          observacao: form.observacao || undefined,
        });
        savedId = r.data.id;
      }
      if (estatutoFile) await uploadEstatuto(savedId, estatutoFile);
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao salvar grêmio');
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
      {gremio ? (
        <div>
          <p className="text-sm font-medium text-gray-700">Escola</p>
          <p className="text-sm text-gray-600 mt-1">{gremio.school.name}</p>
        </div>
      ) : (
        <Select
          label="Escola"
          required
          value={form.schoolId}
          onChange={(e) => set('schoolId', e.target.value)}
          error={errors.schoolId}
          disabled={loadingSchools}
          options={availableSchools.map((s) => ({ value: s.id, label: s.name }))}
          placeholder={loadingSchools ? 'Carregando...' : 'Selecione a escola...'}
        />
      )}
      <Select
        label="Situação"
        required
        value={form.status}
        onChange={(e) => set('status', e.target.value)}
        options={STATUS_SELECT_OPTIONS}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Oferta" placeholder="Ex.: MEDIO. EJA" value={form.oferta} onChange={(e) => set('oferta', e.target.value)} />
        <Select
          label="Localização"
          value={form.localizacao}
          onChange={(e) => set('localizacao', e.target.value)}
          options={[{ value: 'URBANA', label: 'Urbana' }, { value: 'RURAL', label: 'Rural' }]}
          placeholder="—"
        />
      </div>
      <Input label="Técnico responsável" placeholder="Ex.: Edna" value={form.tecnico} onChange={(e) => set('tecnico', e.target.value)} />
      <DocumentField
        label="Estatuto"
        url={form.estatutoUrl}
        onUrlChange={(v) => set('estatutoUrl', v)}
        file={estatutoFile}
        onFileChange={setEstatutoFile}
      />
      <Textarea
        label="Observação"
        value={form.observacao}
        onChange={(e) => set('observacao', e.target.value)}
        rows={3}
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          {gremio ? 'Salvar Alterações' : 'Cadastrar Grêmio'}
        </Button>
      </div>
    </form>
  );
}
