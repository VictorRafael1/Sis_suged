// Importa as ações da planilha PRÉ-ENEM.xlsx (já convertida para data/pre-enem.json).
// Idempotente: apaga e recria todas as ações — rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-pre-enem.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface Row {
  tipo: string;
  data: string | null;
  gre: string | null;
  municipio: string | null;
  alunosPresenciais: number | null;
  dados: Record<string, unknown>;
}

// Apaga as ações atuais e grava as do arquivo JSON.
async function main() {
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'pre-enem.json'), 'utf8'));
  await prisma.preEnemAcao.deleteMany();
  await prisma.preEnemAcao.createMany({
    data: rows.map((r) => ({ ...r, data: r.data ? new Date(r.data) : null, dados: r.dados as object })),
  });
  console.log(`${rows.length} ações do Pré-Enem importadas`);
}

main().finally(() => prisma.$disconnect());
