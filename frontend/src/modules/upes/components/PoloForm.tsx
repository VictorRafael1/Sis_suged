// FORMULÁRIO DE POLO UAB (criar/editar): nome, mantenedor e coordenadas para o mapa.
// Latitude e longitude devem ser informadas juntas (ou as duas em branco).
//
import { useState } from 'react';
import Input from '@/core/components/ui/Input';
import Button from '@/core/components/ui/Button';
import { createPolo, updatePolo } from '../api/upes';
import { UpesPolo } from '../types';

interface Props {
  polo?: UpesPolo;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function PoloForm({ polo, onSuccess, onCancel }: Props) {
  const [nome, setNome] = useState(polo?.nome ?? '');
  const [mantenedor, setMantenedor] = useState(polo?.mantenedor ?? '');
  const [lat, setLat] = useState(polo?.lat != null ? String(polo.lat) : '');
  const [lng, setLng] = useState(polo?.lng != null ? String(polo.lng) : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setError('Informe o nome do polo'); return; }
    // Converte o texto digitado em número (aceita vírgula decimal); vazio vira "nada".
    const parse = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
    const latN = parse(lat);
    const lngN = parse(lng);
    if ((latN === null) !== (lngN === null)) { setError('Informe latitude e longitude juntas (ou deixe as duas em branco)'); return; }
    if (latN !== null && lngN !== null && (!Number.isFinite(latN) || !Number.isFinite(lngN) || Math.abs(latN) > 90 || Math.abs(lngN) > 180)) {
      setError('Latitude/longitude inválidas');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = { nome: nome.trim(), mantenedor: mantenedor.trim().toUpperCase(), lat: latN, lng: lngN };
      if (polo) await updatePolo(polo.id, data);
      else await createPolo(data);
      onSuccess();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { error?: string } } };
      setError(typeof e2.response?.data?.error === 'string' ? e2.response.data.error : 'Erro ao salvar o polo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Polo (cidade)" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Input label="Mantenedor" placeholder="SEDUC, PREFEITURA, IFPI, UFPI..." value={mantenedor} onChange={(e) => setMantenedor(e.target.value)} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Latitude" placeholder="-5.0892" value={lat} onChange={(e) => setLat(e.target.value)} />
        <Input label="Longitude" placeholder="-42.8019" value={lng} onChange={(e) => setLng(e.target.value)} />
      </div>
      <p className="text-xs text-gray-500 -mt-2">Localização da sede do polo no mapa. Deixe em branco para o polo não aparecer no mapa.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>{polo ? 'Salvar' : 'Cadastrar'}</Button>
      </div>
    </form>
  );
}
