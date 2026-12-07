// ROTAS DE MODELOS DE KIT (ex.: Kit de Mediação, Kit Modernizado)
// Cada modelo tem uma lista-padrão de equipamentos (o "template").
// GET    /api/kit-models                    -> lista
// POST   /api/kit-models                    -> cria (MASTER)
// DELETE /api/kit-models/:id                -> exclui (MASTER)
// PUT    /api/kit-models/:id/equipment      -> troca a lista-padrão (MASTER)
// POST   /api/kit-models/:id/sync-equipment -> copia a lista-padrão para todos os kits do modelo (MASTER)
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, masterOnly, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Formato da lista de equipamentos: nome, quantidade (inteiro >= 1) e observação opcional.
const equipmentSchema = z.array(
  z.object({
    name: z.string().min(1),
    quantity: z.number().int().min(1),
    notes: z.string().optional(),
  })
);

// LISTAR modelos com equipamentos e quantidade de kits.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const models = await prisma.kitModel.findMany({
    include: { equipment: true, _count: { select: { kits: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(models);
});

const createModelSchema = z.object({ name: z.string().min(1) });

// CRIAR modelo (nome não pode repetir).
router.post('/', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = createModelSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.kitModel.findUnique({ where: { name: parsed.data.name } });
  if (existing) {
    res.status(409).json({ error: 'Já existe um modelo com este nome' });
    return;
  }

  const model = await prisma.kitModel.create({
    data: { name: parsed.data.name },
    include: { equipment: true },
  });
  res.status(201).json(model);
});

// EXCLUIR modelo (só se nenhum kit o usar).
router.delete('/:id', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const kitsCount = await prisma.kit.count({ where: { kitModelId: req.params.id } });
  if (kitsCount > 0) {
    res.status(409).json({ error: `${kitsCount} kit(s) usam este modelo. Transfira ou exclua esses kits antes de remover o modelo.` });
    return;
  }

  await prisma.$transaction([
    prisma.equipment.deleteMany({ where: { kitModelId: req.params.id } }),
    prisma.kitModel.delete({ where: { id: req.params.id } }),
  ]);
  res.status(204).send();
});

// SUBSTITUIR a lista-padrão: apaga a antiga e grava a nova dentro de uma "transação"
// (ou faz tudo ou não faz nada).
router.put('/:id/equipment', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = equipmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  // Replace all template equipment for this model
  await prisma.$transaction([
    prisma.equipment.deleteMany({ where: { kitModelId: req.params.id } }),
    prisma.equipment.createMany({
      data: parsed.data.map((e) => ({ name: e.name, quantity: e.quantity, notes: e.notes, kitModelId: req.params.id })),
    }),
  ]);

  const model = await prisma.kitModel.findUnique({
    where: { id: req.params.id },
    include: { equipment: true },
  });
  res.json(model);
});

// SINCRONIZAR: refaz o equipamento de TODOS os kits do modelo conforme a lista-padrão atual.
// Atenção: sobrescreve ajustes feitos individualmente em cada kit.
router.post('/:id/sync-equipment', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const model = await prisma.kitModel.findUnique({
    where: { id: req.params.id },
    include: { equipment: true },
  });
  if (!model) {
    res.status(404).json({ error: 'Modelo não encontrado' });
    return;
  }

  const template = model.equipment.map((e) => ({ name: e.name, quantity: e.quantity, notes: e.notes }));
  const kits = await prisma.kit.findMany({ where: { kitModelId: model.id }, select: { id: true } });
  const kitIds = kits.map((k) => k.id);

  if (kitIds.length > 0) {
    await prisma.$transaction([
      prisma.equipment.deleteMany({ where: { kitId: { in: kitIds } } }),
      ...(template.length > 0
        ? [prisma.equipment.createMany({ data: kitIds.flatMap((kitId) => template.map((e) => ({ ...e, kitId }))) })]
        : []),
    ]);
  }

  res.json({ updated: kitIds.length });
});

export default router;
