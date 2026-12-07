// ROTAS DO MÓDULO UPES — UAPI (locais de oferta e ofertas previstas)
//   /api/upes/uapi/locais        -> locais (polos UAPI): listar, criar, editar, excluir
//   /api/upes/uapi/previstas     -> ofertas previstas por local: criar, editar, excluir
//   /api/upes/uapi/importacoes   -> histórico de importações (listar; MASTER desfaz)
//   /api/upes/uapi/import        -> importar planilha (somente MASTER)
// Alterar exige "canManageUpes" (ou MASTER). Há regras extras para quem não é MASTER (veja abaixo).
//
import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageUpes, masterOnly, AuthRequest } from '../../../core/middleware/auth';
import { MUNICIPIOS_PI } from '../data/municipiosPI';

// Polos UAPI (locais de oferta) e ofertas previstas. Ver comentário no schema.prisma.
const router = Router();
router.use(authMiddleware);

const trimmed = z.string().trim().min(1);
const optionalText = z.string().trim().default('');
// Valida uma coordenada dentro do intervalo informado (ou vazia).
const coord = (min: number, max: number) => z.number().min(min).max(max).nullable().optional();

// Campos de um local: nome, município, território, GRE, endereço, coordenadas e (opcional) escola vinculada.
const localSchema = z.object({
  nome: trimmed,
  municipio: trimmed,
  territorio: optionalText,
  gre: optionalText,
  endereco: optionalText,
  lat: coord(-90, 90),
  lng: coord(-180, 180),
  schoolId: z.string().min(1).nullable().optional(),
});

// Campos de uma oferta prevista: local, curso, grau, etapa, vagas, kits informados e observação.
const previstaSchema = z.object({
  localId: z.string().min(1),
  curso: trimmed,
  grau: trimmed,
  etapa: trimmed,
  vagas: z.number().int().min(0).nullable().optional(),
  kitsInformados: z.number().int().min(0).nullable().optional(),
  observacao: z.string().trim().nullable().optional(),
});

// Formato da planilha de importação UAPI.
const importSchema = z.object({
  arquivo: trimmed,
  curso: trimmed,
  grau: trimmed,
  etapa: trimmed,
  rows: z.array(
    z.object({
      nome: trimmed,
      municipio: trimmed,
      territorio: optionalText,
      gre: optionalText,
      endereco: optionalText,
      lat: coord(-90, 90),
      lng: coord(-180, 180),
      vagas: z.number().int().min(0).nullable().optional(),
      kitsInformados: z.number().int().min(0).nullable().optional(),
      observacao: z.string().trim().nullable().optional(),
    })
  ).min(1).max(2000),
});

// ── Hierarquia de edição ─────────────────────────────────────────────────
// MASTER: edita tudo, com texto livre (pode criar cursos, etapas, territórios, GREs e locais novos).
// Demais com "Gerenciar UPES": só escolhem entre valores que já existem (os mesmos dos menus suspensos).
// Sem a permissão: apenas visualizam (barrado por requireManageUpes).
// Graus aceitos pelos não-Masters.
const GRAUS = ['LICENCIATURA', 'BACHARELADO', 'TECNÓLOGO', 'ESPECIALIZAÇÃO'];
// Limites geográficos do Piauí (para recusar coordenadas fora do estado).
const PIAUI = { latMin: -11.1, latMax: -2.7, lngMin: -45.9, lngMax: -40.2 };
const isMaster = (req: AuthRequest) => req.userRole === 'MASTER';
const DENY = 'Somente o Master pode cadastrar valores novos. Escolha uma das opções existentes.';

// Devolve a mensagem de erro do primeiro campo cujo valor não é uma opção existente ('' e sem mudança são aceitos)
// Confere campo a campo se o valor informado já existe no sistema; devolve a mensagem do primeiro que não existir.
async function firstInvalidOption(checks: Array<{ label: string; value: unknown; current?: unknown; exists: () => Promise<boolean> | boolean; allowEmpty?: boolean }>) {
  for (const c of checks) {
    if (c.value === undefined || c.value === c.current) continue;
    if (c.allowEmpty && (c.value === '' || c.value === null)) continue;
    if (!(await c.exists())) return `${c.label}: "${String(c.value)}" não é uma opção existente. ${DENY}`;
  }
  return null;
}

