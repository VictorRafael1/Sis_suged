// ROTAS DO MÓDULO LABORATÓRIO DE REDAÇÃO (consulta + importação do relatório, só MASTER)
// As redações ficam no banco; aqui se consulta e o MASTER pode importar o relatório exportado da plataforma.
//   GET /api/laboratorio-redacao/redacoes         -> lista paginada com filtros
//   GET /api/laboratorio-redacao/redacoes/:id     -> uma redação completa
//   GET /api/laboratorio-redacao/filtros          -> GREs e corretores existentes (para os filtros da tela)
//   GET /api/laboratorio-redacao/corretor?nome=   -> resumo de um professor corretor
//   GET /api/laboratorio-redacao/gre/:gre/corretores -> corretores de uma GRE
//   GET /api/laboratorio-redacao/stats            -> números gerais do painel
//   POST /api/laboratorio-redacao/import          -> mescla o relatório da plataforma (só MASTER)
//
import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../../../core/lib/prisma';
import { z } from 'zod';
import { authMiddleware, masterOnly, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// Converte um parâmetro da URL em número inteiro; se não for número, devolve "nada".
const intParam = (v: unknown) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isInteger(n) ? n : undefined;
};

// Monta o filtro da busca a partir da URL: GRE, tipo de correção (IA ou PROFESSOR),
// corretor, faixa de nota e texto livre (aluno, escola ou município).
function buildWhere(query: AuthRequest['query']): Prisma.LabRedacaoWhereInput {
  const { search, correcao, corretor } = query;
  const gre = intParam(query.gre);
  const notaMin = intParam(query.notaMin);
  const notaMax = intParam(query.notaMax);
  return {
    ...(gre !== undefined ? { gre } : {}),
    ...(correcao === 'IA' || correcao === 'PROFESSOR' ? { correcao } : {}),
    ...(corretor ? { corretor: corretor as string } : {}),
    ...(notaMin !== undefined || notaMax !== undefined
      ? { notaFinal: { ...(notaMin !== undefined ? { gte: notaMin } : {}), ...(notaMax !== undefined ? { lte: notaMax } : {}) } }
      : {}),
    ...(search
      ? {
          OR: [
            { aluno: { contains: search as string, mode: 'insensitive' } },
            { escolaMatricula: { contains: search as string, mode: 'insensitive' } },
            { escolaSede: { contains: search as string, mode: 'insensitive' } },
            { municipio: { contains: search as string, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}

// Ordenações aceitas (parâmetro "ordem"): mais recentes, maior nota, menor nota, ordem alfabética.
const ORDERS: Record<string, Prisma.LabRedacaoOrderByWithRelationInput[]> = {
  envio_desc: [{ envio: 'desc' }, { aluno: 'asc' }],
  nota_desc: [{ notaFinal: 'desc' }, { aluno: 'asc' }],
  nota_asc: [{ notaFinal: 'asc' }, { aluno: 'asc' }],
  aluno: [{ aluno: 'asc' }, { envio: 'desc' }],
};

// Devolve uma "página" por vez (page / pageSize, no máximo 100 por página) para a tela não ficar pesada.
// Lista paginada (sem as explicações por competência — ver GET /redacoes/:id)
router.get('/redacoes', async (req: AuthRequest, res: Response): Promise<void> => {
  const page = Math.max(1, intParam(req.query.page) ?? 1);
  const pageSize = Math.min(100, Math.max(1, intParam(req.query.pageSize) ?? 25));
  const where = buildWhere(req.query);
  const orderBy = ORDERS[req.query.ordem as string] ?? ORDERS.envio_desc;

  const [total, items] = await Promise.all([
    prisma.labRedacao.count({ where }),
    prisma.labRedacao.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, aluno: true, envio: true, correcao: true, corretor: true,
        escolaMatricula: true, escolaSede: true, gre: true, municipio: true,
        notaProfessor: true, notaIa: true, notaFinal: true,
        c1Nota: true, c2Nota: true, c3Nota: true, c4Nota: true, c5Nota: true,
      },
    }),
  ]);
  res.json({ items, total, page, pageSize });
});

// Uma redação completa, incluindo as explicações de cada competência.
router.get('/redacoes/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const redacao = await prisma.labRedacao.findUnique({ where: { id: req.params.id } });
  if (!redacao) {
    res.status(404).json({ error: 'Redação não encontrada' });
    return;
  }
  res.json(redacao);
});

// Valores distintos de GRE e corretor, usados para preencher as caixas de seleção.
router.get('/filtros', async (_req: AuthRequest, res: Response): Promise<void> => {
  const [gres, corretores] = await Promise.all([
    prisma.labRedacao.findMany({ where: { gre: { not: null } }, distinct: ['gre'], select: { gre: true }, orderBy: { gre: 'asc' } }),
    prisma.labRedacao.findMany({ where: { corretor: { not: null } }, distinct: ['corretor'], select: { corretor: true }, orderBy: { corretor: 'asc' } }),
  ]);
  res.json({
    gres: gres.map((g) => g.gre as number),
    corretores: corretores.map((c) => c.corretor as string),
  });
});

// Resumo de um professor: total, médias, maior/menor nota, faixas de nota, GREs e escolas mais atendidas.
// Os blocos "prisma.$queryRaw" são consultas SQL escritas à mão; o ${nome} é seguro (parametrizado).
router.get('/corretor', async (req: AuthRequest, res: Response): Promise<void> => {
  const nome = req.query.nome as string | undefined;
  if (!nome) {
    res.status(400).json({ error: 'Informe o nome do professor' });
    return;
  }

  const [resumo, faixas, porGre, escolas] = await Promise.all([
    prisma.$queryRaw<Record<string, number | string | null>[]>`
      SELECT COUNT(*)::int AS total,
             COUNT(DISTINCT "aluno")::int AS alunos,
             COUNT(DISTINCT "escolaMatricula")::int AS escolas,
             AVG("notaProfessor")::float AS "mediaProfessor",
             AVG("notaIa")::float AS "mediaIa",
             AVG("notaProfessor" - "notaIa")::float AS "diferencaMedia",
             MAX("notaProfessor")::int AS maior,
             MIN("notaProfessor")::int AS menor,
             to_char(MIN("envio"), 'YYYY-MM-DD') AS primeiro,
             to_char(MAX("envio"), 'YYYY-MM-DD') AS ultimo
      FROM "LabRedacao" WHERE "corretor" = ${nome}`,
    prisma.$queryRaw<{ faixa: string; total: number }[]>`
      SELECT CASE WHEN "notaProfessor" < 400 THEN '0-399'
                  WHEN "notaProfessor" < 600 THEN '400-599'
                  WHEN "notaProfessor" < 800 THEN '600-799'
                  WHEN "notaProfessor" < 1000 THEN '800-999'
                  ELSE '1000' END AS faixa,
             COUNT(*)::int AS total
      FROM "LabRedacao" WHERE "corretor" = ${nome} GROUP BY 1`,
    prisma.$queryRaw<{ gre: number; total: number }[]>`
      SELECT "gre", COUNT(*)::int AS total
      FROM "LabRedacao" WHERE "corretor" = ${nome} AND "gre" IS NOT NULL
      GROUP BY "gre" ORDER BY total DESC`,
    prisma.$queryRaw<{ escola: string; total: number; media: number }[]>`
      SELECT COALESCE("escolaSede", "escolaMatricula") AS escola, COUNT(*)::int AS total,
             AVG("notaProfessor")::float AS media
      FROM "LabRedacao" WHERE "corretor" = ${nome}
      GROUP BY 1 ORDER BY total DESC LIMIT 5`,
  ]);

  const r = resumo[0];
  if (!r || !r.total) {
    res.status(404).json({ error: 'Professor não encontrado' });
    return;
  }
  // Ordem fixa das faixas de nota (preenche com 0 as faixas sem redações).
  const ordem = ['0-399', '400-599', '600-799', '800-999', '1000'];
  res.json({
    corretor: nome,
    ...r,
    faixas: ordem.map((f) => ({ faixa: f, total: faixas.find((x) => x.faixa === f)?.total ?? 0 })),
    porGre,
    escolasTop: escolas,
  });
});

// Resumo de uma GRE: total de redações e lista dos corretores dela.
router.get('/gre/:gre/corretores', async (req: AuthRequest, res: Response): Promise<void> => {
  const gre = intParam(req.params.gre);
  if (gre === undefined) {
    res.status(400).json({ error: 'GRE inválida' });
    return;
  }
  const [resumo, corretores] = await Promise.all([
    prisma.$queryRaw<{ total: number; ia: number; somenteIa: number; professor: number }[]>`
      SELECT COUNT(*)::int AS total,
             COUNT(*)::int AS ia,
             COUNT(*) FILTER (WHERE "correcao" = 'IA')::int AS "somenteIa",
             COUNT(*) FILTER (WHERE "correcao" = 'PROFESSOR')::int AS professor
      FROM "LabRedacao" WHERE "gre" = ${gre}`,
    prisma.$queryRaw<{ corretor: string; total: number; media: number }[]>`
      SELECT "corretor", COUNT(*)::int AS total, AVG("notaProfessor")::float AS media
      FROM "LabRedacao" WHERE "gre" = ${gre} AND "corretor" IS NOT NULL
      GROUP BY "corretor" ORDER BY total DESC, "corretor"`,
  ]);
  res.json({ gre, ...resumo[0], corretores });
});

// Estatísticas do painel (podem ser filtradas por GRE): totais, média, média por competência (C1 a C5),
// redações por faixa de nota, GREs, corretores mais ativos e escolas com melhor média (mín. 20 redações).
router.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  const gre = intParam(req.query.gre);
  const where = gre !== undefined ? Prisma.sql`WHERE "gre" = ${gre}` : Prisma.empty;
  const andWhere = gre !== undefined ? Prisma.sql`AND "gre" = ${gre}` : Prisma.empty;

  const [resumo, faixas, porGre, corretores, escolas] = await Promise.all([
    prisma.$queryRaw<Record<string, number | null>[]>`
      SELECT COUNT(*)::int AS total,
             COUNT(DISTINCT "aluno")::int AS alunos,
             COUNT(DISTINCT "escolaMatricula")::int AS escolas,
             COUNT(*)::int AS ia,
             COUNT(*) FILTER (WHERE "correcao" = 'IA')::int AS "somenteIa",
             COUNT(*) FILTER (WHERE "correcao" = 'PROFESSOR')::int AS professor,
             AVG("notaFinal")::float AS "mediaFinal",
             AVG("c1Nota")::float AS c1, AVG("c2Nota")::float AS c2, AVG("c3Nota")::float AS c3,
             AVG("c4Nota")::float AS c4, AVG("c5Nota")::float AS c5
      FROM "LabRedacao" ${where}`,
    prisma.$queryRaw<{ faixa: string; total: number }[]>`
      SELECT CASE WHEN "notaFinal" < 400 THEN '0-399'
                  WHEN "notaFinal" < 600 THEN '400-599'
                  WHEN "notaFinal" < 800 THEN '600-799'
                  WHEN "notaFinal" < 1000 THEN '800-999'
                  ELSE '1000' END AS faixa,
             COUNT(*)::int AS total
      FROM "LabRedacao" ${where} GROUP BY 1`,
    prisma.$queryRaw<{ gre: number; total: number; media: number }[]>`
      SELECT "gre", COUNT(*)::int AS total, AVG("notaFinal")::float AS media
      FROM "LabRedacao" WHERE "gre" IS NOT NULL GROUP BY "gre" ORDER BY media DESC`,
    prisma.$queryRaw<{ corretor: string; total: number; media: number }[]>`
      SELECT "corretor", COUNT(*)::int AS total, AVG("notaProfessor")::float AS media
      FROM "LabRedacao" WHERE "corretor" IS NOT NULL ${andWhere}
      GROUP BY "corretor" ORDER BY total DESC LIMIT 10`,
    prisma.$queryRaw<{ escola: string; gre: number | null; total: number; media: number }[]>`
      SELECT COALESCE("escolaSede", "escolaMatricula") AS escola, MAX("gre") AS gre,
             COUNT(*)::int AS total, AVG("notaFinal")::float AS media
      FROM "LabRedacao" ${where} GROUP BY 1 HAVING COUNT(*) >= 20 ORDER BY media DESC LIMIT 10`,
  ]);

  const r = resumo[0];
  const ordem = ['0-399', '400-599', '600-799', '800-999', '1000'];
  res.json({
    total: r.total,
    alunos: r.alunos,
    escolas: r.escolas,
    ia: r.ia,
    somenteIa: r.somenteIa,
    professor: r.professor,
    mediaFinal: r.mediaFinal,
    competencias: [r.c1, r.c2, r.c3, r.c4, r.c5],
    faixas: ordem.map((f) => ({ faixa: f, total: faixas.find((x) => x.faixa === f)?.total ?? 0 })),
    porGre,
    corretores,
    escolasTop: escolas,
  });
});

