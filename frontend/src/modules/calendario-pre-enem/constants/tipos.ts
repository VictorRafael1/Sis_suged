// Tipos de evento do calendário (iguais aos usados em backend/prisma/data/convert_calendario_pre_enem.py)
// Um tipo de evento: id (gravado no banco), label (nome exibido) e cores (chip = etiqueta no calendário, dot = bolinha).
export interface TipoEvento {
  id: string;
  label: string;
  chip: string; // classes do chip no calendário
  dot: string; // cor do marcador
}

// LISTA DOS TIPOS DE EVENTO. Para criar um tipo novo, copie uma linha e mude id, label e cores (classes do Tailwind).
export const TIPOS_EVENTO: TipoEvento[] = [
  { id: 'ESTRADA', label: 'Pré-Enem na Estrada / Diálogos Enem', chip: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-blue-500' },
  { id: 'PPL', label: 'Pré-Enem PPL', chip: 'bg-purple-100 text-purple-800 border-purple-200', dot: 'bg-purple-500' },
  { id: 'QUIZZ', label: 'Quizz Enem', chip: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  { id: 'GAME', label: 'Pré-Enem Game', chip: 'bg-pink-100 text-pink-800 border-pink-200', dot: 'bg-pink-500' },
  { id: 'ESQUENTA', label: 'Esquenta', chip: 'bg-orange-100 text-orange-800 border-orange-200', dot: 'bg-orange-500' },
  { id: 'SIMULADO', label: 'Simula Enem', chip: 'bg-indigo-100 text-indigo-800 border-indigo-200', dot: 'bg-indigo-500' },
  { id: 'REVISAO', label: 'Revisão', chip: 'bg-teal-100 text-teal-800 border-teal-200', dot: 'bg-teal-500' },
  { id: 'AULAO', label: 'Aulão', chip: 'bg-cyan-100 text-cyan-800 border-cyan-200', dot: 'bg-cyan-500' },
  { id: 'DAY', label: 'Pré-Enem Day', chip: 'bg-lime-100 text-lime-800 border-lime-200', dot: 'bg-lime-500' },
  { id: 'PROVA_ENEM', label: 'Dia E — Provas do Enem', chip: 'bg-red-100 text-red-800 border-red-200', dot: 'bg-red-500' },
  { id: 'POS_ENEM', label: 'Pós-Enem', chip: 'bg-rose-100 text-rose-800 border-rose-200', dot: 'bg-rose-500' },
  { id: 'PONTO_FACULTATIVO', label: 'Ponto facultativo', chip: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' },
  { id: 'OUTRO', label: 'Outro', chip: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' },
];

// Procura um tipo pelo id; se não achar, usa o último ("Outro").
export const getTipo = (id: string) => TIPOS_EVENTO.find((t) => t.id === id) ?? TIPOS_EVENTO[TIPOS_EVENTO.length - 1];

// Situações possíveis de um evento.
export const STATUS_EVENTO = [
  { id: 'AGENDADO', label: 'Agendado' },
  { id: 'REALIZADO', label: 'Realizado' },
  { id: 'ADIADO', label: 'Adiado' },
  { id: 'CANCELADO', label: 'Cancelado' },
] as const;
