// TIPOS DO MÓDULO UAB / SUPRIMENTO.
//
// Documento anexado a um processo.
export interface UabDocumento {
  id: string;
  suprimentoId: string;
  nome: string;
  url: string;
  createdAt: string;
}

// Processo de suprimento de fundos de um polo em um trimestre (repasse). total = consumo + serviço.
export interface UabProcesso {
  id: string;
  repasse: number;
  gre: number | null;
  polo: string;
  territorio: string | null;
  coordenador: string | null;
  processo: string | null;
  linkSei: string | null;
  dataAbertura: string | null;
  dataPagamento: string | null;
  consumo: number;
  servico: number;
  total: number;
  dataLimite: string | null;
  prestacaoContas: string | null;
  observacao: string | null;
  documentos: UabDocumento[];
  createdAt: string;
  updatedAt: string;
}

export type UabProcessoInput = Partial<Omit<UabProcesso, 'id' | 'total' | 'documentos' | 'createdAt' | 'updatedAt'>>;

// Relatório devolvido pela importação de planilha.
export interface UabImportResult {
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: string[];
}