// Pedido ao banco: "traga também as ofertas e dados da escola vinculada".
const localInclude = {
  ofertas: { orderBy: { curso: 'asc' as const } },
  school: { select: { id: true, name: true, inep: true, municipio: true, _count: { select: { kits: true } } } },
} satisfies Prisma.UpesLocalInclude;

// ── Locais (polos UAPI) ──────────────────────────────────────────────────

// LISTAR locais.
router.get('/locais', async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json(await prisma.upesLocal.findMany({ orderBy: { nome: 'asc' }, include: localInclude }));
});

// CRIAR local. Não-Masters só podem usar município da lista oficial, território/GRE existentes
// e coordenadas dentro do Piauí.
router.post('/locais', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = localSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  if (await prisma.upesLocal.findUnique({ where: { nome: parsed.data.nome } })) {
    res.status(409).json({ error: 'Já existe um local com esse nome' });
    return;
  }
  if (parsed.data.schoolId && !(await prisma.school.findUnique({ where: { id: parsed.data.schoolId } }))) {
    res.status(404).json({ error: 'Escola não encontrada' });
    return;
  }
  if (!isMaster(req)) {
    const d = parsed.data;
    const invalid =
      (d.nome !== d.municipio && `Local: para não-Masters o nome do local é o próprio município (sem subdivisões). ${DENY}`) ||
      (await firstInvalidOption([
        { label: 'Município', value: d.municipio, exists: () => MUNICIPIOS_PI.includes(d.municipio) },
        { label: 'Território', value: d.territorio, allowEmpty: true, exists: async () => !!(await prisma.upesLocal.findFirst({ where: { territorio: d.territorio } })) },
        { label: 'GRE', value: d.gre, allowEmpty: true, exists: async () => !!(await prisma.upesLocal.findFirst({ where: { gre: d.gre } })) },
      ]));
    if (invalid) { res.status(403).json({ error: invalid }); return; }
    // As coordenadas do município vêm preenchidas pela tela; aqui só se garante que caem dentro do Piauí
    if (d.lat != null && d.lng != null && (d.lat < PIAUI.latMin || d.lat > PIAUI.latMax || d.lng < PIAUI.lngMin || d.lng > PIAUI.lngMax)) {
      res.status(403).json({ error: 'Coordenadas fora do Piauí.' });
      return;
    }
  }
  const local = await prisma.upesLocal.create({
    data: parsed.data as Prisma.UpesLocalUncheckedCreateInput,
    include: localInclude,
  });
  res.status(201).json(local);
});

// EDITAR local (não-Masters não mudam nome nem coordenadas).
router.put('/locais/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = localSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const existing = await prisma.upesLocal.findUnique({ where: { id: req.params.id } });
  if (!existing) { res.status(404).json({ error: 'Local não encontrado' }); return; }
  if (parsed.data.nome && parsed.data.nome !== existing.nome) {
    if (await prisma.upesLocal.findUnique({ where: { nome: parsed.data.nome } })) {
      res.status(409).json({ error: 'Já existe um local com esse nome' });
      return;
    }
  }
  if (parsed.data.schoolId && !(await prisma.school.findUnique({ where: { id: parsed.data.schoolId } }))) {
    res.status(404).json({ error: 'Escola não encontrada' });
    return;
  }
  if (!isMaster(req)) {
    const d = parsed.data;
    if (d.nome !== undefined && d.nome !== existing.nome) { res.status(403).json({ error: `Local: o nome só pode ser alterado pelo Master.` }); return; }
    if ((d.lat !== undefined && d.lat !== existing.lat) || (d.lng !== undefined && d.lng !== existing.lng)) {
      res.status(403).json({ error: 'Coordenadas: só o Master pode alterar a localização no mapa.' });
      return;
    }
    const invalid = await firstInvalidOption([
      { label: 'Município', value: d.municipio, current: existing.municipio, exists: () => MUNICIPIOS_PI.includes(d.municipio as string) },
      { label: 'Território', value: d.territorio, current: existing.territorio, allowEmpty: true, exists: async () => !!(await prisma.upesLocal.findFirst({ where: { territorio: d.territorio } })) },
      { label: 'GRE', value: d.gre, current: existing.gre, allowEmpty: true, exists: async () => !!(await prisma.upesLocal.findFirst({ where: { gre: d.gre } })) },
    ]);
    if (invalid) { res.status(403).json({ error: invalid }); return; }
  }
  res.json(await prisma.upesLocal.update({ where: { id: req.params.id }, data: parsed.data, include: localInclude }));
});

