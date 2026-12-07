// ============================================================================
// ROTAS DO MÓDULO GRÊMIO ESTUDANTIL
// Estrutura: cada Grêmio pertence a uma escola e tem vários MANDATOS (gestões);
// cada mandato tem vários MEMBROS (diretoria). O grêmio também tem ATIVIDADES.
//   /api/gremios ...                 -> grêmios (listar, ver, criar, editar, excluir)
//   /api/gremios/import              -> importa planilha de grêmios (só MASTER)
//   /api/gremios/:id/estatuto        -> envia arquivo do estatuto
//   /api/gremios/:gremioId/mandatos  -> cria mandato;  /mandatos/:id edita/exclui
//   /api/gremios/mandatos/:id/ata    -> envia arquivo da ata de posse
//   /api/gremios/mandatos/:id/membros e /membros/:id -> diretoria
//   /api/gremios/:gremioId/atividades e /atividades/:id -> atividades
// Quem pode alterar: permissão "canManageGremios" (ou MASTER).
// ============================================================================
//
import { Router, Response } from 'express';
import { z } from 'zod';
import multer from 'multer';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageGremios, masterOnly, AuthRequest } from '../../../core/middleware/auth';
import { municipioOficial, acharEscola } from '../lib/escolas';
import { uploadGremioDocument, MAX_FILE_SIZE_BYTES, documentUrl, unlinkIfLocalDocument } from '../lib/upload';

const MAX_FILE_SIZE_MB = MAX_FILE_SIZE_BYTES / (1024 * 1024);

// Recebe UM arquivo (campo "file") e traduz erros técnicos em mensagens claras.
function handleDocumentUpload(req: AuthRequest, res: Response, onSuccess: () => Promise<void>) {
  uploadGremioDocument.single('file')(req, res, (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: `Arquivo excede o tamanho máximo de ${MAX_FILE_SIZE_MB}MB` });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_FILE_TYPE') {
        res.status(400).json({ error: 'Tipo de arquivo não permitido. Envie PDF, DOC, DOCX, JPG ou PNG' });
        return;
      }
      console.error(err);
      res.status(400).json({ error: 'Erro ao enviar arquivo' });
      return;
    }
    onSuccess().catch((e) => {
      console.error(e);
      res.status(500).json({ error: 'Erro interno do servidor' });
    });
  });
}

const router = Router();
// Exige estar logado. Consultar é liberado a todos logados; alterar exige permissão.
router.use(authMiddleware);

// (as opções abaixo definem os valores aceitos para status e localização)
// ---------- Gremio ----------

// Dados de um grêmio: escola, estatuto, oferta, localização (URBANA/RURAL) e status
// (ATIVO, EM_ATUALIZACAO, INATIVO).
const gremioSchema = z.object({
  schoolId: z.string().uuid(),
  estatutoUrl: z.string().optional(),
  oferta: z.string().trim().nullable().optional(),
  localizacao: z.enum(['URBANA', 'RURAL']).nullable().optional(),
  tecnico: z.string().trim().nullable().optional(),
  status: z.enum(['ATIVO', 'EM_ATUALIZACAO', 'INATIVO']).optional(),
  observacao: z.string().optional(),
});

// Para editar, todos os campos são opcionais e a escola não pode ser trocada.
const gremioUpdateSchema = gremioSchema.omit({ schoolId: true }).partial();

// Pedido ao banco: "traga também o mandato mais recente (com a diretoria)".
// O mais recente é o de posse mais nova.
const latestMandatoInclude = {
  mandatos: {
    orderBy: [
      { dataPosse: { sort: 'desc' as const, nulls: 'last' as const } },
      { dataVigencia: { sort: 'desc' as const, nulls: 'last' as const } },
      { createdAt: 'desc' as const },
    ],
    take: 1,
    include: { membros: true },
  },
};

// LISTAR grêmios (filtros opcionais: GRE, município, status).
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { gre, municipio, status } = req.query;

  const gremios = await prisma.gremio.findMany({
    where: {
      ...(status ? { status: status as 'ATIVO' | 'EM_ATUALIZACAO' | 'INATIVO' } : {}),
      school: {
        ...(gre ? { gre: { contains: gre as string, mode: 'insensitive' } } : {}),
        ...(municipio ? { municipio: { contains: municipio as string, mode: 'insensitive' } } : {}),
      },
    },
    include: { school: true, ...latestMandatoInclude },
    orderBy: { createdAt: 'desc' },
  });
  res.json(gremios);
});

