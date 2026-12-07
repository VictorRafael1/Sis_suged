// ESTATÍSTICAS DO PAINEL DE KITS
// GET /api/stats -> devolve todos os números exibidos no Dashboard do módulo de Kits:
// totais, kits por modelo, ranking de escolas, escolas sem kit e municípios com/sem kits.
//
import { Router, Response } from 'express';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, AuthRequest } from '../../../core/middleware/auth';

const router = Router();

// As contagens abaixo rodam todas ao mesmo tempo (Promise.all) para ser mais rápido.
router.get('/', authMiddleware, async (_req: AuthRequest, res: Response) => {
  const [totalSchools, totalKits, totalTransfers, kitsByModel, allSchoolsWithKitCount] = await Promise.all([
    prisma.school.count(),
    prisma.kit.count(),
    prisma.transferRecord.count(),
    prisma.kit.groupBy({ by: ['kitModelId'], _count: { id: true } }),
    prisma.school.findMany({
      select: { id: true, name: true, inep: true, gre: true, municipio: true, _count: { select: { kits: true } } },
    }),
  ]);

  // Troca o ID de cada modelo pelo nome para exibir.
  const modelIds = kitsByModel.map((k) => k.kitModelId);
  const models = await prisma.kitModel.findMany({ where: { id: { in: modelIds } } });
  const modelMap = Object.fromEntries(models.map((m) => [m.id, m.name]));

  const kitsByModelNamed = kitsByModel.map((k) => ({
    model: modelMap[k.kitModelId],
    count: k._count.id,
  }));

  // (o código abaixo identifica os modelos cujo nome contém "mediação")
  // Ranking: top 10 escolas com mais kits de mediação
  const mediationModels = await prisma.kitModel.findMany({
    where: { name: { contains: 'mediação', mode: 'insensitive' } },
    select: { id: true },
  });
  const mediationModelIds = mediationModels.map((m) => m.id);

  let rankingMediacao: { schoolName: string; municipio: string; count: number }[] = [];
  let escolasSemKitMediacao: { name: string; inep: string; gre: string; municipio: string }[] = [];

  if (mediationModelIds.length > 0) {
    const kitsBySchoolFull = await prisma.kit.groupBy({
      by: ['schoolId'],
      where: { kitModelId: { in: mediationModelIds } },
      _count: { id: true },
    });

    const schoolIdsWithMediacao = new Set(kitsBySchoolFull.map((k) => k.schoolId));
    const schoolMap = new Map<string, (typeof allSchoolsWithKitCount)[number]>(allSchoolsWithKitCount.map((s) => [s.id, s]));

    const kitsBySchool = [...kitsBySchoolFull].sort((a, b) => b._count.id - a._count.id).slice(0, 20);
    rankingMediacao = kitsBySchool.map((k) => ({
      schoolName: schoolMap.get(k.schoolId)?.name ?? 'Escola removida',
      municipio: schoolMap.get(k.schoolId)?.municipio ?? '',
      count: k._count.id,
    }));

    escolasSemKitMediacao = allSchoolsWithKitCount
      .filter((s) => !schoolIdsWithMediacao.has(s.id))
      .map((s) => ({ name: s.name, inep: s.inep, gre: s.gre, municipio: s.municipio ?? '' }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  // "Escola" = unidade cujo nome começa com CETI, CEJA ou U.E (U.E., U E, UNIDADE ESCOLAR);
  // os demais cadastros (sedes de GRE, campus da UESPI, penitenciárias, polos UAB/UAPI etc.) são polos extras.
  // Regra para reconhecer o que é "escola": nome começando com CETI, CEJA ou U.E.
  // Para alterar o que conta como escola, mude esta expressão.
  const ESCOLA_REGEX = /^(CETI|CEJA|U\.?\s?E\.?|UNIDADE ESCOLAR)(\s|\.|$)/i;
  const escolas = allSchoolsWithKitCount.filter((s) => ESCOLA_REGEX.test(s.name.trim()));
  const escolasSemKit = escolas
    .filter((s) => s._count.kits === 0)
    .map((s) => ({ name: s.name, inep: s.inep, gre: s.gre, municipio: s.municipio ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Estatísticas de municípios com/sem kits
  // Agrupa por nome normalizado (sem acento/maiúsculo) para que divergências de
  // digitação (ex: "Parnaiba" vs "Parnaíba") não sejam contadas como municípios distintos.
  // Padroniza o nome do município (sem acento, maiúsculo) para "Parnaiba" e "Parnaíba" contarem como um só.
  const normalizeMunicipio = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .trim()
      .toUpperCase();

  type MunicipioEntry = { display: string; hasKits: boolean; escolas: { name: string; inep: string; gre: string }[] };
  const municipioMap = new Map<string, MunicipioEntry>();
  // Agrupa as escolas por município e marca se o município tem ao menos um kit.
  for (const school of allSchoolsWithKitCount) {
    const display = school.municipio?.trim() || 'Não informado';
    const key = normalizeMunicipio(display);
    if (!municipioMap.has(key)) municipioMap.set(key, { display, hasKits: false, escolas: [] });
    const entry = municipioMap.get(key)!;
    if (school._count.kits > 0) entry.hasKits = true;
    entry.escolas.push({ name: school.name, inep: school.inep, gre: school.gre });
  }

  let municipiosComKits = 0;
  let municipiosSemKits = 0;
  const listaMunicipiosSemKits: { municipio: string; totalEscolas: number; escolas: { name: string; inep: string; gre: string }[] }[] = [];

  for (const data of municipioMap.values()) {
    if (data.hasKits) {
      municipiosComKits++;
    } else {
      municipiosSemKits++;
      listaMunicipiosSemKits.push({ municipio: data.display, totalEscolas: data.escolas.length, escolas: data.escolas });
    }
  }
  listaMunicipiosSemKits.sort((a, b) => a.municipio.localeCompare(b.municipio, 'pt-BR'));

  // Envia tudo ao site de uma vez.
  res.json({ totalSchools, totalKits, totalTransfers, kitsByModel: kitsByModelNamed, rankingMediacao, escolasSemKitMediacao, totalEscolas: escolas.length, escolasSemKit, municipiosComKits, municipiosSemKits, listaMunicipiosSemKits });
});

export default router;