// EXCLUIR local (as ofertas dele vão junto).
router.delete('/locais/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!(await prisma.upesLocal.findUnique({ where: { id: req.params.id } }))) {
    res.status(404).json({ error: 'Local não encontrado' });
    return;
  }
  await prisma.upesLocal.delete({ where: { id: req.params.id } }); // ofertas em cascata
  res.status(204).send();
});

// ── Ofertas previstas ────────────────────────────────────────────────────

// CRIAR oferta prevista (o mesmo curso não pode repetir no mesmo local).
router.post('/previstas', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = previstaSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  if (!(await prisma.upesLocal.findUnique({ where: { id: parsed.data.localId } }))) {
    res.status(404).json({ error: 'Local não encontrado' });
    return;
  }
  if (!isMaster(req)) {
    const d = parsed.data;
    const invalid = await firstInvalidOption([
      { label: 'Curso', value: d.curso, exists: async () => !!(await prisma.upesOfertaPrevista.findFirst({ where: { curso: d.curso } })) },
      { label: 'Etapa', value: d.etapa, exists: async () => !!(await prisma.upesOfertaPrevista.findFirst({ where: { etapa: d.etapa } })) },
      { label: 'Grau', value: d.grau, exists: () => GRAUS.includes(d.grau) },
    ]);
    if (invalid) { res.status(403).json({ error: invalid }); return; }
  }
  const dup = await prisma.upesOfertaPrevista.findUnique({
    where: { localId_curso: { localId: parsed.data.localId, curso: parsed.data.curso } },
  });
  if (dup) { res.status(409).json({ error: 'Esse curso já está previsto neste local' }); return; }
  res.status(201).json(await prisma.upesOfertaPrevista.create({ data: parsed.data as Prisma.UpesOfertaPrevistaUncheckedCreateInput }));
});

// EDITAR oferta prevista.
router.put('/previstas/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = previstaSchema.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const existing = await prisma.upesOfertaPrevista.findUnique({ where: { id: req.params.id } });
  if (!existing) { res.status(404).json({ error: 'Oferta não encontrada' }); return; }
  if (!isMaster(req)) {
    const d = parsed.data;
    if (d.localId !== undefined && d.localId !== existing.localId) { res.status(403).json({ error: 'Local: só o Master pode mover uma oferta para outro local.' }); return; }
    const invalid = await firstInvalidOption([
      { label: 'Curso', value: d.curso, current: existing.curso, exists: async () => !!(await prisma.upesOfertaPrevista.findFirst({ where: { curso: d.curso } })) },
      { label: 'Etapa', value: d.etapa, current: existing.etapa, exists: async () => !!(await prisma.upesOfertaPrevista.findFirst({ where: { etapa: d.etapa } })) },
      { label: 'Grau', value: d.grau, current: existing.grau, exists: () => GRAUS.includes(d.grau as string) },
    ]);
    if (invalid) { res.status(403).json({ error: invalid }); return; }
  }
  const merged = { ...existing, ...parsed.data };
  const clash = await prisma.upesOfertaPrevista.findUnique({
    where: { localId_curso: { localId: merged.localId, curso: merged.curso } },
  });
  if (clash && clash.id !== existing.id) { res.status(409).json({ error: 'Esse curso já está previsto neste local' }); return; }
  res.json(await prisma.upesOfertaPrevista.update({ where: { id: req.params.id }, data: parsed.data }));
});

// EXCLUIR oferta prevista.
router.delete('/previstas/:id', requireManageUpes, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!(await prisma.upesOfertaPrevista.findUnique({ where: { id: req.params.id } }))) {
    res.status(404).json({ error: 'Oferta não encontrada' });
    return;
  }
  await prisma.upesOfertaPrevista.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Importações ──────────────────────────────────────────────────────────

// LISTAR o histórico de importações, da mais recente para a mais antiga.
router.get('/importacoes', async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json(await prisma.upesImportacao.findMany({ orderBy: { createdAt: 'desc' } }));
});