// ── IMPORTAR RELATÓRIO (só MASTER) ───────────────────────────────────────────────────────────────
// O relatório da plataforma traz uma linha por redação. A MESCLA funciona assim:
//  • a redação é reconhecida pelo aluno (sem diferenciar maiúsculas/acentos) + dia do envio;
//  • já existe → recebe as notas e textos do relatório; corretor, município e escola que já estavam no sistema ficam;
//  • não existe → é criada (o município é deduzido pelo nome da escola, a partir das redações que já têm município);
//  • redações que estão só no sistema nunca são apagadas.
// Quando um mesmo aluno tem mais de uma redação no mesmo dia, elas são emparelhadas pela nota da IA e, depois, pela ordem.
// A tela envia o arquivo em lotes que nunca separam o mesmo aluno + dia, e pode primeiro só SIMULAR (simular: true).
const nota = (max: number) => z.number().int().min(0).max(max);
const texto = z.string().trim().nullable();
const importRow = z.object({
  aluno: z.string().trim().min(1),
  envio: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/), // horário de Brasília, sem fuso
  correcao: z.enum(['IA', 'PROFESSOR']),
  gre: z.number().int().min(1).max(30).nullable(),
  instituicao: texto,
  titulo: texto,
  turma: texto,
  notaProfessor: nota(1000), notaIa: nota(1000), notaFinal: nota(1000),
  c1Nota: nota(200), c2Nota: nota(200), c3Nota: nota(200), c4Nota: nota(200), c5Nota: nota(200),
  c1Explicacao: texto, c2Explicacao: texto, c3Explicacao: texto, c4Explicacao: texto, c5Explicacao: texto,
});
const importSchema = z.object({ simular: z.boolean().default(false), rows: z.array(importRow).min(1).max(1500) });

