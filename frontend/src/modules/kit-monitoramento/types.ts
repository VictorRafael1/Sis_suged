// TIPOS DO MÓDULO MONITORAMENTO DE KITS (formato dos dados que vêm do servidor).
// Se um campo novo for criado no banco/servidor, acrescente-o aqui também.
//
import { School } from '@/core/types';

// Equipamento (ex.: Notebook, quantidade 1).
export interface Equipment {
  id: string;
  name: string;
  quantity: number;
  notes?: string;
}

// Modelo de kit (ex.: Kit de Mediação) com a lista-padrão de equipamentos.
export interface KitModel {
  id: string;
  name: string;
  equipment: Equipment[];
  _count?: { kits: number };
}

// Foto de um kit.
export interface KitPhoto {
  id: string;
  kitId: string;
  url: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

// Kit: tem modelo, escola, equipamentos, fotos e histórico de transferências.
export interface Kit {
  id: string;
  code?: string;
  kitModelId: string;
  kitModel: KitModel;
  schoolId: string;
  school: School;
  equipment: Equipment[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  _count?: { transfers: number };
  transfers?: TransferRecord[];
  photos?: KitPhoto[];
}

// Registro de transferência de um kit entre duas escolas.
export interface TransferRecord {
  id: string;
  kitId: string;
  kit?: Kit;
  fromSchoolId: string;
  toSchoolId: string;
  fromSchoolName?: string;
  toSchoolName?: string;
  transferDate: string;
  notes?: string;
  recordedAt: string;
}

export interface MunicipioSemKits {
  municipio: string;
  totalEscolas: number;
  escolas: { name: string; inep: string; gre: string }[];
}

// Números do Dashboard (vêm de /api/stats).
export interface Stats {
  totalSchools: number;
  totalKits: number;
  totalTransfers: number;
  kitsByModel: { model: string; count: number }[];
  rankingMediacao: { schoolName: string; municipio: string; count: number }[];
  escolasSemKitMediacao: { name: string; inep: string; gre: string; municipio: string }[];
  totalEscolas: number;
  escolasSemKit: { name: string; inep: string; gre: string; municipio: string }[];
  municipiosComKits: number;
  municipiosSemKits: number;
  listaMunicipiosSemKits: MunicipioSemKits[];
}