// Só o Master importa (a planilha traz cursos/etapas/territórios livres) e desfaz importações.
// Só cria: locais que já existem nunca são sobrescritos (apenas campos em branco são completados)
// e ofertas já cadastradas (mesmo local + curso) são ignoradas. Tudo fica vinculado à importação.
// IMPORTAR planilha. Só cria coisas novas; locais já existentes só têm campos em branco completados.
router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Planilha com dados inválidos', details: parsed.error.flatten() });
    return;
  }
  const { arquivo, curso, grau, etapa, rows } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const importacao = await tx.upesImportacao.create({ data: { arquivo, curso, etapa, userId: req.userId } });
    let locaisCriados = 0;
    let ofertasCriadas = 0;
    let ofertasIgnoradas = 0;
    const locaisCompletados: string[] = [];
    const divergencias: string[] = [];

    for (const row of rows) {
      let local = await tx.upesLocal.findUnique({ where: { nome: row.nome } });
      if (!local) {
        local = await tx.upesLocal.create({
          data: {
            nome: row.nome, municipio: row.municipio, territorio: row.territorio, gre: row.gre,
            endereco: row.endereco, lat: row.lat ?? null, lng: row.lng ?? null,
            criadoPorImportacaoId: importacao.id,
          },
        });
        locaisCriados++;
      } else {
        const fill: Prisma.UpesLocalUpdateInput = {};
        if (!local.territorio && row.territorio) fill.territorio = row.territorio;
        if (!local.gre && row.gre) fill.gre = row.gre;
        if (!local.endereco && row.endereco) fill.endereco = row.endereco;
        if (local.lat === null && row.lat != null && row.lng != null) { fill.lat = row.lat; fill.lng = row.lng; }
        if (Object.keys(fill).length) {
          await tx.upesLocal.update({ where: { id: local.id }, data: fill });
          locaisCompletados.push(row.nome);
        }
        if (row.endereco && local.endereco && row.endereco !== local.endereco) {
          divergencias.push(`${row.nome}: endereço diferente do já cadastrado (mantido o existente)`);
        }
      }

      const dup = await tx.upesOfertaPrevista.findUnique({ where: { localId_curso: { localId: local.id, curso } } });
      if (dup) { ofertasIgnoradas++; continue; }
      await tx.upesOfertaPrevista.create({
        data: {
          localId: local.id, curso, grau, etapa, importacaoId: importacao.id,
          vagas: row.vagas ?? null, kitsInformados: row.kitsInformados ?? null, observacao: row.observacao || null,
        },
      });
      ofertasCriadas++;
    }

    // Importação que não criou nada (tudo já existia) não entra no histórico
    if (locaisCriados === 0 && ofertasCriadas === 0) {
      await tx.upesImportacao.delete({ where: { id: importacao.id } });
    } else {
      await tx.upesImportacao.update({ where: { id: importacao.id }, data: { locaisCriados, ofertasCriadas } });
    }
    return { importacaoId: locaisCriados === 0 && ofertasCriadas === 0 ? null : importacao.id, locaisCriados, ofertasCriadas, ofertasIgnoradas, locaisCompletados, divergencias };
  }, { timeout: 60_000 });

  res.json(result);
});

// Desfaz uma importação: remove as ofertas que ela criou e os locais que ela criou e que ficaram sem oferta.
// Locais que já existiam antes (ou que outra importação passou a usar) permanecem.
// DESFAZER uma importação: apaga o que ela criou (locais que já existiam antes permanecem).
router.delete('/importacoes/:id', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const importacao = await prisma.upesImportacao.findUnique({ where: { id: req.params.id } });
  if (!importacao) { res.status(404).json({ error: 'Importação não encontrada' }); return; }

  const result = await prisma.$transaction(async (tx) => {
    const ofertas = await tx.upesOfertaPrevista.deleteMany({ where: { importacaoId: importacao.id } });
    const locais = await tx.upesLocal.deleteMany({
      where: { criadoPorImportacaoId: importacao.id, ofertas: { none: {} }, schoolId: null },
    });
    await tx.upesImportacao.delete({ where: { id: importacao.id } });
    return { ofertasRemovidas: ofertas.count, locaisRemovidos: locais.count };
  });
  res.json(result);
});

export default router;
