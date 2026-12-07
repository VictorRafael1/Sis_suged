// TIPOS DO MÓDULO CACE.
//
// Um conselho escolar. Os campos de situação (assinatura, ata...) guardam o texto da planilha original.
export interface CaceConselho {
  id: string;
  inep: string;
  territorio: string | null;
  gre: string | null;
  municipio: string | null;
  entidade: string;
  assinatura: string | null;
  tesoureiro: string | null;
  ata: string | null;
  calendario: string | null;
  estudantes: number | null;
  conselheiros: number | null;
  adequacao: string | null;
  vigenciaFim: string | null;
  observacao: string | null;
  createdAt: string;
  updatedAt: string;
}

// Relatório devolvido pela importação de planilha.
export interface CaceImportResult {
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: string[];
}

export type CaceConselhoInput = Omit<CaceConselho, 'id' | 'createdAt' | 'updatedAt'>;
