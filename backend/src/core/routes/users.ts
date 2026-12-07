// ============================================================================
// ROTAS DE USUÁRIOS (somente administrador MASTER)
// GET    /api/users                    -> lista usuários
// POST   /api/users                    -> cria usuário
// PUT    /api/users/:id                -> edita usuário e permissões
// POST   /api/users/:id/reset-password -> redefine a senha
// DELETE /api/users/:id                -> exclui usuário
// ============================================================================
//
import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { authMiddleware, masterOnly, AuthRequest } from '../middleware/auth';
import { generateRandomPassword } from '../lib/randomPassword';

const router = Router();
// Todas as rotas abaixo exigem estar logado E ser MASTER.
router.use(authMiddleware, masterOnly);

// Permissões que podem ser marcadas para cada usuário (verdadeiro/falso).
// Ao criar uma permissão nova de módulo, acrescente aqui também.
const permissionsSchema = z.object({
  canManageSchools: z.boolean(),
  canManageKits:    z.boolean(),
  canTransferKits:  z.boolean(),
  canViewMap:       z.boolean(),
  canManageGremios: z.boolean(),
  canManagePreEnem: z.boolean(),
  canManageUpes:    z.boolean(),
  canManageCace:    z.boolean(),
  canManageUabSuprimento: z.boolean(),
  canManageGestores: z.boolean(),
  canManageCalendarioPreEnem: z.boolean(),
});

// Dados exigidos para CRIAR um usuário (nome, e-mail, senha de 6+ caracteres, perfil e permissões).
const createUserSchema = z.object({
  name:        z.string().min(2),
  email:       z.string().email(),
  password:    z.string().min(6),
  role:        z.enum(['MASTER', 'OPERATOR']),
  permissions: permissionsSchema,
});

// Dados para EDITAR um usuário. A senha é opcional: só muda se for enviada.
const updateUserSchema = z.object({
  name:        z.string().min(2),
  email:       z.string().email(),
  role:        z.enum(['MASTER', 'OPERATOR']),
  permissions: permissionsSchema,
  password:    z.string().min(6).optional(),
});

// Redefinição de senha: "manual" (administrador digita) ou "random" (sistema gera).
const resetPasswordSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('manual'), password: z.string().min(6) }),
  z.object({ mode: z.literal('random') }),
]);

// Campos do usuário que podem sair na resposta. A senha NUNCA está na lista, de propósito.
const userSelect = {
  id:                 true,
  name:               true,
  email:              true,
  role:               true,
  canManageSchools:   true,
  canManageKits:      true,
  canTransferKits:    true,
  canViewMap:         true,
  canManageGremios:   true,
  canManagePreEnem:   true,
  canManageUpes:      true,
  canManageCace:      true,
  canManageUabSuprimento: true,
  canManageGestores: false,
  canManageCalendarioPreEnem: true,
  mustChangePassword: true,
  createdAt:          true,
};

// LISTAR todos os usuários, em ordem alfabética.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    select: userSelect,
    orderBy: { name: 'asc' },
  });
  res.json(users);
});

// CRIAR usuário: valida os dados, impede e-mail repetido e salva a senha criptografada.
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    res.status(409).json({ error: 'Email já cadastrado' });
    return;
  }

  const { permissions, password, ...rest } = parsed.data;
  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name: rest.name, email: rest.email, role: rest.role, password: hashed, ...permissions },
    select: userSelect,
  });
  res.status(201).json(user);
});

// EDITAR usuário (o :id vem do endereço).
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { password, permissions, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest, ...permissions };
  // Só troca a senha se uma nova foi informada.
  if (password) data.password = await bcrypt.hash(password, 10);

  const existing = await prisma.user.findFirst({
    where: { email: rest.email, NOT: { id: req.params.id } },
  });
  if (existing) {
    res.status(409).json({ error: 'Email já cadastrado por outro usuário' });
    return;
  }

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data,
    select: userSelect,
  });
  res.json(user);
});

// REDEFINIR SENHA.
router.post('/:id/reset-password', async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Usuário não encontrado' });
    return;
  }

  // Modo manual: usa a senha digitada e NÃO obriga a trocar no próximo login.
  if (parsed.data.mode === 'manual') {
    const hashed = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { password: hashed, mustChangePassword: false },
      select: userSelect,
    });
    res.json({ user });
    return;
  }

  // Modo aleatório: gera a senha e devolve em texto UMA vez para o administrador repassar
  // à pessoa. Nesta demonstração a troca no primeiro acesso NÃO é obrigatória.
  const generatedPassword = generateRandomPassword();
  const hashed = await bcrypt.hash(generatedPassword, 10);
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { password: hashed, mustChangePassword: false },
    select: userSelect,
  });
  res.json({ user, generatedPassword });
});

// EXCLUIR usuário (não permite excluir a própria conta).
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.params.id === req.userId) {
    res.status(400).json({ error: 'Você não pode excluir sua própria conta' });
    return;
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
