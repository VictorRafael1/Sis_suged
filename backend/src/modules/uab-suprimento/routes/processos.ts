// ROTAS DO MÓDULO UAB / SUPRIMENTO (processos de repasse por polo)
//   GET    /api/uab-suprimento/processos                    -> lista
//   POST   /api/uab-suprimento/processos                    -> cria
//   PUT    /api/uab-suprimento/processos/:id                -> edita
//   DELETE /api/uab-suprimento/processos/:id                -> exclui
//   POST   /api/uab-suprimento/processos/:id/documentos     -> anexa documento
//   DELETE /api/uab-suprimento/processos/:id/documentos/:docId -> remove documento
//   POST   /api/uab-suprimento/processos/import             -> importa planilha (só MASTER)
// Alterar exige "canManageUabSuprimento" (ou MASTER). Veja a regra especial de polos/territórios abaixo.
//
import { Router, Response } from 'express';
import { z } from 'zod';
import multer from 'multer';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageUabSuprimento, masterOnly, AuthRequest } from '../../../core/middleware/auth';
import { uploadUabDocument, MAX_FILE_SIZE_BYTES, documentUrl, unlinkIfLocalDocument } from '../lib/upload';

const MAX_FILE_SIZE_MB = MAX_FILE_SIZE_BYTES / (1024 * 1024);

const router = Router();
router.use(authMiddleware);

// Atalhos: "text" = texto opcional; "money" = valor em dinheiro (número >= 0) opcional.
const text = z.string().trim().nullable().optional();
const money = z.number().min(0).optional();