// Uma linha da planilha de importação: escola (pelo INEP), grêmio, mandato atual e presidente.
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();
const importRowSchema = z.object({
  inep: z.string().regex(/^\d{8}$/),
  escola: z.string().trim().min(1),
  gre: z.string().trim().default(''),
  municipio: z.string().trim().default(''),
  localizacao: z.enum(['URBANA', 'RURAL']).nullable().optional(),
  oferta: z.string().trim().nullable().optional(),
  tecnico: z.string().trim().nullable().optional(),
  estatutoUrl: z.string().trim().nullable().optional(),
  ataUrl: z.string().trim().nullable().optional(),
  dataPosse: dataIso,
  dataVigencia: dataIso,
  vigenciaTexto: z.string().trim().nullable().optional(),
  presidente: z.string().trim().nullable().optional(),
  contato: z.string().trim().nullable().optional(),
  status: z.enum(['ATIVO', 'EM_ATUALIZACAO', 'INATIVO']).default('EM_ATUALIZACAO'),
  observacao: z.string().trim().nullable().optional(),
});
const importSchema = z.object({ rows: z.array(importRowSchema).min(1).max(5000) });

const toDate = (v?: string | null) => (v ? new Date(`${v}T12:00:00.000Z`) : null);

// IMPORTAR planilha de grêmios (só MASTER). Só CRIA: escola que não existe é cadastrada (sem coordenadas).
// Escola que já tem grêmio é ignorada, sem alterar nada — exceto o técnico responsável, que só é
// preenchido se estiver em branco.
router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Planilha inválida: confira as colunas e os valores das linhas' });
    return;
  }

  const result = { gremiosCriados: 0, escolasCriadas: 0, tecnicosCompletados: 0, ignorados: [] as string[], erros: [] as string[] };
  for (const r of parsed.data.rows) {
    try {
      const candidatas = await prisma.school.findMany({ where: { inep: r.inep } });
      let school = acharEscola(candidatas, r.inep, r.escola);
      if (!school) {
        // lat/lng 0,0 = "localização a preencher" (mesmo critério da importação de escolas)
        school = await prisma.school.create({
          data: { inep: r.inep, name: r.escola, gre: r.gre, municipio: municipioOficial(r.municipio), lat: 0, lng: 0, principalName: '', principalPhone: '' },
        });
        result.escolasCriadas++;
      }
      const existente = await prisma.gremio.findUnique({ where: { schoolId: school.id } });
      if (existente) {
        if (r.tecnico && !existente.tecnico) {
          await prisma.gremio.update({ where: { id: existente.id }, data: { tecnico: r.tecnico } });
          result.tecnicosCompletados++;
        } else {
          result.ignorados.push(`${r.escola} (INEP ${r.inep}): já possui grêmio`);
        }
        continue;
      }
      const temMandato = r.ataUrl || r.dataPosse || r.dataVigencia || r.vigenciaTexto || r.presidente;
      await prisma.gremio.create({
        data: {
          schoolId: school.id,
          estatutoUrl: r.estatutoUrl || null,
          oferta: r.oferta || null,
          localizacao: r.localizacao ?? null,
          tecnico: r.tecnico || null,
          status: r.status,
          observacao: r.observacao || null,
          mandatos: temMandato
            ? {
                create: {
                  dataPosse: toDate(r.dataPosse),
                  dataVigencia: toDate(r.dataVigencia),
                  vigenciaTexto: r.vigenciaTexto || null,
                  ataPosseUrl: r.ataUrl || null,
                  membros: r.presidente
                    ? { create: { nome: r.presidente, cargo: 'PRESIDENTE', contato: r.contato || null } }
                    : undefined,
                },
              }
            : undefined,
        },
      });
      result.gremiosCriados++;
    } catch (e) {
      console.error(e);
      result.erros.push(`${r.escola} (INEP ${r.inep}): erro ao gravar`);
    }
  }
  res.json(result);
});

// DETALHE de um grêmio: escola, TODOS os mandatos com membros, e atividades.
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const gremio = await prisma.gremio.findUnique({
    where: { id: req.params.id },
    include: {
      school: true,
      mandatos: {
        orderBy: [
          { dataPosse: { sort: 'desc', nulls: 'last' } },
          { dataVigencia: { sort: 'desc', nulls: 'last' } },
          { createdAt: 'desc' },
        ],
        include: { membros: true },
      },
      atividades: { orderBy: { data: 'desc' } },
    },
  });
  if (!gremio) {
    res.status(404).json({ error: 'Grêmio não encontrado' });
    return;
  }
  res.json(gremio);
});

