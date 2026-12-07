// JANELA "FINALIZAR EVENTO": escolhe a situação (Realizado, Adiado ou Cancelado) e registra o que aconteceu.
// Para adiar ou cancelar, o motivo é obrigatório.
//
import { useState } from 'react';
import { Evento } from '../types';
import { STATUS_EVENTO } from '../constants/tipos';
import { updateEvento } from '../api/eventos';
import { periodo } from '../utils';
import Modal from '@/core/components/ui/Modal';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface FinalizarModalProps {
  evento?: Evento;
  onClose: () => void;
  onDone: () => void;
}

const SITUACOES = STATUS_EVENTO.filter((s) => s.id !== 'AGENDADO');

// Finaliza a data do calendário: escolhe a situação (Realizado, Adiado, Cancelado) e registra o que aconteceu
export default function FinalizarModal({ evento, onClose, onDone }: FinalizarModalProps) {
  const [situacao, setSituacao] = useState<string>('REALIZADO');
  const [observacao, setObservacao] = useState(evento?.observacao ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const finalizar = async () => {
    if (!evento) return;
    if (situacao !== 'REALIZADO' && !observacao.trim()) { setError('Registre o motivo (o que aconteceu) para adiar ou cancelar.'); return; }
    setLoading(true);
    setError('');
    try {
      await updateEvento(evento.id, { status: situacao as Evento['status'], observacao: observacao.trim() || null });
      onDone();
    } catch {
      setError('Erro ao finalizar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={!!evento} onClose={onClose} title="Finalizar evento" size="md">
      {evento && (
        <div className="flex flex-col gap-4" key={evento.id}>
          <div>
            <p className="font-medium text-gray-900">{evento.titulo}</p>
            <p className="text-sm text-gray-500">{periodo(evento)}</p>
          </div>
          <Select label="Situação" required options={SITUACOES.map((s) => ({ value: s.id, label: s.label }))} value={situacao} onChange={(e) => { setSituacao(e.target.value); setError(''); }} />
          <Textarea label="O que aconteceu" rows={4} placeholder="Registre como foi o evento, público, ocorrências ou o motivo do adiamento/cancelamento" value={observacao} onChange={(e) => { setObservacao(e.target.value); setError(''); }} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Voltar</Button>
            <Button onClick={finalizar} loading={loading}>Finalizar</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
