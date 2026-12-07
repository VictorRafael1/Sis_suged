// TIPOS DO MÓDULO GESTORES ESCOLAR (formato dos dados vindos do servidor).
//
// Um gestor escolar: a escola/unidade, quem a gere e os contatos.
// O CPF do gestor não existe no sistema, de propósito.
export interface Gestor {
  id: string;
  inep: string;
  gre: string; // padrão oficial, ex.: "01ª GRE - Parnaíba"
  municipio: string;
  entidade: string;
  gestor: string;
  contato: string | null;
  endereco: string | null;
  email: string | null; // como digitado na planilha (pode ter mais de um)
  segundoContato: string | null; // nome/função
  segundoContatoTelefone: string | null;
  tempoGestao: string | null; // texto livre, ex.: "Desde 07/2023 - 6 meses"
  situacao: string; // EM ATIVIDADE | SEM SITUAÇÃO EDUCACIONAL SEDUC
  createdAt: string;
  updatedAt: string;
}

export type GestorInput = Omit<Gestor, 'id' | 'createdAt' | 'updatedAt'>;
