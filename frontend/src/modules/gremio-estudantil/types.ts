// TIPOS DO MÓDULO GRÊMIO ESTUDANTIL (formato dos dados vindos do servidor).
// Hierarquia: Grêmio -> Mandatos (gestões) -> Membros (diretoria); o grêmio também tem Atividades.
//
import { School } from '@/core/types';

// Situações possíveis de um grêmio (devem ser iguais às do servidor).
export const GREMIO_STATUS_OPTIONS = ['ATIVO', 'EM_ATUALIZACAO', 'INATIVO'] as const;
export type GremioStatus = (typeof GREMIO_STATUS_OPTIONS)[number];

// Cargos possíveis na diretoria.
export const CARGO_OPTIONS = ['PRESIDENTE', 'VICE_PRESIDENTE', 'SECRETARIO', 'TESOUREIRO', 'OUTRO'] as const;
export type CargoDiretoria = (typeof CARGO_OPTIONS)[number];

export interface Membro {
  id: string;
  mandatoId: string;
  nome: string;
  cargo: CargoDiretoria;
  contato?: string;
  createdAt: string;
}

// Mandato = uma gestão. As datas podem faltar (planilhas antigas só tinham mês/ano): nesse caso o texto fica em vigenciaTexto.
export interface Mandato {
  id: string;
  gremioId: string;
  dataPosse?: string | null;
  dataVigencia?: string | null;
  vigenciaTexto?: string | null;
  ataPosseUrl?: string;
  createdAt: string;
  membros: Membro[];
}

export interface Atividade {
  id: string;
  gremioId: string;
  titulo: string;
  descricao?: string;
  data: string;
  createdAt: string;
}

export interface Gremio {
  id: string;
  schoolId: string;
  school: School;
  estatutoUrl?: string;
  oferta?: string | null;
  localizacao?: 'URBANA' | 'RURAL' | null;
  tecnico?: string | null;
  status: GremioStatus;
  observacao?: string;
  createdAt: string;
  updatedAt: string;
  mandatos?: Mandato[];
  atividades?: Atividade[];
}

// Relatório devolvido pela importação de planilha.
export interface GremioImportResult {
  gremiosCriados: number;
  escolasCriadas: number;
  tecnicosCompletados: number;
  ignorados: string[];
  erros: string[];
}
