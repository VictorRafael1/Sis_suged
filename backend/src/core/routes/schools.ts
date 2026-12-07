// ============================================================================
// ROTAS DE ESCOLAS (cadastro compartilhado por todos os módulos)
// GET    /api/schools                  -> lista (filtros: gre, name, inep)
// GET    /api/schools/:id              -> uma escola com seus kits
// POST   /api/schools                  -> cadastra
// PUT    /api/schools/:id              -> edita
// POST   /api/schools/import           -> importa várias (planilha)
// POST   /api/schools/fill-location    -> preenche município/coordenadas (planilha)
// POST   /api/schools/remove-duplicates-> remove escolas repetidas
// POST   /api/schools/fill-municipios  -> descobre município pelas coordenadas
// POST   /api/schools/refine-locations -> descobre coordenadas pelo município
// DELETE /api/schools/all | /bulk | /:id -> exclusões
// Quem pode alterar: permissão "canManageSchools" (ou MASTER).
// ============================================================================
//
import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authMiddleware, requireManageSchools, masterOnly, AuthRequest } from '../middleware/auth';

const router = Router();
// Exige estar logado em todas as rotas abaixo.
router.use(authMiddleware);

// Regras dos dados de uma escola: INEP com 8 números, latitude/longitude dentro do Piauí, etc.
// Para mudar uma regra (ex.: tamanho mínimo do nome), edite aqui.
const schoolSchema = z.object({
  name: z.string().min(3),
  inep: z.string().length(8).regex(/^\d+$/, 'INEP deve ter 8 dígitos numéricos'),
  gre: z.string().min(1),
  municipio: z.string().default(''),
  lat: z.number().min(-11.1).max(-2.7),
  lng: z.number().min(-45.9).max(-40.2),
  principalName: z.string().min(3),
  principalPhone: z.string().min(10),
});

// LISTAR escolas. Filtros opcionais na URL; "contains" + "insensitive" = busca parcial sem diferenciar maiúsculas.
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { gre, name, inep } = req.query;
  const schools = await prisma.school.findMany({
    where: {
      ...(gre ? { gre: { contains: gre as string, mode: 'insensitive' } } : {}),
      ...(name ? { name: { contains: name as string, mode: 'insensitive' } } : {}),
      ...(inep ? { inep: { contains: inep as string } } : {}),
    },
    include: { _count: { select: { kits: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(schools);
});

// BUSCAR UMA escola pelo ID, junto com os kits dela.
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const school = await prisma.school.findUnique({
    where: { id: req.params.id },
    include: {
      kits: {
        include: { kitModel: true, equipment: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!school) {
    res.status(404).json({ error: 'Escola não encontrada' });
    return;
  }
  res.json(school);
});

// CADASTRAR escola. Evita duplicidade: mesma combinação INEP + nome.
// (Escola-anexo pode ter o mesmo INEP da sede, por isso o nome também conta.)
router.post('/', requireManageSchools, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = schoolSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.school.findFirst({ where: { inep: parsed.data.inep, name: parsed.data.name } });
  if (existing) {
    res.status(409).json({ error: 'Já existe uma escola com este INEP e nome' });
    return;
  }

  const { name, inep, gre, municipio, lat, lng, principalName, principalPhone } = parsed.data;
  const school = await prisma.school.create({ data: { name, inep, gre, municipio, lat, lng, principalName, principalPhone } });
  res.status(201).json(school);
});

// EDITAR escola (mesma validação do cadastro).
router.put('/:id', requireManageSchools, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = schoolSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.school.findFirst({
    where: { inep: parsed.data.inep, name: parsed.data.name, NOT: { id: req.params.id } },
  });
  if (existing) {
    res.status(409).json({ error: 'Já existe outra escola com este INEP e nome' });
    return;
  }

  const school = await prisma.school.update({
    where: { id: req.params.id },
    data: parsed.data,
  });
  res.json(school);
});

// 0 é o sentinel de "coordenada não informada" (ver hasNoCoords em /fill-location),
// por isso o range só é exigido quando o valor não é 0.
const isZeroOrInRange = (v: number, min: number, max: number) => v === 0 || (v >= min && v <= max);

// Regras de uma linha da planilha de importação (mais flexíveis: vários campos podem ficar vazios).
const importSchoolSchema = z.object({
  name: z.string().min(1),
  inep: z.string().length(8).regex(/^\d+$/),
  gre: z.string().default(''),
  municipio: z.string().default(''),
  lat: z.number().default(0).refine((v) => isZeroOrInRange(v, -11.1, -2.7), 'Latitude fora dos limites do Piauí'),
  lng: z.number().default(0).refine((v) => isZeroOrInRange(v, -45.9, -40.2), 'Longitude fora dos limites do Piauí'),
  principalName: z.string().default(''),
  principalPhone: z.string().default(''),
});

// IMPORTAR escolas em lote. Linhas inválidas ou repetidas são puladas e contadas no relatório final.
router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    res.status(400).json({ error: 'Nenhum dado recebido' });
    return;
  }

  const results = { imported: 0, skippedInvalid: 0, skippedDuplicate: 0, errors: [] as string[] };

  // (1) valida linha por linha
  // Validate all rows first
  const validRows: typeof importSchoolSchema._type[] = [];
  for (const row of rows) {
    const parsed = importSchoolSchema.safeParse(row);
    if (!parsed.success) {
      const reasons = parsed.error.issues.map((i) => `${i.path.join('.') || 'linha'}: ${i.message}`).join('; ');
      results.errors.push(`Nome "${row?.name ?? '?'}" / INEP ${row?.inep ?? '?'}: ${reasons}`);
      results.skippedInvalid++;
    } else {
      validRows.push(parsed.data);
    }
  }

  if (validRows.length === 0) {
    res.json(results);
    return;
  }

  // Escola-anexo costuma compartilhar o INEP da escola-sede, então a chave de
  // duplicidade é (inep, nome) — não o INEP sozinho.
  const schoolKey = (inep: string, name: string) => `${inep}::${name.trim().toLowerCase()}`;

  const ineps = validRows.map((r) => r.inep);
  const existing = await prisma.school.findMany({
    where: { inep: { in: ineps } },
    select: { inep: true, name: true },
  });
  const existingKeys = new Set(existing.map((e) => schoolKey(e.inep, e.name)));

  const seenInBatch = new Set<string>();
  const toInsert = validRows.filter((r) => {
    const key = schoolKey(r.inep, r.name);
    if (existingKeys.has(key) || seenInBatch.has(key)) { results.skippedDuplicate++; return false; }
    seenInBatch.add(key);
    return true;
  });

  // (2) grava no banco só as linhas novas
  if (toInsert.length > 0) {
    await prisma.school.createMany({ data: toInsert as { name: string; inep: string; gre: string; municipio: string; lat: number; lng: number; principalName: string; principalPhone: string }[], skipDuplicates: true });
    results.imported = toInsert.length;
  }

  res.json(results);
});

