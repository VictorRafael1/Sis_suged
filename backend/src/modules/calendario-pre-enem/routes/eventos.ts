// ROTAS DO MÓDULO CALENDÁRIO PRÉ-ENEM (eventos)
//   GET    /api/calendario-pre-enem/eventos      -> lista
//   POST   /api/calendario-pre-enem/eventos      -> cria
//   PUT    /api/calendario-pre-enem/eventos/:id  -> edita
//   DELETE /api/calendario-pre-enem/eventos/:id  -> exclui
// Alterar exige a permissão "canManageCalendarioPreEnem" (ou MASTER).
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageCalendarioPreEnem, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Situações possíveis de um evento.
const STATUS = ['AGENDADO', 'REALIZADO', 'ADIADO', 'CANCELADO'] as const;
const text = z.string().trim().nullable().optional();

// Campos de um evento: data (e data final opcional), tipo, título, GREs participantes, local, turno, status...
const eventoSchema = z.object({
  data: z.string().min(8),
  dataFim: z.string().nullable().optional(),
  tipo: z.string().trim().min(1),
  titulo: z.string().trim().min(2),
  gres: z.array(z.string().trim().min(1)).optional(),
  municipio: text,
  local: text,
  turno: z.enum(['MANHÃ', 'TARDE']).nullable().optional(),
  status: z.enum(STATUS).optional(),
  observacao: text,
});

// Datas chegam como 'YYYY-MM-DD' (ou ISO) e são gravadas ao meio-dia UTC para não "voltar um dia" por fuso
const toDate = (v: string) => new Date(`${v.slice(0, 10)}T12:00:00.000Z`);

// Prepara os dados para gravar: converte datas e controla o carimbo "finalizadoEm"
// (marcado ao concluir/cancelar o evento e apagado se voltar para AGENDADO).
function normalize(input: z.infer<typeof eventoSchema>) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    out[key] = value === '' ? null : value;
  }
  if (typeof out.data === 'string') out.data = toDate(out.data);
  if (typeof out.dataFim === 'string') out.dataFim = toDate(out.dataFim);
  // finalizar = marcar REALIZADO/CANCELADO (guarda quando); voltar para AGENDADO desfaz
  if (input.status === 'AGENDADO') out.finalizadoEm = null;
  else if (input.status) out.finalizadoEm = new Date();
  return out;
}

// LISTAR eventos por data.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json(await prisma.calendarioPreEnemEvento.findMany({ orderBy: [{ data: 'asc' }, { createdAt: 'asc' }] }));
});

// CRIAR evento.
router.post('/', requireManageCalendarioPreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = eventoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const evento = await prisma.calendarioPreEnemEvento.create({ data: normalize(parsed.data) as never });
  res.status(201).json(evento);
});

// EDITAR evento.
router.put('/:id', requireManageCalendarioPreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = eventoSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.calendarioPreEnemEvento.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Evento não encontrado' });
    return;
  }
  const data = normalize(parsed.data as z.infer<typeof eventoSchema>);
  // não regrava o carimbo de finalização se o status continua o mesmo
  if (parsed.data.status && parsed.data.status === existing.status) delete data.finalizadoEm;
  const evento = await prisma.calendarioPreEnemEvento.update({ where: { id: existing.id }, data: data as never });
  res.json(evento);
});

// EXCLUIR evento.
router.delete('/:id', requireManageCalendarioPreEnem, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.calendarioPreEnemEvento.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Evento não encontrado' });
    return;
  }
  await prisma.calendarioPreEnemEvento.delete({ where: { id: existing.id } });
  res.status(204).send();
});

export default router;
