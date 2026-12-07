// ROTAS DO MÓDULO CACE (Conselhos)
//   GET    /api/cace/conselhos       -> lista
//   POST   /api/cace/conselhos       -> cria (INEP não pode repetir)
//   PUT    /api/cace/conselhos/:id   -> edita
//   DELETE /api/cace/conselhos/:id   -> exclui
//   POST   /api/cace/conselhos/import -> importa planilha (só MASTER)
// Alterar exige a permissão "canManageCace" (ou MASTER).
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageCace, masterOnly, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Atalhos de validação: "text" = texto opcional (pode ser vazio/null); "int" = número inteiro >= 0 opcional.
const text = z.string().trim().nullable().optional();
const int = z.number().int().min(0).nullable().optional();

// Campos de um conselho (INEP e nome da entidade são obrigatórios; o resto é opcional).
const conselhoSchema = z.object({
  inep: z.string().trim().min(1),
  entidade: z.string().trim().min(1),
  territorio: text,
  gre: text,
  municipio: text,
  assinatura: text,
  tesoureiro: text,
  ata: text,
  calendario: text,
  estudantes: int,
  conselheiros: int,
  adequacao: text,
  vigenciaFim: z.string().nullable().optional(),
  observacao: text,
});

const conselhoUpdateSchema = conselhoSchema.partial();

// Limpa os dados antes de gravar: texto vazio vira "nada" (null) e a data de vigência vira data de verdade.
// '' → null; undefined = campo não enviado (não altera)
const normalize = <T extends Record<string, unknown>>(input: T) => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    out[key] = value === '' ? null : value;
  }
  if (typeof out.vigenciaFim === 'string') out.vigenciaFim = new Date(out.vigenciaFim);
  return out;
};

// LISTAR conselhos, ordenados por território, GRE, município e nome.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const conselhos = await prisma.caceConselho.findMany({
    orderBy: [{ territorio: 'asc' }, { gre: 'asc' }, { municipio: 'asc' }, { entidade: 'asc' }],
  });
  res.json(conselhos);
});

// IMPORTAR planilha (só MASTER). Cada linha é um conselho identificado pelo INEP: se não existe, é criado; se já existe,
// só é atualizado quando "atualizar" for verdadeiro (a planilha passa a valer sobre os dados da tela).
const importSchema = z.object({
  atualizar: z.boolean().default(false),
  rows: z.array(conselhoSchema.extend({ inep: z.string().regex(/^\d{8}$/) })).min(1).max(5000),
});

router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Planilha inválida: confira as colunas e os valores das linhas' });
    return;
  }
  const { atualizar, rows } = parsed.data;

  const existentes = new Map((await prisma.caceConselho.findMany({ where: { inep: { in: rows.map((r) => r.inep) } } })).map((c) => [c.inep, c]));
  const result = { criados: 0, atualizados: 0, ignorados: 0, erros: [] as string[] };
  for (const row of rows) {
    try {
      const atual = existentes.get(row.inep);
      if (!atual) {
        await prisma.caceConselho.create({ data: normalize(row) as never });
        result.criados++;
      } else if (atualizar) {
        await prisma.caceConselho.update({ where: { id: atual.id }, data: normalize(row) as never });
        result.atualizados++;
      } else {
        result.ignorados++;
      }
    } catch (e) {
      console.error(e);
      result.erros.push(`${row.entidade} (INEP ${row.inep}): erro ao gravar`);
    }
  }
  res.json(result);
});

// CRIAR conselho.
router.post('/', requireManageCace, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = conselhoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const exists = await prisma.caceConselho.findUnique({ where: { inep: parsed.data.inep } });
  if (exists) {
    res.status(409).json({ error: 'Já existe um conselho com este INEP' });
    return;
  }
  const conselho = await prisma.caceConselho.create({
    data: normalize(parsed.data) as never,
  });
  res.status(201).json(conselho);
});

// EDITAR conselho (se mudar o INEP, confere se já não existe outro igual).
router.put('/:id', requireManageCace, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = conselhoUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.caceConselho.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Conselho não encontrado' });
    return;
  }
  if (parsed.data.inep && parsed.data.inep !== existing.inep) {
    const dup = await prisma.caceConselho.findUnique({ where: { inep: parsed.data.inep } });
    if (dup) {
      res.status(409).json({ error: 'Já existe um conselho com este INEP' });
      return;
    }
  }
  const conselho = await prisma.caceConselho.update({
    where: { id: req.params.id },
    data: normalize(parsed.data) as never,
  });
  res.json(conselho);
});

// EXCLUIR conselho.
router.delete('/:id', requireManageCace, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.caceConselho.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Conselho não encontrado' });
    return;
  }
  await prisma.caceConselho.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
