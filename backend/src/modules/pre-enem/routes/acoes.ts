// ROTAS DO MÓDULO PRÉ-ENEM: "AÇÕES"
// Uma ação é qualquer atividade do Pré-Enem (aulão, simulado, etc.). O que muda de
// um tipo para outro fica no campo livre "dados" (guardado em formato JSON), por isso
// novos tipos de ação não exigem mexer no banco.
//   GET    /api/pre-enem/acoes       -> lista (filtros: tipo, gre)
//   POST   /api/pre-enem/acoes       -> cria
//   PUT    /api/pre-enem/acoes/:id   -> edita
//   DELETE /api/pre-enem/acoes/:id   -> exclui
// Alterar exige a permissão "canManagePreEnem" (ou MASTER).
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManagePreEnem, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Campos de uma ação: tipo (obrigatório), data, GRE, município, alunos presenciais e "dados" extras.
const acaoSchema = z.object({
  tipo: z.string().min(1),
  data: z.string().nullable().optional(),
  gre: z.string().nullable().optional(),
  municipio: z.string().nullable().optional(),
  alunosPresenciais: z.number().int().nullable().optional(),
  dados: z.record(z.unknown()).default({}),
});

// Na edição o tipo não pode mudar e os demais campos são opcionais.
const acaoUpdateSchema = acaoSchema.omit({ tipo: true }).partial();

// Converte o texto da data para data de verdade (null apaga, undefined não mexe).
const toDate = (value?: string | null) => (value ? new Date(value) : value === null ? null : undefined);

// LISTAR ações, da data mais antiga para a mais nova (sem data vão para o fim).
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { tipo, gre } = req.query;
  const acoes = await prisma.preEnemAcao.findMany({
    where: {
      ...(tipo ? { tipo: tipo as string } : {}),
      ...(gre ? { gre: { contains: gre as string, mode: 'insensitive' } } : {}),
    },
    orderBy: [{ data: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
  });
  res.json(acoes);
});

// CRIAR ação.
router.post('/', requireManagePreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = acaoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { data, dados, ...rest } = parsed.data;
  const acao = await prisma.preEnemAcao.create({
    data: { ...rest, tipo: rest.tipo as string, data: toDate(data), dados: dados as object },
  });
  res.status(201).json(acao);
});

// EDITAR ação.
router.put('/:id', requireManagePreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = acaoUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.preEnemAcao.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Ação não encontrada' });
    return;
  }
  const { data, dados, ...rest } = parsed.data;
  const acao = await prisma.preEnemAcao.update({
    where: { id: req.params.id },
    data: { ...rest, data: toDate(data), ...(dados ? { dados: dados as object } : {}) },
  });
  res.json(acao);
});

// EXCLUIR ação.
router.delete('/:id', requireManagePreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.preEnemAcao.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Ação não encontrada' });
    return;
  }
  await prisma.preEnemAcao.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