// Regras de uma linha da planilha de "preencher localização".
const fillLocationRowSchema = z.object({
  name: z.string().min(1),
  inep: z.string().optional().default(''),
  municipio: z.string().optional().default(''),
  lat: z.number().optional().refine((v) => v === undefined || isZeroOrInRange(v, -11.1, -2.7), 'Latitude fora dos limites do Piauí'),
  lng: z.number().optional().refine((v) => v === undefined || isZeroOrInRange(v, -45.9, -40.2), 'Longitude fora dos limites do Piauí'),
});

// PREENCHER LOCALIZAÇÃO: atualiza município e coordenadas de escolas JÁ cadastradas, cruzando por INEP+nome ou só nome.
// Só sobrescreve dados existentes se a URL tiver ?overwrite=true.
router.post('/fill-location', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const rows = req.body;
  const overwrite = req.query.overwrite === 'true';
  if (!Array.isArray(rows) || rows.length === 0) {
    res.status(400).json({ error: 'Nenhum dado recebido' });
    return;
  }

  const results = { updated: 0, alreadyFilled: 0, notFound: 0, ambiguous: 0, errors: [] as string[] };

  const allSchools = await prisma.school.findMany({
    select: { id: true, name: true, inep: true, municipio: true, lat: true, lng: true },
  });
  // Escola-anexo costuma compartilhar o INEP da escola-sede, então o cruzamento
  // é feito por (inep, nome) — INEP sozinho não identifica uma escola única.
  const byInepName = new Map<string, (typeof allSchools)[number]>(
    allSchools.map((s) => [`${s.inep.trim()}::${s.name.trim().toLowerCase()}`, s])
  );
  const byName = new Map<string, (typeof allSchools)[number][]>();
  for (const s of allSchools) {
    const key = s.name.trim().toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key)!.push(s);
  }

  // Para cada linha: acha a escola correspondente e atualiza o que estiver faltando.
  for (const row of rows) {
    const parsed = fillLocationRowSchema.safeParse(row);
    if (!parsed.success) {
      const reasons = parsed.error.issues.map((i) => `${i.path.join('.') || 'linha'}: ${i.message}`).join('; ');
      results.errors.push(`"${row?.name ?? '?'}": ${reasons}`);
      continue;
    }
    const { name, inep, municipio, lat, lng } = parsed.data;

    const cleanInep = inep ? inep.replace(/\D/g, '').padStart(8, '0').slice(-8) : '';
    let school = cleanInep ? byInepName.get(`${cleanInep}::${name.trim().toLowerCase()}`) : undefined;
    if (!school) {
      const matches = byName.get(name.trim().toLowerCase());
      if (!matches || matches.length === 0) {
        results.notFound++;
        continue;
      }
      if (matches.length > 1) {
        results.ambiguous++;
        results.errors.push(`"${name}": mais de uma escola cadastrada com esse nome, ignorado`);
        continue;
      }
      school = matches[0];
    }

    const data: { municipio?: string; lat?: number; lng?: number } = {};
    if (municipio && (overwrite || !school.municipio)) data.municipio = municipio;
    const hasNoCoords = school.lat === 0 && school.lng === 0;
    if (lat !== undefined && lng !== undefined && !(lat === 0 && lng === 0) && (overwrite || hasNoCoords)) {
      data.lat = lat;
      data.lng = lng;
    }

    if (Object.keys(data).length === 0) {
      results.alreadyFilled++;
      continue;
    }

    await prisma.school.update({ where: { id: school.id }, data });
    results.updated++;
  }

  res.json(results);
});

