// TIPOS DO MÓDULO CALENDÁRIO PRÉ-ENEM.
//
export type StatusEvento = 'AGENDADO' | 'REALIZADO' | 'ADIADO' | 'CANCELADO';

// Um evento do calendário (a data final só existe em eventos de mais de um dia).
export interface Evento {
  id: string;
  data: string;
  dataFim: string | null;
  tipo: string;
  titulo: string;
  gres: string[];
  municipio: string | null;
  local: string | null;
  turno: 'MANHÃ' | 'TARDE' | null;
  status: StatusEvento;
  observacao: string | null;
  finalizadoEm: string | null;
  createdAt: string;
  updatedAt: string;
}

export type EventoInput = Partial<Omit<Evento, 'id' | 'finalizadoEm' | 'createdAt' | 'updatedAt'>>;