// Campos de um processo: repasse (trimestre), polo, GRE, território, coordenador, nº do processo SEI,
// link do SEI (só http/https), datas, valores de consumo e serviço, e observação.
const processoSchema = z.object({
  repasse: z.number().int().min(1),
  polo: z.string().trim().min(1),
  gre: z.number().int().min(0).nullable().optional(),
  territorio: text,
  coordenador: text,
  processo: text,
  linkSei: z.union([z.literal(''), z.string().trim().url().refine((u) => /^https?:\/\//i.test(u), 'Use um link http(s)')]).nullable().optional(),
  dataAbertura: z.string().nullable().optional(),
  dataPagamento: z.string().nullable().optional(),
  consumo: money,
  servico: money,
  dataLimite: z.string().nullable().optional(),
  prestacaoContas: z.string().nullable().optional(),
  observacao: text,
});

// Quais campos são datas (precisam ser convertidos antes de gravar).
const DATE_FIELDS = ['dataAbertura', 'dataPagamento', 'dataLimite', 'prestacaoContas'] as const;

// '' → null; undefined = campo não enviado (não altera); datas viram Date
// Limpa os dados: texto vazio vira "nada" (null) e textos de data viram datas reais.
function normalize(input: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    out[key] = value === '' ? null : value;
  }
  for (const f of DATE_FIELDS) if (typeof out[f] === 'string') out[f] = new Date(out[f] as string);
  return out;
}

// ── Hierarquia de edição ─────────────────────────────────────────────────
// MASTER: edita tudo, com texto livre (pode cadastrar polos e territórios novos).
// Demais com "Gerenciar Suprimento UAB": só escolhem polos/territórios que já existem nos processos.
// Sem a permissão: apenas visualizam (barrado por requireManageUabSuprimento).
const isMaster = (req: AuthRequest) => req.userRole === 'MASTER';

// Verifica se o polo/território informado já existe em algum processo.
async function firstInvalidOption(polo?: string, territorio?: string | null): Promise<string | null> {
  if (polo && !(await prisma.uabSuprimento.findFirst({ where: { polo } }))) {
    return `Polo: "${polo}" não é uma opção existente. Somente o Master pode cadastrar polos novos.`;
  }
  if (territorio && !(await prisma.uabSuprimento.findFirst({ where: { territorio } }))) {
    return `Território: "${territorio}" não é uma opção existente. Somente o Master pode cadastrar territórios novos.`;
  }
  return null;
}

// Pedido ao banco: "traga também os documentos de cada processo".
const include = { documentos: { orderBy: { createdAt: 'asc' as const } } };

// LISTAR processos por repasse e polo.
router.get('/', async (_req: AuthRequest, res: Response): Promise<void> => {
  const processos = await prisma.uabSuprimento.findMany({
    include,
    orderBy: [{ repasse: 'asc' }, { polo: 'asc' }],
  });
  res.json(processos);
});

// IMPORTAR planilha (só MASTER). Cada linha é um processo identificado por trimestre + polo (sem diferenciar maiúsculas/acentos):
// se não existe, é criado; se já existe, só é atualizado quando "atualizar" for verdadeiro. Ao atualizar, célula em branco na
// planilha NÃO apaga o que está no site (link do SEI, observação e documentos também ficam como estão).
const importRow = processoSchema.pick({
  repasse: true, polo: true, gre: true, territorio: true, coordenador: true, processo: true,
  dataAbertura: true, dataPagamento: true, dataLimite: true, prestacaoContas: true,
}).extend({ consumo: money, servico: money });
const importSchema = z.object({
  atualizar: z.boolean().default(false),
  rows: z.array(importRow).min(1).max(1000),
});
const chavePolo = (repasse: number, polo: string) =>
  `${repasse}|${polo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim()}`;

router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Planilha inválida: confira as colunas e os valores das linhas' });
    return;
  }
  const { atualizar, rows } = parsed.data;

  const existentes = new Map(
    (await prisma.uabSuprimento.findMany({ where: { repasse: { in: [...new Set(rows.map((r) => r.repasse))] } } })).map((p) => [chavePolo(p.repasse, p.polo), p]),
  );
  const result = { criados: 0, atualizados: 0, ignorados: 0, erros: [] as string[] };
  const vistos = new Set<string>();
  for (const row of rows) {
    const chave = chavePolo(row.repasse, row.polo);
    try {
      if (vistos.has(chave)) { result.erros.push(`${row.polo} (${row.repasse}º trimestre): repetido na planilha`); continue; }
      vistos.add(chave);
      const atual = existentes.get(chave);
      const total = (row.consumo ?? 0) + (row.servico ?? 0);
      if (!atual) {
        const data = normalize({ ...row, consumo: row.consumo ?? 0, servico: row.servico ?? 0 });
        await prisma.uabSuprimento.create({ data: { ...data, total } as never });
        result.criados++;
      } else if (atualizar) {
        // Só envia o que a planilha preencheu; o nome do polo e os campos que ela não tem ficam como estão.
        const { polo: _polo, ...campos } = row;
        const data = normalize(Object.fromEntries(Object.entries(campos).filter(([, v]) => v !== null && v !== '')));
        await prisma.uabSuprimento.update({ where: { id: atual.id }, data: { ...data, consumo: row.consumo ?? 0, servico: row.servico ?? 0, total } as never });
        result.atualizados++;
      } else {
        result.ignorados++;
      }
    } catch (e) {
      console.error(e);
      result.erros.push(`${row.polo} (${row.repasse}º trimestre): erro ao gravar`);
    }
  }
  res.json(result);
});

// CRIAR processo. Impede repetir o mesmo polo no mesmo repasse e calcula o total (consumo + serviço).
router.post('/', requireManageUabSuprimento, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = processoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { repasse, polo } = parsed.data;
  if (!isMaster(req)) {
    const invalid = await firstInvalidOption(polo, parsed.data.territorio);
    if (invalid) { res.status(403).json({ error: invalid }); return; }
  }
  if (await prisma.uabSuprimento.findUnique({ where: { repasse_polo: { repasse, polo } } })) {
    res.status(409).json({ error: 'Já existe um processo deste polo neste trimestre' });
    return;
  }
  const data = normalize(parsed.data);
  data.total = (parsed.data.consumo ?? 0) + (parsed.data.servico ?? 0);
  const processo = await prisma.uabSuprimento.create({ data: data as never, include });
  res.status(201).json(processo);
});

