// TIPOS DO MÓDULO LABORATÓRIO DE REDAÇÃO (formato dos dados vindos do servidor).
//
// IA = corrigida só por inteligência artificial | PROFESSOR = também corrigida por professor.
export type Correcao = 'IA' | 'PROFESSOR';

// Dados exibidos na lista (sem as explicações longas).
export interface RedacaoResumo {
  id: string;
  aluno: string;
  envio: string;
  correcao: Correcao;
  corretor: string | null;
  escolaMatricula: string | null;
  escolaSede: string | null;
  gre: number | null;
  municipio: string | null;
  notaProfessor: number;
  notaIa: number;
  notaFinal: number;
  c1Nota: number;
  c2Nota: number;
  c3Nota: number;
  c4Nota: number;
  c5Nota: number;
}

// Redação completa (com as explicações de cada competência).
export interface Redacao extends RedacaoResumo {
  c1Explicacao: string | null;
  c2Explicacao: string | null;
  c3Explicacao: string | null;
  c4Explicacao: string | null;
  c5Explicacao: string | null;
  titulo: string | null;
  turma: string | null;
}

// Uma página de resultados da lista.
export interface RedacoesPage {
  items: RedacaoResumo[];
  total: number;
  page: number;
  pageSize: number;
}

// Filtros enviados ao servidor.
export interface RedacoesQuery {
  page: number;
  search?: string;
  gre?: string;
  correcao?: string;
  corretor?: string;
  notaMin?: string;
  notaMax?: string;
  ordem?: string;
}

export interface Filtros {
  gres: number[];
  corretores: string[];
}

// Números do dashboard.
export interface LabStats {
  total: number;
  alunos: number;
  escolas: number;
  ia: number; // toda redação passa pela IA
  somenteIa: number; // sem correção de professor
  professor: number;
  mediaFinal: number | null;
  competencias: (number | null)[];
  faixas: { faixa: string; total: number }[];
  porGre: { gre: number; total: number; media: number }[];
  corretores: { corretor: string; total: number; media: number }[];
  escolasTop: { escola: string; gre: number | null; total: number; media: number }[];
}

// Critérios da matriz de correção do ENEM (cada competência vale de 0 a 200)
export const COMPETENCIAS = [
  { key: 'c1', label: 'C1 · Norma culta' },
  { key: 'c2', label: 'C2 · Tema e repertório' },
  { key: 'c3', label: 'C3 · Argumentação' },
  { key: 'c4', label: 'C4 · Coesão' },
  { key: 'c5', label: 'C5 · Proposta de intervenção' },
] as const;

export interface CorretorDetalhe {
  corretor: string;
  total: number;
  alunos: number;
  escolas: number;
  mediaProfessor: number;
  mediaIa: number;
  diferencaMedia: number;
  maior: number;
  menor: number;
  primeiro: string;
  ultimo: string;
  faixas: { faixa: string; total: number }[];
  porGre: { gre: number; total: number }[];
  escolasTop: { escola: string; total: number; media: number }[];
}

export interface GreCorretores {
  gre: number;
  total: number;
  ia: number;
  somenteIa: number;
  professor: number;
  corretores: { corretor: string; total: number; media: number }[];
}

// Resultado (ou simulação) de um lote da importação do relatório.
export interface LabImportResult {
  criados: number;
  atualizados: number;
  iguais: number;
  semMunicipio: number;
  notaFinalCorrigida: number;
  correcaoMudou: number;
  erros: string[];
}