// REMOVER DUPLICADAS: entre escolas com o mesmo nome, mantém a que tem mais kits e apaga as outras (e os kits delas).
router.post('/remove-duplicates', requireManageSchools, async (_req: AuthRequest, res: Response): Promise<void> => {
  const schools = await prisma.school.findMany({
    select: { id: true, name: true, createdAt: true, _count: { select: { kits: true } } },
    orderBy: { createdAt: 'asc' },
  });

  // Group by normalized name
  const byName = new Map<string, typeof schools>();
  for (const s of schools) {
    const key = s.name.toLowerCase().trim();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key)!.push(s);
  }

  const toDelete: string[] = [];
  for (const group of byName.values()) {
    if (group.length <= 1) continue;
    // Keep the one with most kits; ties broken by oldest createdAt (already sorted)
    group.sort((a, b) => b._count.kits - a._count.kits);
    toDelete.push(...group.slice(1).map((s) => s.id));
  }

  if (toDelete.length === 0) {
    res.json({ removed: 0 });
    return;
  }

  const kitIds = (await prisma.kit.findMany({ where: { schoolId: { in: toDelete } }, select: { id: true } })).map((k) => k.id);
  await prisma.$transaction([
    prisma.transferRecord.deleteMany({ where: { kitId: { in: kitIds } } }),
    prisma.equipment.deleteMany({ where: { kitId: { in: kitIds } } }),
    prisma.kit.deleteMany({ where: { id: { in: kitIds } } }),
    prisma.school.deleteMany({ where: { id: { in: toDelete } } }),
  ]);

  res.json({ removed: toDelete.length });
});

// EXCLUIR TODAS as escolas (só MASTER; bloqueia se existir grêmio cadastrado).
router.delete('/all', masterOnly, async (_req: AuthRequest, res: Response): Promise<void> => {
  const gremiosCount = await prisma.gremio.count();
  if (gremiosCount > 0) {
    res.status(409).json({ error: `${gremiosCount} grêmio(s) estão cadastrados. Remova os grêmios antes de excluir todas as escolas.` });
    return;
  }
  await prisma.$transaction([
    prisma.transferRecord.deleteMany(),
    prisma.equipment.deleteMany({ where: { kitId: { not: null } } }),
    prisma.kit.deleteMany(),
    prisma.school.deleteMany(),
  ]);
  res.status(204).send();
});

// EXCLUIR VÁRIAS escolas escolhidas (só MASTER; bloqueia se tiverem kits ou grêmio).
router.delete('/bulk', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ error: 'Nenhum ID informado' });
    return;
  }
  const kitsCount = await prisma.kit.count({ where: { schoolId: { in: ids } } });
  if (kitsCount > 0) {
    res.status(409).json({ error: `${kitsCount} kit(s) estão associados às escolas selecionadas. Transfira ou remova os kits antes de excluir.` });
    return;
  }
  const gremiosCount = await prisma.gremio.count({ where: { schoolId: { in: ids } } });
  if (gremiosCount > 0) {
    res.status(409).json({ error: `${gremiosCount} escola(s) selecionada(s) possuem grêmio cadastrado. Remova o(s) grêmio(s) antes de excluir.` });
    return;
  }
  await prisma.school.deleteMany({ where: { id: { in: ids } } });
  res.json({ deleted: ids.length });
});