// CRIAR grêmio (uma escola só pode ter um grêmio).
router.post('/', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = gremioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.gremio.findUnique({ where: { schoolId: parsed.data.schoolId } });
  if (existing) {
    res.status(409).json({ error: 'Esta escola já possui um grêmio cadastrado' });
    return;
  }

  const { schoolId, estatutoUrl, oferta, localizacao, tecnico, status, observacao } = parsed.data;
  const gremio = await prisma.gremio.create({
    data: { schoolId, estatutoUrl, oferta, localizacao, tecnico: tecnico || null, status, observacao },
    include: { school: true },
  });
  res.status(201).json(gremio);
});

// EDITAR grêmio. Se o arquivo do estatuto mudou, apaga o antigo do disco.
router.put('/:id', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = gremioUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.gremio.findUnique({ where: { id: req.params.id } });
  if (parsed.data.estatutoUrl !== undefined && existing?.estatutoUrl !== parsed.data.estatutoUrl) {
    unlinkIfLocalDocument(existing?.estatutoUrl);
  }

  const gremio = await prisma.gremio.update({
    where: { id: req.params.id },
    data: parsed.data,
    include: { school: true },
  });
  res.json(gremio);
});

// ENVIAR ARQUIVO do estatuto (PDF/DOC/DOCX/JPG/PNG).
router.post('/:id/estatuto', requireManageGremios, (req: AuthRequest, res: Response): void => {
  handleDocumentUpload(req, res, async () => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Nenhum arquivo enviado' });
      return;
    }
    const gremio = await prisma.gremio.findUnique({ where: { id: req.params.id } });
    if (!gremio) {
      res.status(404).json({ error: 'Grêmio não encontrado' });
      return;
    }
    unlinkIfLocalDocument(gremio.estatutoUrl);
    const updated = await prisma.gremio.update({
      where: { id: gremio.id },
      data: { estatutoUrl: documentUrl(req, file.filename) },
      include: { school: true },
    });
    res.json(updated);
  });
});

// EXCLUIR grêmio (mandatos, membros e atividades vão junto) e apagar arquivos do disco.
router.delete('/:id', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const gremio = await prisma.gremio.findUnique({
    where: { id: req.params.id },
    include: { mandatos: { select: { ataPosseUrl: true } } },
  });
  await prisma.gremio.delete({ where: { id: req.params.id } });
  unlinkIfLocalDocument(gremio?.estatutoUrl);
  gremio?.mandatos.forEach((m) => unlinkIfLocalDocument(m.ataPosseUrl));
  res.status(204).send();
});

// Um mandato é uma gestão: data de posse, data de fim da vigência e ata de posse.
// ---------- Mandatos ----------

// Cargos possíveis da diretoria. Para incluir um cargo novo, adicione aqui e no
// schema.prisma (enum Cargo) e no site.
const membroInputSchema = z.object({
  nome: z.string().min(2),
  cargo: z.enum(['PRESIDENTE', 'VICE_PRESIDENTE', 'SECRETARIO', 'TESOUREIRO', 'OUTRO']),
  contato: z.string().optional(),
});

const mandatoSchema = z.object({
  dataPosse: z.string().datetime(),
  dataVigencia: z.string().datetime(),
  ataPosseUrl: z.string().optional(),
  membros: z.array(membroInputSchema).optional(),
});

const mandatoUpdateSchema = mandatoSchema.omit({ membros: true }).partial();

// CRIAR mandato (podendo já enviar os membros).
router.post('/:gremioId/mandatos', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = mandatoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const gremio = await prisma.gremio.findUnique({ where: { id: req.params.gremioId } });
  if (!gremio) {
    res.status(404).json({ error: 'Grêmio não encontrado' });
    return;
  }

  const { dataPosse, dataVigencia, ataPosseUrl, membros } = parsed.data;
  const mandato = await prisma.mandato.create({
    data: {
      gremioId: gremio.id,
      dataPosse: new Date(dataPosse),
      dataVigencia: new Date(dataVigencia),
      ataPosseUrl,
      membros: membros
        ? { create: membros.map((m) => ({ nome: m.nome, cargo: m.cargo, contato: m.contato })) }
        : undefined,
    },
    include: { membros: true },
  });
  res.status(201).json(mandato);
});

