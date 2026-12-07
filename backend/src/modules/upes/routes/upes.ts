// ROTAS DO MÓDULO UPES — POLOS E OFERTAS (cursos × polos)
//   /api/upes/polos      -> listar, criar, editar, excluir polos
//   /api/upes/ofertas    -> listar, criar, editar, excluir ofertas (curso em um polo)
//   /api/upes/import     -> importar planilha (polos + ofertas)
// Alterar exige a permissão "canManageUpes" (ou MASTER).
// (As rotas de UAPI ficam em uapi.ts.)
//
import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageUpes, masterOnly, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// "trimmed" = texto obrigatório (sem espaços sobrando nas pontas).
const trimmed = z.string().trim().min(1);

// Campos de um polo: nome, mantenedor, ordem de exibição e coordenadas (lat/lng) para o mapa.
const poloSchema = z.object({
  nome: trimmed,
  mantenedor: z.string().trim().default(''),
  ordem: z.number().int().nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
});

// Campos de uma oferta: polo, curso, grau, instituição (IES), programa, nº de alunos, ano de entrada e previsão de saída.
const ofertaSchema = z.object({
  poloId: z.string().min(1),
  curso: trimmed,
  grau: trimmed,
  ies: trimmed,
  programa: trimmed,
  alunos: z.number().int().min(0),
  anoEntrada: trimmed,
  previsaoSaida: trimmed,
});

const ofertaUpdateSchema = ofertaSchema.partial();

// Formato da planilha de importação: cada linha traz dados do polo E da oferta (até 5000 linhas).
const importSchema = z.object({
  rows: z.array(
    z.object({
      polo: trimmed,
      mantenedor: z.string().trim().default(''),
      ordem: z.number().int().nullable().optional(),
      lat: z.number().min(-90).max(90).nullable().optional(),
      lng: z.number().min(-180).max(180).nullable().optional(),
      curso: trimmed,
      grau: trimmed,
      ies: trimmed,
      programa: trimmed,
      alunos: z.number().int().min(0),
      anoEntrada: trimmed,
      previsaoSaida: trimmed,
    })
  ).min(1).max(5000),
});

// ── Polos ────────────────────────────────────────────────────────────────

// LISTAR polos (com a quantidade de ofertas de cada um).
router.get('/polos', async (_req: AuthRequest, res: Response): Promise<void> => {
  const polos = await prisma.upesPolo.findMany({
    orderBy: [{ ordem: { sort: 'asc', nulls: 'last' } }, { nome: 'asc' }],
    include: { _count: { select: { ofertas: true } } },
  });
  res.json(polos);
});

// CRIAR polo (o nome não pode repetir).
router.post('/polos', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = poloSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.upesPolo.findUnique({ where: { nome: parsed.data.nome } });
  if (existing) {
    res.status(409).json({ error: 'Já existe um polo com esse nome' });
    return;
  }
  const polo = await prisma.upesPolo.create({ data: parsed.data as Prisma.UpesPoloUncheckedCreateInput });
  res.status(201).json(polo);
});

// EDITAR polo.
router.put('/polos/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = poloSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.upesPolo.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Polo não encontrado' });
    return;
  }
  if (parsed.data.nome && parsed.data.nome !== existing.nome) {
    const clash = await prisma.upesPolo.findUnique({ where: { nome: parsed.data.nome } });
    if (clash) {
      res.status(409).json({ error: 'Já existe um polo com esse nome' });
      return;
    }
  }
  res.json(await prisma.upesPolo.update({ where: { id: req.params.id }, data: parsed.data }));
});

// EXCLUIR polo (as ofertas dele são apagadas junto).
router.delete('/polos/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.upesPolo.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Polo não encontrado' });
    return;
  }
  // Ofertas do polo são removidas em cascata
  await prisma.upesPolo.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Ofertas (curso × polo) ───────────────────────────────────────────────

// LISTAR ofertas com os dados do polo.
router.get('/ofertas', async (_req: AuthRequest, res: Response): Promise<void> => {
  const ofertas = await prisma.upesOferta.findMany({
    orderBy: [{ polo: { nome: 'asc' } }, { curso: 'asc' }],
    include: { polo: { select: { id: true, nome: true, mantenedor: true, lat: true, lng: true } } },
  });
  res.json(ofertas);
});

