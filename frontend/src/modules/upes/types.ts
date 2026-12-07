// TIPOS DO MÓDULO UPES (formato dos dados vindos do servidor).
// Duas famílias: UAB (UpesPolo/UpesOferta: cursos em andamento) e UAPI (UapiLocal/UapiOferta: ofertas previstas).
//
export interface UpesPolo {
  id: string;
  nome: string;
  mantenedor: string;
  ordem: number | null;
  lat: number | null;
  lng: number | null;
  _count?: { ofertas: number };
}

export interface UpesOferta {
  id: string;
  poloId: string;
  polo: { id: string; nome: string; mantenedor: string; lat: number | null; lng: number | null };
  curso: string;
  grau: string;
  ies: string;
  programa: string;
  alunos: number;
  anoEntrada: string;
  previsaoSaida: string;
}

export interface UpesOfertaInput {
  poloId: string;
  curso: string;
  grau: string;
  ies: string;
  programa: string;
  alunos: number;
  anoEntrada: string;
  previsaoSaida: string;
}

export interface UpesPoloInput {
  nome: string;
  mantenedor: string;
  lat?: number | null;
  lng?: number | null;
}

// Uma linha da planilha de polos/cursos.
export interface UpesImportRow {
  polo: string;
  mantenedor: string;
  ordem: number | null;
  lat: number | null;
  lng: number | null;
  curso: string;
  grau: string;
  ies: string;
  programa: string;
  alunos: number;
  anoEntrada: string;
  previsaoSaida: string;
}

export interface UpesImportResult {
  polosCreated: number;
  ofertasCreated: number;
  ofertasSkipped: number;
}

// ── UAPI: locais (polos UAPI) e ofertas previstas ────────────────────────────

export interface UapiOferta {
  id: string;
  localId: string;
  curso: string;
  grau: string;
  etapa: string;
  vagas: number | null;
  kitsInformados: number | null;
  observacao: string | null;
  importacaoId: string | null;
}

export interface UapiLocal {
  id: string;
  nome: string;
  municipio: string;
  territorio: string;
  gre: string;
  endereco: string;
  lat: number | null;
  lng: number | null;
  schoolId: string | null;
  school: { id: string; name: string; inep: string; municipio: string; _count: { kits: number } } | null;
  ofertas: UapiOferta[];
}

export interface UapiLocalInput {
  nome: string;
  municipio: string;
  territorio: string;
  gre: string;
  endereco: string;
  lat: number | null;
  lng: number | null;
  schoolId: string | null;
}

export interface UapiOfertaInput {
  localId: string;
  curso: string;
  grau: string;
  etapa: string;
  vagas: number | null;
  kitsInformados: number | null;
  observacao: string | null;
}

export interface UapiImportacao {
  id: string;
  arquivo: string;
  curso: string;
  etapa: string;
  locaisCriados: number;
  ofertasCriadas: number;
  createdAt: string;
}

export interface UapiImportRow {
  nome: string;
  municipio: string;
  territorio: string;
  gre: string;
  endereco: string;
  lat: number | null;
  lng: number | null;
  kitsInformados: number | null;
  observacao: string | null;
}

export interface UapiImportResult {
  importacaoId: string;
  locaisCriados: number;
  ofertasCriadas: number;
  ofertasIgnoradas: number;
  locaisCompletados: string[];
  divergencias: string[];
}