// EDITAR mandato (datas e endereço da ata).
router.put('/mandatos/:mandatoId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = mandatoUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { dataPosse, dataVigencia, ataPosseUrl } = parsed.data;

  if (ataPosseUrl !== undefined) {
    const existing = await prisma.mandato.findUnique({ where: { id: req.params.mandatoId } });
    if (existing?.ataPosseUrl !== ataPosseUrl) unlinkIfLocalDocument(existing?.ataPosseUrl);
  }

  const mandato = await prisma.mandato.update({
    where: { id: req.params.mandatoId },
    data: {
      ...(dataPosse ? { dataPosse: new Date(dataPosse) } : {}),
      ...(dataVigencia ? { dataVigencia: new Date(dataVigencia) } : {}),
      ...(ataPosseUrl !== undefined ? { ataPosseUrl } : {}),
    },
    include: { membros: true },
  });
  res.json(mandato);
});

// ENVIAR ARQUIVO da ata de posse.
router.post('/mandatos/:mandatoId/ata', requireManageGremios, (req: AuthRequest, res: Response): void => {
  handleDocumentUpload(req, res, async () => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Nenhum arquivo enviado' });
      return;
    }
    const mandato = await prisma.mandato.findUnique({ where: { id: req.params.mandatoId } });
    if (!mandato) {
      res.status(404).json({ error: 'Mandato não encontrado' });
      return;
    }
    unlinkIfLocalDocument(mandato.ataPosseUrl);
    const updated = await prisma.mandato.update({
      where: { id: mandato.id },
      data: { ataPosseUrl: documentUrl(req, file.filename) },
      include: { membros: true },
    });
    res.json(updated);
  });
});

// EXCLUIR mandato (e seus membros).
router.delete('/mandatos/:mandatoId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const mandato = await prisma.mandato.findUnique({ where: { id: req.params.mandatoId }, select: { ataPosseUrl: true } });
  await prisma.mandato.delete({ where: { id: req.params.mandatoId } });
  unlinkIfLocalDocument(mandato?.ataPosseUrl);
  res.status(204).send();
});

// ---------- Membros ----------

// ADICIONAR membro a um mandato.
router.post('/mandatos/:mandatoId/membros', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = membroInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const mandato = await prisma.mandato.findUnique({ where: { id: req.params.mandatoId } });
  if (!mandato) {
    res.status(404).json({ error: 'Mandato não encontrado' });
    return;
  }

  const { nome, cargo, contato } = parsed.data;
  const membro = await prisma.membro.create({ data: { nome, cargo, contato, mandatoId: mandato.id } });
  res.status(201).json(membro);
});

// EDITAR membro.
router.put('/membros/:membroId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = membroInputSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const membro = await prisma.membro.update({ where: { id: req.params.membroId }, data: parsed.data });
  res.json(membro);
});

// REMOVER membro.
router.delete('/membros/:membroId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.membro.delete({ where: { id: req.params.membroId } });
  res.status(204).send();
});

// ---------- Atividades ----------

// Uma atividade tem título, descrição opcional e data.
const atividadeSchema = z.object({
  titulo: z.string().min(2),
  descricao: z.string().optional(),
  data: z.string().datetime(),
});

const atividadeUpdateSchema = atividadeSchema.partial();

// CRIAR atividade.
router.post('/:gremioId/atividades', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = atividadeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const gremio = await prisma.gremio.findUnique({ where: { id: req.params.gremioId } });
  if (!gremio) {
    res.status(404).json({ error: 'Grêmio não encontrado' });
    return;
  }

  const { titulo, descricao, data } = parsed.data;
  const atividade = await prisma.atividade.create({
    data: { gremioId: gremio.id, titulo, descricao, data: new Date(data) },
  });
  res.status(201).json(atividade);
});

// EDITAR atividade (só altera os campos enviados).
router.put('/atividades/:atividadeId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = atividadeUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { titulo, descricao, data } = parsed.data;
  const atividade = await prisma.atividade.update({
    where: { id: req.params.atividadeId },
    data: {
      ...(titulo !== undefined ? { titulo } : {}),
      ...(descricao !== undefined ? { descricao } : {}),
      ...(data !== undefined ? { data: new Date(data) } : {}),
    },
  });
  res.json(atividade);
});

// EXCLUIR atividade.
router.delete('/atividades/:atividadeId', requireManageGremios, async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.atividade.delete({ where: { id: req.params.atividadeId } });
  res.status(204).send();
});

export default router;
