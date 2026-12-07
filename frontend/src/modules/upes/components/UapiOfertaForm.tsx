// FORMULÁRIO DE OFERTA PREVISTA DA UAPI (criar/editar/visualizar): local, curso, grau, etapa, vagas,
// kits informados e observação. Segue as mesmas regras de acesso do formulário de local.
//
import { useState } from 'react';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';
import { createOfertaPrevista, updateOfertaPrevista, updateLocal } from '../api/uapi';
import EscolaVinculada from './EscolaVinculada';
import { UapiLocal, UapiOferta } from '../types';
import { GRAUS } from '../utils';
import { UpesAccess } from '../access';

interface Props {
  oferta?: UapiOferta;
  localId?: string;
  locais: UapiLocal[];
  cursos: string[];
  etapas: string[];
  mode: UpesAccess;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function UapiOfertaForm({ oferta, localId, locais, cursos, etapas, mode, onSuccess, onCancel }: Props) {
  const readOnly = mode === 'viewer';
  const livre = mode === 'master'; // só o Master digita valores novos
  const [form, setForm] = useState({
    localId: oferta?.localId ?? localId ?? '',
    curso: oferta?.curso ?? '',
    grau: oferta?.grau ?? '',
    etapa: oferta?.etapa ?? '',
    vagas: oferta?.vagas != null ? String(oferta.vagas) : '',
    kits: oferta?.kitsInformados != null ? String(oferta.kitsInformados) : '',
    observacao: oferta?.observacao ?? '',
  });
  // O vínculo com a escola é do local (vale para todas as ofertas dele): segue o local escolhido até ser alterado aqui
  const local = locais.find((l) => l.id === form.localId);
  // O vínculo com a escola pertence ao LOCAL: segue o local escolhido até o usuário alterar aqui.
  const [schoolTouched, setSchoolTouched] = useState(false);
  const [schoolChoice, setSchoolChoice] = useState<string | null>(null);
  const schoolId = schoolTouched ? schoolChoice : local?.schoolId ?? null;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const intOrNull = (v: string) => (v.trim() === '' ? null : Number(v));
  const validInt = (v: string) => v.trim() === '' || (Number.isInteger(Number(v)) && Number(v) >= 0);

  // Salvar: confere os campos obrigatórios e os números inteiros.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    const er: Record<string, string> = {};
    if (!form.localId) er.localId = 'Selecione o local';
    if (!form.curso.trim()) er.curso = 'Informe o curso';
    if (!form.grau) er.grau = 'Selecione o grau';
    if (!form.etapa.trim()) er.etapa = 'Informe a etapa';
    if (!validInt(form.vagas)) er.vagas = 'Número inteiro ≥ 0';
    if (!validInt(form.kits)) er.kits = 'Número inteiro ≥ 0';
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    setServerError('');
    try {
      const data = {
        localId: form.localId, curso: form.curso.trim().toUpperCase(), grau: form.grau, etapa: form.etapa.trim(),
        vagas: intOrNull(form.vagas), kitsInformados: intOrNull(form.kits), observacao: form.observacao.trim() || null,
      };
      if (schoolTouched && schoolId !== (local?.schoolId ?? null)) await updateLocal(form.localId, { schoolId });
      if (oferta) await updateOfertaPrevista(oferta.id, data);
      else await createOfertaPrevista(data);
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
          label="Local" required placeholder="Selecione..." value={form.localId} onChange={set('localId')}
          disabled={!!oferta}
          options={locais.map((l) => ({ value: l.id, label: l.nome }))} error={errors.localId}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {livre ? (
            <Input label="Curso" required list="uapi-cursos" value={form.curso} onChange={set('curso')} error={errors.curso} />
          ) : (
            <Select
              label="Curso" required placeholder="Selecione..." value={form.curso} onChange={set('curso')}
              options={cursos.map((c) => ({ value: c, label: c }))} error={errors.curso}
            />
          )}
          <Select
            label="Grau acadêmico" required placeholder="Selecione..." value={form.grau} onChange={set('grau')}
            options={GRAUS.map((g) => ({ value: g, label: g }))} error={errors.grau}
          />
          {livre ? (
            <Input label="Etapa / lote" required list="uapi-etapas" value={form.etapa} onChange={set('etapa')} error={errors.etapa} />
          ) : (
            <Select
              label="Etapa / lote" required placeholder="Selecione..." value={form.etapa} onChange={set('etapa')}
              options={etapas.map((c) => ({ value: c, label: c }))} error={errors.etapa}
            />
          )}
          <Input label="Vagas previstas" type="number" min={0} value={form.vagas} onChange={set('vagas')} error={errors.vagas} />
          <Input label="Kits informados (planilha)" type="number" min={0} value={form.kits} onChange={set('kits')} error={errors.kits} />
        </div>
        <Textarea label="Observação" rows={3} value={form.observacao} onChange={set('observacao')} />
        {local && (
          <EscolaVinculada
            key={local.id}
            schoolId={schoolId}
            onChange={(id) => { setSchoolChoice(id); setSchoolTouched(true); }}
            atual={local.school}
            municipio={local.municipio}
            kitsPlanilha={form.kits.trim() === '' ? null : Number(form.kits)}
            readOnly={readOnly}
          />
        )}
      </fieldset>
      {mode === 'editor' && <p className="text-xs text-gray-500">Curso e etapa novos só podem ser cadastrados pelo Master.</p>}
      <datalist id="uapi-cursos">{cursos.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="uapi-etapas">{etapas.map((c) => <option key={c} value={c} />)}</datalist>
      {serverError && <p className="text-sm text-red-600">{serverError}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>{oferta ? 'Salvar' : 'Cadastrar'}</Button>}
      </div>
    </form>
  );
}
