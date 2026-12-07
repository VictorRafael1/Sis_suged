// ETIQUETA DE SITUAÇÃO do evento (Realizado, Adiado, Cancelado, "A finalizar" ou Agendado), com cores.
// "A finalizar" = evento agendado cuja data já passou.
//
import { Evento } from '../types';
import { precisaFinalizar } from '../utils';
import Badge from '@/core/components/ui/Badge';

export default function StatusBadge({ evento }: { evento: Evento }) {
  if (evento.status === 'REALIZADO') return <Badge size="sm" label="Realizado" variant="green" />;
  if (evento.status === 'ADIADO') return <Badge size="sm" label="Adiado" variant="purple" />;
  if (evento.status === 'CANCELADO') return <Badge size="sm" label="Cancelado" variant="gray" />;
  if (precisaFinalizar(evento)) return <Badge size="sm" label="A finalizar" variant="orange" />;
  return <Badge size="sm" label="Agendado" variant="blue" />;
}
