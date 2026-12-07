// ============================================================================
// ROTAS DE AUTENTICAÇÃO: login, renovar sessão e trocar senha
// Endereços: POST /api/auth/login, /api/auth/refresh, /api/auth/change-password
// ============================================================================
//
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

// "Router" agrupa as rotas deste arquivo; é exportado no fim e ligado no server.ts.
const router = Router();

// Regras de validação (zod) do que o login precisa receber: e-mail válido e senha preenchida.
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// A nova senha precisa ter pelo menos 6 caracteres.
const changePasswordSchema = z.object({
  newPassword: z.string().min(6),
});

// Monta a resposta de login: cria o TOKEN (um "crachá digital" válido por 2h)
// e devolve também os dados e permissões do usuário para o site usar.
function issueAuthResponse(user: {
  id: string;
  name: string;
  email: string;
  role: string;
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
  mustChangePassword: boolean;
}) {
  // Copia as permissões do usuário para dentro do token.
  const permissions = {
    canManageSchools: user.canManageSchools,
    canManageKits:    user.canManageKits,
    canTransferKits:  user.canTransferKits,
    canViewMap:       user.canViewMap,
    canManageGremios: user.canManageGremios,
    canManagePreEnem: user.canManagePreEnem,
    canManageUpes:    user.canManageUpes,
    canManageCace:    user.canManageCace,
    canManageUabSuprimento: user.canManageUabSuprimento,
    canManageGestores: user.canManageGestores,
    canManageCalendarioPreEnem: user.canManageCalendarioPreEnem,
  };

  // Assina o token com a chave secreta. expiresIn = validade do crachá (2 horas).
  const token = jwt.sign(
    { userId: user.id, role: user.role, permissions, mustChangePassword: user.mustChangePassword },
    process.env.JWT_SECRET!,
    { expiresIn: '2h' }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions,
      mustChangePassword: user.mustChangePassword,
    },
  };
}

// LOGIN: recebe e-mail e senha, confere no banco e devolve o token.
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email e senha são obrigatórios' });
    return;
  }

  const { email, password } = parsed.data;

  // Procura o usuário pelo e-mail.
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ error: 'Credenciais inválidas' });
    return;
  }

  // Compara a senha digitada com a senha criptografada guardada no banco.
  // Mensagem igual nos dois erros de propósito (não revela se o e-mail existe).
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: 'Credenciais inválidas' });
    return;
  }

  res.json(issueAuthResponse(user));
});

// Renova o token de uma sessão ainda válida, com as permissões atuais do usuário.
// Usado pelo Modo Painel (TV) para não expirar depois de 2h.
router.post('/refresh', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    res.status(401).json({ error: 'Usuário não encontrado' });
    return;
  }
  res.json(issueAuthResponse(user));
});

// E-mails que não podem trocar a senha (separados por vírgula). Padrão: o usuário público de consulta.
const PASSWORD_LOCKED_EMAILS = (process.env.PASSWORD_LOCKED_EMAILS ?? 'consulta@teste.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// TROCA DE SENHA: grava a nova senha criptografada e libera o acesso normal.
router.post('/change-password', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nova senha deve ter ao menos 6 caracteres' });
    return;
  }

  // Contas travadas (usuário público de consulta da demonstração) não podem trocar a senha.
  const current = await prisma.user.findUnique({ where: { id: req.userId }, select: { email: true } });
  if (current && PASSWORD_LOCKED_EMAILS.includes(current.email.toLowerCase())) {
    res.status(403).json({ error: 'A senha desta conta de demonstração não pode ser alterada' });
    return;
  }

  // Criptografa a senha antes de salvar (nunca se guarda a senha "pura").
  const hashed = await bcrypt.hash(parsed.data.newPassword, 10);
  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { password: hashed, mustChangePassword: false },
  });

  res.json(issueAuthResponse(user));
});

export default router;