// CRIAR oferta (não permite repetir polo + curso + IES + programa + ano de entrada).
router.post('/ofertas', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = ofertaSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const polo = await prisma.upesPolo.findUnique({ where: { id: parsed.data.poloId } });
  if (!polo) {
    res.status(404).json({ error: 'Polo não encontrado' });
    return;
  }
  const { poloId, curso, ies, programa, anoEntrada } = parsed.data;
  const duplicate = await prisma.upesOferta.findUnique({
    where: { poloId_curso_ies_programa_anoEntrada: { poloId, curso, ies, programa, anoEntrada } },
  });
  if (duplicate) {
    res.status(409).json({ error: 'Essa oferta já está cadastrada neste polo' });
    return;
  }
  const oferta = await prisma.upesOferta.create({
    data: parsed.data as Prisma.UpesOfertaUncheckedCreateInput,
    include: { polo: { select: { id: true, nome: true, mantenedor: true, lat: true, lng: true } } },
  });
  res.status(201).json(oferta);
});

// EDITAR oferta (confere se a nova combinação não repete outra já existente).
router.put('/ofertas/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = ofertaUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.upesOferta.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Oferta não encontrada' });
    return;
  }
  const merged = { ...existing, ...parsed.data };
  const clash = await prisma.upesOferta.findUnique({
    where: {
      poloId_curso_ies_programa_anoEntrada: {
        poloId: merged.poloId, curso: merged.curso, ies: merged.ies,
        programa: merged.programa, anoEntrada: merged.anoEntrada,
      },
    },
  });
  if (clash && clash.id !== existing.id) {
    res.status(409).json({ error: 'Essa oferta já está cadastrada neste polo' });
    return;
  }
  const oferta = await prisma.upesOferta.update({
    where: { id: req.params.id },
    data: parsed.data,
    include: { polo: { select: { id: true, nome: true, mantenedor: true, lat: true, lng: true } } },
  });
  res.json(oferta);
});

// EXCLUIR oferta.
router.delete('/ofertas/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.upesOferta.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Oferta não encontrada' });
    return;
  }
  await prisma.upesOferta.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Importação da planilha ───────────────────────────────────────────────
// Idempotente: polos são criados/atualizados pelo nome e ofertas já existentes
// (mesmo polo + curso + IES + programa + ano de entrada) são ignoradas.

// IMPORTAR planilha. Tudo numa "transação": se algo falhar, nada é gravado.
router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Planilha com dados inválidos', details: parsed.error.flatten() });
    return;
  }

  // Passo 1: cria os polos que não existem (e completa coordenadas dos que já existem sem localização).
  // Passo 2: cria as ofertas, ignorando as repetidas.
  const result = await prisma.$transaction(async (tx) => {
    const poloIds = new Map<string, string>();
    let polosCreated = 0;
    for (const row of parsed.data.rows) {
      if (poloIds.has(row.polo)) continue;
      const found = await tx.upesPolo.findUnique({ where: { nome: row.polo } });
      if (found) {
        poloIds.set(row.polo, found.id);
        // Completa a localização de polos já cadastrados sem coordenada (nunca sobrescreve uma existente)
        if (found.lat === null && found.lng === null && row.lat != null && row.lng != null) {
          await tx.upesPolo.update({ where: { id: found.id }, data: { lat: row.lat, lng: row.lng } });
        }
      } else {
        const created = await tx.upesPolo.create({
          data: { nome: row.polo, mantenedor: row.mantenedor, ordem: row.ordem ?? null, lat: row.lat ?? null, lng: row.lng ?? null },
        });
        poloIds.set(row.polo, created.id);
        polosCreated++;
      }
    }

    const data = parsed.data.rows.map(({ polo, mantenedor: _m, ordem: _o, lat: _la, lng: _ln, ...oferta }) => ({
      ...oferta,
      poloId: poloIds.get(polo)!,
    })) as Prisma.UpesOfertaCreateManyInput[];
    const created = await tx.upesOferta.createMany({ data, skipDuplicates: true });
    return { polosCreated, ofertasCreated: created.count, ofertasSkipped: data.length - created.count };
  });

  res.json(result);
});

export default router;