// REGRA DA NOTA FINAL: é a média entre a nota do professor e a da IA. Quando só a IA corrigiu, o professor conta como zero,
// então a nota final é a nota da IA ÷ 2 (isso é proposital: mostra o efeito da falta de correção do professor).
// O relatório da plataforma traz a nota da IA como final nesses casos; aqui vale a regra do sistema.
const notaFinalDe = (n: Pick<z.infer<typeof importRow>, 'correcao' | 'notaIa' | 'notaFinal'>) =>
  n.correcao === 'IA' ? Math.round(n.notaIa / 2) : n.notaFinal;

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const chaveRedacao = (aluno: string, dia: string) => `${semAcento(aluno)}|${dia}`;
const PEQUENAS = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E']);
// "CETI JOAO DE DEUS CARVALHO" → "Ceti Joao De Deus Carvalho" (mesmo padrão dos nomes que já estão no sistema)
const tituloCase = (s: string) => s.toLowerCase().replace(/\S+/g, (w) => (PEQUENAS.has(w.toUpperCase()) ? w : w[0].toUpperCase() + w.slice(1)));

router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Relatório inválido: confira as colunas e os valores das linhas' });
    return;
  }
  const { simular, rows } = parsed.data;

  // Redações que já existem (só as colunas leves) e o município de cada escola conhecida.
  const existentes = await prisma.labRedacao.findMany({
    select: { id: true, aluno: true, envio: true, correcao: true, notaIa: true, notaFinal: true, notaProfessor: true, c1Nota: true, c2Nota: true, c3Nota: true, c4Nota: true, c5Nota: true, titulo: true, turma: true, gre: true, escolaMatricula: true, escolaSede: true, municipio: true, corretor: true },
  });
  type Existente = (typeof existentes)[number];
  const porChave = new Map<string, Existente[]>();
  const escolas = new Map<string, { nome: string; municipio: string | null }>();
  for (const e of existentes) {
    const k = chaveRedacao(e.aluno, e.envio.toISOString().slice(0, 10));
    porChave.set(k, [...(porChave.get(k) ?? []), e]);
    for (const nome of [e.escolaSede, e.escolaMatricula]) {
      if (!nome) continue;
      const atual = escolas.get(semAcento(nome));
      if (!atual || (!atual.municipio && e.municipio)) escolas.set(semAcento(nome), { nome, municipio: e.municipio });
    }
  }

  // Reserva: município da escola no cadastro de escolas do sistema (para escolas que ainda não têm redação com município).
  // O nome do município segue a grafia que já existe nas redações ("PARNAIBA" no cadastro → "Parnaíba").
  const grafiaMunicipio = new Map<string, string>();
  for (const e of existentes) if (e.municipio && !e.municipio.includes(',')) grafiaMunicipio.set(semAcento(e.municipio), e.municipio);
  const municipioCadastro = new Map<string, string>();
  for (const sc of await prisma.school.findMany({ select: { name: true, municipio: true } })) {
    const m = sc.municipio.trim();
    if (m) municipioCadastro.set(semAcento(sc.name), grafiaMunicipio.get(semAcento(m)) ?? tituloCase(m));
  }
  const municipioDe = (instituicao: string | null) =>
    (instituicao ? escolas.get(semAcento(instituicao))?.municipio ?? municipioCadastro.get(semAcento(instituicao)) : undefined) ?? null;

  const grupos = new Map<string, typeof rows>();
  for (const r of rows) grupos.set(chaveRedacao(r.aluno, r.envio.slice(0, 10)), [...(grupos.get(chaveRedacao(r.aluno, r.envio.slice(0, 10))) ?? []), r]);

  const result = { criados: 0, atualizados: 0, iguais: 0, semMunicipio: 0, notaFinalCorrigida: 0, correcaoMudou: 0, erros: [] as string[] };
  const criar: Prisma.LabRedacaoCreateManyInput[] = [];
  const atualizar: { id: string; data: Prisma.LabRedacaoUpdateInput }[] = [];

  for (const [chave, novas] of grupos) {
    const antigas = [...(porChave.get(chave) ?? [])];
    novas.sort((a, b) => a.envio.localeCompare(b.envio));
    const pares: [(typeof rows)[number], Existente | null][] = novas.map((n) => [n, null]);
    // 1º idêntica (correção, notas e horário); 2º mesma correção + nota da IA; 3º o que sobrar, na ordem.
    const regras: ((a: Existente, n: (typeof rows)[number]) => boolean)[] = [
      (a, n) => a.correcao === n.correcao && a.notaIa === n.notaIa && a.notaProfessor === n.notaProfessor && a.envio.toISOString().slice(0, 16) === n.envio,
      (a, n) => a.correcao === n.correcao && a.notaIa === n.notaIa,
    ];
    for (const regra of regras) {
      for (const par of pares) {
        if (par[1]) continue;
        const i = antigas.findIndex((a) => regra(a, par[0]));
        if (i >= 0) par[1] = antigas.splice(i, 1)[0];
      }
    }
    for (const par of pares) if (!par[1] && antigas.length) par[1] = antigas.shift()!;

    for (const [n, e] of pares) {
      const escola = n.instituicao ? escolas.get(semAcento(n.instituicao)) : undefined;
      const nomeEscola = escola?.nome ?? (n.instituicao ? tituloCase(n.instituicao) : null);
      const comuns = {
        envio: new Date(`${n.envio}:00.000Z`), correcao: n.correcao, notaProfessor: n.notaProfessor, notaIa: n.notaIa, notaFinal: notaFinalDe(n),
        c1Nota: n.c1Nota, c2Nota: n.c2Nota, c3Nota: n.c3Nota, c4Nota: n.c4Nota, c5Nota: n.c5Nota,
        c1Explicacao: n.c1Explicacao, c2Explicacao: n.c2Explicacao, c3Explicacao: n.c3Explicacao, c4Explicacao: n.c4Explicacao, c5Explicacao: n.c5Explicacao,
        titulo: n.titulo, turma: n.turma,
      };
      const municipio = municipioDe(n.instituicao);
      if (!e) {
        if (!municipio) result.semMunicipio++;
        criar.push({ aluno: n.aluno, ...comuns, gre: n.gre, escolaMatricula: nomeEscola, escolaSede: nomeEscola, municipio, corretor: null });
        result.criados++;
        continue;
      }
      // Já existe: só grava se algo mudou (nota, correção, tema, turma) ou se dá para completar GRE/escola/município.
      const completar = {
        ...(e.gre === null && n.gre !== null ? { gre: n.gre } : {}),
        ...(!e.escolaMatricula && nomeEscola ? { escolaMatricula: nomeEscola } : {}),
        ...(!e.escolaSede && nomeEscola ? { escolaSede: nomeEscola } : {}),
        ...(!e.municipio && municipio ? { municipio } : {}),
      };
      const mudou = e.correcao !== n.correcao || e.notaProfessor !== n.notaProfessor || e.notaIa !== n.notaIa || e.notaFinal !== notaFinalDe(n)
        || e.c1Nota !== n.c1Nota || e.c2Nota !== n.c2Nota || e.c3Nota !== n.c3Nota || e.c4Nota !== n.c4Nota || e.c5Nota !== n.c5Nota
        || e.titulo !== n.titulo || e.turma !== n.turma;
      if (!mudou && Object.keys(completar).length === 0) { result.iguais++; continue; }
      if (e.notaFinal !== notaFinalDe(n)) result.notaFinalCorrigida++;
      if (e.correcao !== n.correcao) result.correcaoMudou++;
      // Corrigida só por IA não tem corretor; se virou IA, o nome do professor antigo sai.
      atualizar.push({ id: e.id, data: { ...comuns, ...completar, ...(n.correcao === 'IA' ? { corretor: null } : {}) } });
      result.atualizados++;
    }
  }

  if (!simular) {
    try {
      if (criar.length) await prisma.labRedacao.createMany({ data: criar });
      for (let i = 0; i < atualizar.length; i += 200) {
        await prisma.$transaction(atualizar.slice(i, i + 200).map((u) => prisma.labRedacao.update({ where: { id: u.id }, data: u.data })));
      }
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Erro ao gravar as redações deste lote. Tente de novo; o que já foi gravado não é duplicado.' });
      return;
    }
  }
  res.json(result);
});

export default router;
