// FORMULÁRIO DE LOCAL UAPI (criar/editar/visualizar): município, território, GRE, endereço, coordenadas
// e escola vinculada. Regras por nível de acesso (propriedade "mode"):
//   master = digita livremente | editor = só escolhe municípios/territórios/GREs existentes | viewer = só visualiza.
//
import { useState } from 'react';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Button from '@/core/components/ui/Button';
import { createLocal, updateLocal } from '../api/uapi';
import { UapiLocal } from '../types';
import EscolaVinculada from './EscolaVinculada';
import { UpesAccess } from '../access';
import { MUNICIPIOS_PI } from '@/core/constants/municipiosPI';
import { resolveMunicipio } from '../uapiParse';

interface Props {
  local?: UapiLocal;
  mode: UpesAccess;
  territorios: string[];
  gres: string[];
  onSuccess: () => void;
  onCancel: () => void;
}

export default function UapiLocalForm({ local, mode, territorios, gres, onSuccess, onCancel }: Props) {
  const readOnly = mode === 'viewer';
  const livre = mode === 'master'; // só o Master digita valores novos e mexe nas coordenadas

  const [form, setForm] = useState({
    nome: local?.nome ?? '',
    municipio: local?.municipio ?? '',
    territorio: local?.territorio ?? '',
    gre: local?.gre ?? '',
    endereco: local?.endereco ?? '',
    lat: local?.lat != null ? String(local.lat) : '',
    lng: local?.lng != null ? String(local.lng) : '',
  });
  const [schoolId, setSchoolId] = useState<string | null>(local?.schoolId ?? null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  // Editor: o nome do local é o próprio município e as coordenadas vêm da tabela de municípios
  // Para o editor: ao escolher o município, o nome e as coordenadas do local são preenchidos sozinhos.
  const escolherMunicipio = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const municipio = e.target.value;
    const coords = municipio ? resolveMunicipio(municipio).coords : null;
    setForm((f) => ({
      ...f,
      municipio,
      nome: local ? f.nome : municipio,
      lat: local ? f.lat : coords ? String(coords[0]) : '',
      lng: local ? f.lng : coords ? String(coords[1]) : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    if (!form.nome.trim() || !form.municipio.trim()) { setError('Informe o município'); return; }
    const parse = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
    const lat = parse(form.lat);
    const lng = parse(form.lng);
    if ((lat === null) !== (lng === null)) { setError('Informe latitude e longitude juntas (ou deixe as duas em branco)'); return; }
    if (lat !== null && lng !== null && (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) {
      setError('Latitude/longitude inválidas');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = {
        nome: form.nome.trim(), municipio: form.municipio.trim(), territorio: form.territorio.trim(),
        gre: form.gre.trim(), endereco: form.endereco.trim(), lat, lng, schoolId,
      };
      if (local) await updateLocal(local.id, data);
      else await createLocal(data);
      onSuccess();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { error?: string } } };
      setError(typeof e2.response?.data?.error === 'string' ? e2.response.data.error : 'Erro ao salvar o local');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset disabled={readOnly} className="space-y-4 min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {livre ? (
            <>
              <Input label="Local (como na planilha)" required value={form.nome} onChange={set('nome')} />
              <Input label="Município (oficial)" required list="uapi-municipios" value={form.municipio} onChange={set('municipio')} />
              <Input label="Território de desenvolvimento" list="uapi-territorios" value={form.territorio} onChange={set('territorio')} />
              <Input label="GRE" placeholder="1ª" list="uapi-gres" value={form.gre} onChange={set('gre')} />
            </>
          ) : (
            <>
              <Select
                label="Município" required placeholder="Selecione..." value={form.municipio} onChange={escolherMunicipio}
                options={MUNICIPIOS_PI.map((m) => ({ value: m, label: m }))}
              />
              <Input label="Local" value={form.nome} disabled readOnly />
              <Select
                label="Território de desenvolvimento" placeholder="—" value={form.territorio} onChange={set('territorio')}
                options={territorios.map((t) => ({ value: t, label: t }))}
              />
              <Select
                label="GRE" placeholder="—" value={form.gre} onChange={set('gre')}
                options={gres.map((g) => ({ value: g, label: g }))}
              />
            </>
          )}
        </div>
        <Input label="Endereço" value={form.endereco} onChange={set('endereco')} />
        {livre ? (
          <div className="grid grid-cols-2 gap-4">
            <Input label="Latitude" value={form.lat} onChange={set('lat')} />
            <Input label="Longitude" value={form.lng} onChange={set('lng')} />
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Localização no mapa: {form.lat && form.lng ? 'preenchida automaticamente a partir do município.' : 'sem coordenadas (só o Master pode informar).'}
          </p>
        )}

        <EscolaVinculada schoolId={schoolId} onChange={setSchoolId} atual={local?.school ?? null} municipio={form.municipio} readOnly={readOnly} />
      </fieldset>

      <datalist id="uapi-municipios">{MUNICIPIOS_PI.map((m) => <option key={m} value={m} />)}</datalist>
      <datalist id="uapi-territorios">{territorios.map((t) => <option key={t} value={t} />)}</datalist>
      <datalist id="uapi-gres">{gres.map((g) => <option key={g} value={g} />)}</datalist>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>{local ? 'Salvar' : 'Cadastrar'}</Button>}
      </div>
    </form>
  );
}
