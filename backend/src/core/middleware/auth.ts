// ============================================================================
// SEGURANÇA: QUEM PODE ACESSAR O QUÊ
// ----------------------------------------------------------------------------
// Este arquivo contém os "porteiros" do sistema:
//   - authMiddleware: confere se a pessoa está logada (tem um token válido);
//   - masterOnly: deixa passar só o administrador "MASTER";
//   - requireManageXxx: deixa passar quem tem a permissão daquele módulo.
// Para proteger uma rota, basta colocar um desses porteiros antes dela.
// ============================================================================
//
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Lista de permissões que cada usuário pode ter (verdadeiro/falso).
// Para criar uma permissão nova de módulo: adicione aqui, em auth.ts (rotas),
// em users.ts, no schema.prisma e crie o "requireManageXxx" lá embaixo.
export interface UserPermissions {
  canManageSchools: boolean;
  canManageKits: boolean;
  canTransferKits: boolean;
  canViewMap: boolean;
  canManageGremios: boolean;
  canManagePreEnem: boolean;
  canManageUpes: boolean;
  canManageCace: boolean;
  canManageUabSuprimento: boolean;
  canManageGestores: boolean;
  canManageCalendarioPreEnem: boolean;
}

// Pedido (request) com os dados de quem está logado, preenchidos pelo authMiddleware.
export interface AuthRequest extends Request {
  userId?: string;
  userRole?: string;
  userPermissions?: UserPermissions;
}

// Endereço da troca de senha: é a única rota liberada para quem ainda precisa trocar a senha.
const CHANGE_PASSWORD_PATH = '/api/auth/change-password';

// Porteiro principal: exige o cabeçalho "Authorization: Bearer <token>".
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token não fornecido' });
    return;
  }

  // Extrai o token e valida usando a chave secreta JWT_SECRET (do arquivo .env).
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      role: string;
      permissions: UserPermissions;
      mustChangePassword?: boolean;
    };

    // Se a senha é provisória, bloqueia tudo até a pessoa trocá-la.
    if (decoded.mustChangePassword && !req.originalUrl.startsWith(CHANGE_PASSWORD_PATH)) {
      res.status(403).json({ error: 'PASSWORD_CHANGE_REQUIRED' });
      return;
    }

    // Guarda quem é a pessoa no pedido para as próximas funções usarem.
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    req.userPermissions = decoded.permissions;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

// Porteiro: só o administrador MASTER passa.
export function masterOnly(req: AuthRequest, res: Response, next: NextFunction): void {
  if (req.userRole !== 'MASTER') {
    res.status(403).json({ error: 'Acesso restrito a administradores Master' });
    return;
  }
  next();
}

// MASTER sempre passa; OPERATOR verifica a permissão específica
// Cria um porteiro para uma permissão específica.
function permissionGuard(permission: keyof UserPermissions) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (req.userRole === 'MASTER') { next(); return; }
    if (!req.userPermissions?.[permission]) {
      res.status(403).json({ error: 'Você não tem permissão para realizar esta ação' });
      return;
    }
    next();
  };
}

// Um porteiro pronto para cada permissão (use nas rotas):
export const requireManageSchools = permissionGuard('canManageSchools');
export const requireManageKits    = permissionGuard('canManageKits');
export const requireTransferKits  = permissionGuard('canTransferKits');
export const requireViewMap       = permissionGuard('canViewMap');
export const requireManageGremios = permissionGuard('canManageGremios');
export const requireManagePreEnem = permissionGuard('canManagePreEnem');
export const requireManageUpes    = permissionGuard('canManageUpes');
export const requireManageCace    = permissionGuard('canManageCace');
export const requireManageUabSuprimento = permissionGuard('canManageUabSuprimento');
export const requireManageGestores = permissionGuard('canManageGestores');
export const requireManageCalendarioPreEnem = permissionGuard('canManageCalendarioPreEnem');