// Consulta o serviço gratuito Nominatim (OpenStreetMap): município -> latitude/longitude.
async function geocodeByMunicipio(municipio: string): Promise<[number, number] | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${municipio}, Piauí, Brasil`)}&format=json&limit=1&countrycodes=br`;
    const res = await fetch(url, { headers: { 'User-Agent': 'SistemaMonitoramentoKits/1.0 (seduc-pi)' } });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    return data.length > 0 ? [parseFloat(data[0].lat), parseFloat(data[0].lon)] : null;
  } catch {
    return null;
  }
}

// Faz o inverso: latitude/longitude -> nome do município.
async function reverseGeocodeMunicipio(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10&addressdetails=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'SistemaMonitoramentoKits/1.0 (seduc-pi)' } });
    if (!res.ok) return null;
    const data = (await res.json()) as { address?: Record<string, string> };
    const addr = data.address;
    if (!addr) return null;
    return addr.municipality || addr.city || addr.town || addr.village || addr.county || null;
  } catch {
    return null;
  }
}

// PREENCHER MUNICÍPIOS aos poucos (lotes de 5). Espera 1,1 s entre consultas porque o Nominatim limita pedidos.
router.post('/fill-municipios', requireManageSchools, async (req: AuthRequest, res: Response): Promise<void> => {
  const { offset = 0, limit = 5 } = req.body as { offset: number; limit: number };

  const total = await prisma.school.count();
  const schools = await prisma.school.findMany({
    skip: offset,
    take: limit,
    select: { id: true, municipio: true, lat: true, lng: true },
    orderBy: { createdAt: 'asc' },
  });

  let updated = 0;
  let skippedNoCoords = 0;
  for (const school of schools) {
    if (school.municipio) continue;
    if (school.lat === 0 && school.lng === 0) { skippedNoCoords++; continue; }
    await new Promise((r) => setTimeout(r, 1100));
    const municipio = await reverseGeocodeMunicipio(school.lat, school.lng);
    if (municipio) {
      await prisma.school.update({ where: { id: school.id }, data: { municipio } });
      updated++;
    }
  }

  const processed = offset + schools.length;
  res.json({ processed, updated, skippedNoCoords, total, done: processed >= total });
});

// REFINAR LOCALIZAÇÕES: ajusta lat/lng das escolas com base no município (também em lotes).
router.post('/refine-locations', requireManageSchools, async (req: AuthRequest, res: Response): Promise<void> => {
  const { offset = 0, limit = 5 } = req.body as { offset: number; limit: number };

  const total = await prisma.school.count();
  const schools = await prisma.school.findMany({
    skip: offset,
    take: limit,
    select: { id: true, municipio: true },
    orderBy: { createdAt: 'asc' },
  });

  let updated = 0;
  for (const school of schools) {
    if (!school.municipio) continue;
    await new Promise((r) => setTimeout(r, 1100));
    const coords = await geocodeByMunicipio(school.municipio);
    if (coords) {
      await prisma.school.update({ where: { id: school.id }, data: { lat: coords[0], lng: coords[1] } });
      updated++;
    }
  }

  const processed = offset + schools.length;
  res.json({ processed, updated, total, done: processed >= total });
});

// EXCLUIR UMA escola; bloqueia se tiver kits ou grêmio (para não perder dados).
router.delete('/:id', requireManageSchools, async (req: AuthRequest, res: Response): Promise<void> => {
  const kitsCount = await prisma.kit.count({ where: { schoolId: req.params.id } });
  if (kitsCount > 0) {
    res.status(409).json({
      error: `Esta escola possui ${kitsCount} kit(s) associado(s). Transfira ou remova os kits antes de excluir a escola.`,
    });
    return;
  }

  const gremio = await prisma.gremio.findUnique({ where: { schoolId: req.params.id } });
  if (gremio) {
    res.status(409).json({
      error: 'Esta escola possui um grêmio estudantil cadastrado. Remova o grêmio antes de excluir a escola.',
    });
    return;
  }

  await prisma.school.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
