// FORMULÁRIO DE EVENTO (criar/editar/visualizar): data (e data final), tipo, título, GREs, município,
// local, turno, situação e observação. Ao editar, tem botão de excluir. Com "readOnly" só exibe.
//
import { useState } from 'react';
import { Evento } from '../types';
import { TIPOS_EVENTO, STATUS_EVENTO } from '../constants/tipos';
import { createEvento, updateEvento, deleteEvento } from '../api/eventos';
import { dia, formatDate } from '../utils';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface EventoFormProps {
  evento?: Evento;
  dataInicial?: string;
  readOnly?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

// Pega a mensagem de erro que veio do servidor.
const apiError = (err: unknown, fallback: string) => {
  const msg = (err as { response?: { data?: { error?: unknown } } }).response?.data?.error;
  return typeof msg === 'string' ? msg : fallback;
};

export default function EventoForm({ evento, dataInicial, readOnly, onSuccess, onCancel }: EventoFormProps) {
  const [v, setV] = useState({
    data: evento ? dia(evento.data) : dataInicial ?? '',
    dataFim: evento?.dataFim ? dia(evento.dataFim) : '',
    tipo: evento?.tipo ?? 'ESTRADA',
    titulo: evento?.titulo ?? '',
    gres: (evento?.gres ?? []).join(', '),
    municipio: evento?.municipio ?? '',
    local: evento?.local ?? '',
    turno: evento?.turno ?? '',
    status: evento?.status ?? 'AGENDADO',
    observacao: evento?.observacao ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));

  // Salvar: confere a data final, converte "21, 18" em lista de GREs e cria ou edita.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (v.dataFim && v.dataFim < v.data) { setError('A data final não pode ser antes da data inicial.'); return; }
    const payload = {
      data: v.data,
      dataFim: v.dataFim || null,
      tipo: v.tipo,
      titulo: v.titulo.trim(),
      gres: v.gres.split(/[,;\s]+/).map((g) => g.replace(/\D/g, '')).filter(Boolean),
      municipio: v.municipio.trim() || null,
      local: v.local.trim() || null,
      turno: (v.turno || null) as 'MANHÃ' | 'TARDE' | null,
      status: v.status as Evento['status'],
      observacao: v.observacao.trim() || null,
    };
    setLoading(true);
    setError('');
    try {
      if (evento) await updateEvento(evento.id, payload);
      else await createEvento(payload);
      onSuccess();
    } catch (err) {
      setError(apiError(err, 'Erro ao salvar. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  };

  // Excluir o evento (pede confirmação).
  const handleDelete = async () => {
    if (!evento || !window.confirm('Excluir este evento? Esta operação não pode ser desfeita.')) return;
    setLoading(true);
    try {
      await deleteEvento(evento.id);
      onSuccess();
    } catch (err) {
      setError(apiError(err, 'Erro ao excluir.'));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <Input label="Data" type="date" required value={v.data} onChange={set('data')} />
        <Input label="Data final (se durar mais de um dia)" type="date" value={v.dataFim} onChange={set('dataFim')} />
        <Select label="Tipo" required options={TIPOS_EVENTO.map((t) => ({ value: t.id, label: t.label }))} value={v.tipo} onChange={set('tipo')} />
        <Select label="Turno" placeholder="—" options={[{ value: 'MANHÃ', label: 'Manhã' }, { value: 'TARDE', label: 'Tarde' }]} value={v.turno} onChange={set('turno')} />
        <div className="md:col-span-2">
          <Input label="Título" required value={v.titulo} onChange={set('titulo')} />
        </div>
        <Input label="GREs (números separados por vírgula)" placeholder="Ex.: 21, 18" value={v.gres} onChange={set('gres')} />
        <Input label="Município" value={v.municipio} onChange={set('municipio')} />
        <div className="md:col-span-2">
          <Input label="Local" placeholder="Ex.: Penitenciária Irmão Guido" value={v.local} onChange={set('local')} />
        </div>
        <Select label="Situação" options={STATUS_EVENTO.map((s) => ({ value: s.id, label: s.label }))} value={v.status} onChange={set('status')} />
        {evento?.finalizadoEm && v.status !== 'AGENDADO' && (
          <p className="text-xs text-gray-500 self-end pb-2">Finalizado em {formatDate(evento.finalizadoEm)}</p>
        )}
        <div className="md:col-span-2">
          <Textarea label="Observação / relato do que aconteceu" rows={3} value={v.observacao} onChange={set('observacao')} />
        </div>
      </fieldset>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center justify-between gap-2">
        <div>
          {evento && !readOnly && (
            <Button type="button" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={handleDelete} disabled={loading}>Excluir</Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
          {!readOnly && <Button type="submit" loading={loading}>Salvar</Button>}
        </div>
      </div>
    </form>
  );
}
