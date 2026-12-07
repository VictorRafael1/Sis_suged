// TIPOS DO MÓDULO GESTÃO ESCOLAR (formato dos dados vindos do servidor).
//
// Um registro: quem ocupava uma função (diretor, coordenador, secretário) em uma escola, em um ano.
// CPF e matrícula não vêm aqui: só o MASTER consegue pedi-los, um registro por vez (ver api/gestao.ts).
export interface Registro {
  id: string;
  ano: number;
  referencia: string | null; // aba/arquivo de origem, ex.: "OUT2023"
  inep: string | null;
  gre: string; // padrão oficial, ex.: "01ª GRE - Parnaíba"
  municipio: string | null;
  escola: string;
  funcao: string; // DIRETOR(A) | COORDENADOR(A) | SECRETARIO(A)
  nome: string;
  portaria: string | null;
  observacao: string | null;
  contato: string | null;
  email: string | null;
}

export interface DadosPessoais {
  cpf: string | null;
  matricula: string | null;
}

// Histórico de uma escola (agrupado pelo INEP).
export interface EscolaHistorico {
  inep: string;
  escola: string; // nome mais recente
  gre: string;
  municipio: string;
  diretores: Record<number, string[]>; // ano -> nomes dos diretores naquele ano
  registros: Registro[];
}

// Uma troca de diretor entre dois anos seguidos.
export interface Troca {
  inep: string;
  escola: string;
  gre: string;
  municipio: string;
  de: number;
  para: number;
  nomeDe: string;
  nomePara: string;
}
