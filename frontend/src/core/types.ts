// TIPOS E LISTAS COMPARTILHADAS
// Aqui ficam as "formas" dos dados usados pelo site (TypeScript) e algumas listas fixas.
// Se criar um campo novo no banco, acrescente-o também no tipo correspondente.
//
// As GREs (Gerências Regionais de Educação) que aparecem nas caixas de seleção.
export const GRE_OPTIONS = [
  '01ª GRE - Parnaíba',
  '02ª GRE - Barras',
  '03ª GRE - Piripiri',
  '04ª GRE - Teresina Norte',
  '05ª GRE - Campo Maior',
  '06ª GRE - Regeneração',
  '07ª GRE - Valença',
  '08ª GRE - Oeiras',
  '09ª GRE - Picos',
  '10ª GRE - Floriano',
  '11ª GRE - Uruçuí',
  '12ª GRE - São João do Piauí',
  '13ª GRE - São Raimundo Nonato',
  '14ª GRE - Bom Jesus',
  '15ª GRE - Corrente',
  '16ª GRE - Fronteiras',
  '17ª GRE - Paulistana',
  '18ª GRE - Grande Teresina',
  '19ª GRE - Teresina Sul',
  '20ª GRE - Teresina Leste',
  '21ª GRE - Teresina Sudeste',
] as const;

export type GRE = (typeof GRE_OPTIONS)[number];

// Formato de uma escola, como vem do servidor.
export interface School {
  id: string;
  name: string;
  inep: string;
  gre: string;
  municipio?: string;
  lat: number;
  lng: number;
  principalName: string;
  principalPhone: string;
  createdAt: string;
  updatedAt: string;
  _count?: { kits: number };
}

// Perfis: MASTER (administrador) ou OPERATOR (operador, com permissões individuais).
export type Role = 'MASTER' | 'OPERATOR';

// Permissões que um usuário pode ter (devem ser iguais às do backend).
export interface UserPermissions {
  canManageSchools: boolean;
  canManageKits:    boolean;
  canTransferKits:  boolean;
  canViewMap:       boolean;
  canManageGremios: boolean;
  canManagePreEnem: boolean;
  canManageUpes:    boolean;
  canManageCace:    boolean;
  canManageUabSuprimento: boolean;
  canManageGestores: boolean;
  canManageCalendarioPreEnem: boolean;
}

// Permissões marcadas por padrão ao criar um usuário novo.
export const DEFAULT_PERMISSIONS: UserPermissions = {
  canManageSchools: true,
  canManageKits:    true,
  canTransferKits:  true,
  canViewMap:       true,
  canManageGremios: true,
  canManagePreEnem: true,
  canManageUpes:    false,
  canManageCace:    true,
  canManageUabSuprimento: true,
  canManageGestores: false,
  canManageCalendarioPreEnem: true,
};

// Usuário logado.
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: UserPermissions;
  mustChangePassword: boolean;
}

// Usuário como aparece na lista de administração.
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  canManageSchools: boolean;
  canManageKits:    boolean;
  canTransferKits:  boolean;
  canViewMap:       boolean;
  canManageGremios: boolean;
  canManagePreEnem: boolean;
  canManageUpes:    boolean;
  canManageCace:    boolean;
  canManageUabSuprimento: boolean;
  canManageGestores: boolean;
  canManageCalendarioPreEnem: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}
