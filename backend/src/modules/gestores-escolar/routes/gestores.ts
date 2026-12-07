// ROTAS DO MÓDULO GESTORES ESCOLAR (gestor e contatos de cada escola/unidade)
//   GET    /api/gestores-escolar/gestores       -> lista
//   POST   /api/gestores-escolar/gestores       -> cria (INEP + nome da entidade não podem repetir)
//   PUT    /api/gestores-escolar/gestores/:id   -> edita
//   DELETE /api/gestores-escolar/gestores/:id   -> exclui
// Alterar exige a permissão "canManageGestores" (ou MASTER). O CPF do gestor não existe neste módulo:
// se alguém enviar esse campo, ele é descartado pela validação (campos fora do schema nunca são gravados).
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageGestores, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Atalhos de validação: "obrigatorio" = texto que precisa ter conteúdo; "text" = texto opcional (pode ser vazio/null).
const obrigatorio = z.string().trim().min(1);
const text = z.string().trim().nullable().optional();

// Campos de um gestor. INEP, GRE, município, entidade, gestor e situação são obrigatórios; o resto é opcional.
const gestorSchema = z.object({
  inep: obrigatorio,
  gre: obrigatorio,
  municipio: obrigatorio,
  entidade: obrigatorio,
  gestor: obrigatorio,
  contato: text,
  endereco: text,
  email: text,
  segundoContato: text,
  segundoContatoTelefone: text,
  tempoGestao: text,
  // "ATIVO" e "EM ATIVIDADE" são a mesma situação: grava sempre "EM ATIVIDADE".
  situacao: obrigatorio.transform((v) => (v.toUpperCase() === 'ATIVO' ? 'EM ATIVIDADE' : v)),
});

const gestorUpdateSchema = gestorSchema.partial();

// Limpa os dados antes de gravar: texto vazio vira "nada" (null); undefined = campo não enviado (não altera).
const normalize = <T extends Record<string, unknown>>(input: T) => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    out[key] = value === '' ? null : value;
  }
  return out;
};

// LISTAR gestores, ordenados por GRE, município e nome da entidade.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const gestores = await prisma.gestorEscolar.findMany({
    orderBy: [{ gre: 'asc' }, { municipio: 'asc' }, { entidade: 'asc' }],
  });
  res.json(gestores);
});

// CRIAR gestor (impede repetir o mesmo INEP + entidade).
router.post('/', requireManageGestores, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = gestorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { inep, entidade } = parsed.data;
  if (await prisma.gestorEscolar.findUnique({ where: { inep_entidade: { inep, entidade } } })) {
    res.status(409).json({ error: 'Já existe um gestor cadastrado para este INEP e esta entidade' });
    return;
  }
  const gestor = await prisma.gestorEscolar.create({ data: normalize(parsed.data) as never });
  res.status(201).json(gestor);
});

// EDITAR gestor (se mudar INEP ou entidade, confere se já não existe outro igual).
router.put('/:id', requireManageGestores, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = gestorUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.gestorEscolar.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Gestor não encontrado' });
    return;
  }
  const inep = parsed.data.inep ?? existing.inep;
  const entidade = parsed.data.entidade ?? existing.entidade;
  if (inep !== existing.inep || entidade !== existing.entidade) {
    if (await prisma.gestorEscolar.findUnique({ where: { inep_entidade: { inep, entidade } } })) {
      res.status(409).json({ error: 'Já existe um gestor cadastrado para este INEP e esta entidade' });
      return;
    }
  }
  const gestor = await prisma.gestorEscolar.update({ where: { id: req.params.id }, data: normalize(parsed.data) as never });
  res.json(gestor);
});

// EXCLUIR gestor.
router.delete('/:id', requireManageGestores, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.gestorEscolar.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Gestor não encontrado' });
    return;
  }
  await prisma.gestorEscolar.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
