// ROTAS DO MÓDULO GESTÃO ESCOLAR (histórico dos gestores das escolas, 2023 a 2026)
//   GET /api/gestao-escolar/registros              -> todos os registros (nome, escola, ano, função...), SEM CPF nem matrícula
//   GET /api/gestao-escolar/registros/:id/pessoal  -> CPF e matrícula de um registro (só MASTER)
// O módulo é só de consulta: os dados entram pela importação das planilhas (prisma/importar-gestao-escolar.ts).
// As mudanças de gestor são calculadas na tela, comparando o diretor de cada escola de um ano para o outro.
//
import { Router, Response } from 'express';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, masterOnly, AuthRequest } from '../../../core/middleware/auth';

const router = Router();
router.use(authMiddleware);

// LISTAR todos os registros (cerca de 4 mil), do ano mais antigo para o mais novo.
router.get('/registros', async (_req: AuthRequest, res: Response): Promise<void> => {
  const registros = await prisma.gestaoEscolar.findMany({
    orderBy: [{ gre: 'asc' }, { municipio: 'asc' }, { escola: 'asc' }, { ano: 'asc' }],
  });
  res.json(registros);
});

// DADOS PESSOAIS de um registro: só o administrador MASTER pode ver.
router.get('/registros/:id/pessoal', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const pessoal = await prisma.gestaoEscolarPessoal.findUnique({ where: { gestaoId: req.params.id } });
  res.json({ cpf: pessoal?.cpf ?? null, matricula: pessoal?.matricula ?? null });
});

export default router;
