// ROTAS DE TRANSFERÊNCIAS DE KITS (histórico)
// GET /api/transfers -> lista as últimas 200 transferências, com filtros opcionais.
// (Para REALIZAR uma transferência, veja a rota de kits em kits.ts.)
//
import { Router, Response } from 'express';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
// Exige estar logado.
router.use(authMiddleware);

// Filtros opcionais na URL: kitModelId (modelo), schoolId (escola de origem OU destino),
// dateFrom / dateTo (período).
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { kitModelId, schoolId, dateFrom, dateTo } = req.query;

  // Busca no banco aplicando só os filtros que foram informados, mais recentes primeiro.
  const transfers = await prisma.transferRecord.findMany({
    where: {
      ...(dateFrom || dateTo
        ? {
            transferDate: {
              ...(dateFrom ? { gte: new Date(dateFrom as string) } : {}),
              ...(dateTo ? { lte: new Date(dateTo as string) } : {}),
            },
          }
        : {}),
      ...(kitModelId ? { kit: { kitModelId: kitModelId as string } } : {}),
      ...(schoolId
        ? {
            OR: [
              { fromSchoolId: schoolId as string },
              { toSchoolId: schoolId as string },
            ],
          }
        : {}),
    },
    include: {
      kit: { include: { kitModel: true } },
    },
    orderBy: { transferDate: 'desc' },
    take: 200,
  });

  // O registro guarda apenas o ID das escolas; aqui buscamos os nomes para exibir.
  // Enrich with school names
  const schoolIds = [
    ...new Set(transfers.flatMap((t) => [t.fromSchoolId, t.toSchoolId])),
  ];
  const schools = await prisma.school.findMany({
    where: { id: { in: schoolIds } },
    select: { id: true, name: true },
  });
  const schoolMap = Object.fromEntries(schools.map((s) => [s.id, s.name]));

  // Junta tudo; se a escola foi apagada, mostra "Escola removida".
  const enriched = transfers.map((t) => ({
    ...t,
    fromSchoolName: schoolMap[t.fromSchoolId] ?? 'Escola removida',
    toSchoolName: schoolMap[t.toSchoolId] ?? 'Escola removida',
  }));

  res.json(enriched);
});

export default router;