// EDITAR processo (recalcula o total).
router.put('/:id', requireManageUabSuprimento, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = processoSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.uabSuprimento.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: 'Processo não encontrado' });
    return;
  }
  if (!isMaster(req)) {
    const invalid = await firstInvalidOption(
      parsed.data.polo !== existing.polo ? parsed.data.polo : undefined,
      parsed.data.territorio !== existing.territorio ? parsed.data.territorio : undefined,
    );
    if (invalid) { res.status(403).json({ error: invalid }); return; }
  }
  const repasse = parsed.data.repasse ?? existing.repasse;
  const polo = parsed.data.polo ?? existing.polo;
  if (repasse !== existing.repasse || polo !== existing.polo) {
    if (await prisma.uabSuprimento.findUnique({ where: { repasse_polo: { repasse, polo } } })) {
      res.status(409).json({ error: 'Já existe um processo deste polo neste trimestre' });
      return;
    }
  }
  const data = normalize(parsed.data);
  data.total = (parsed.data.consumo ?? existing.consumo) + (parsed.data.servico ?? existing.servico);
  const processo = await prisma.uabSuprimento.update({ where: { id: existing.id }, data: data as never, include });
  res.json(processo);
});

// EXCLUIR processo e apagar do disco os documentos dele.
router.delete('/:id', requireManageUabSuprimento, async (req: AuthRequest, res: Response): Promise<void> => {
  const existing = await prisma.uabSuprimento.findUnique({ where: { id: req.params.id }, include });
  if (!existing) {
    res.status(404).json({ error: 'Processo não encontrado' });
    return;
  }
  await prisma.uabSuprimento.delete({ where: { id: existing.id } });
  existing.documentos.forEach((d) => unlinkIfLocalDocument(d.url));
  res.status(204).send();
});

// ---------- Documentos ----------

// ANEXAR DOCUMENTO ao processo (nome opcional; se vazio usa o nome do arquivo).
router.post('/:id/documentos', requireManageUabSuprimento, (req: AuthRequest, res: Response): void => {
  uploadUabDocument.single('file')(req, res, (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: `Arquivo excede o tamanho máximo de ${MAX_FILE_SIZE_MB}MB` });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_FILE_TYPE') {
        res.status(400).json({ error: 'Tipo de arquivo não permitido. Envie PDF, DOC, DOCX, XLS, XLSX, JPG ou PNG' });
        return;
      }
      console.error(err);
      res.status(400).json({ error: 'Erro ao enviar arquivo' });
      return;
    }
    (async () => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Nenhum arquivo enviado' });
        return;
      }
      const processo = await prisma.uabSuprimento.findUnique({ where: { id: req.params.id } });
      if (!processo) {
        unlinkIfLocalDocument(documentUrl(req, file.filename));
        res.status(404).json({ error: 'Processo não encontrado' });
        return;
      }
      const nome = String(req.body?.nome ?? '').trim() || Buffer.from(file.originalname, 'latin1').toString('utf8');
      const doc = await prisma.uabSuprimentoDocumento.create({
        data: { suprimentoId: processo.id, nome, url: documentUrl(req, file.filename) },
      });
      res.status(201).json(doc);
    })().catch((e) => {
      console.error(e);
      res.status(500).json({ error: 'Erro interno do servidor' });
    });
  });
});

// REMOVER DOCUMENTO.
router.delete('/:id/documentos/:docId', requireManageUabSuprimento, async (req: AuthRequest, res: Response): Promise<void> => {
  const doc = await prisma.uabSuprimentoDocumento.findFirst({ where: { id: req.params.docId, suprimentoId: req.params.id } });
  if (!doc) {
    res.status(404).json({ error: 'Documento não encontrado' });
    return;
  }
  await prisma.uabSuprimentoDocumento.delete({ where: { id: doc.id } });
  unlinkIfLocalDocument(doc.url);
  res.status(204).send();
});

export default router;
