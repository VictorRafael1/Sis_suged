// Importa as redações do relatório "Laboratório de Redação.xlsx" (já convertido para data/laboratorio-redacao.json).
// Apaga e recria todas as redações — rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-laboratorio-redacao.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();
// Grava em lotes de 500 redações para não sobrecarregar o banco.
const BATCH = 500;

async function main() {
  const rows: (Record<string, unknown> & { envio: string })[] = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'data', 'laboratorio-redacao.json'), 'utf8')
  );
  await prisma.labRedacao.deleteMany();
  for (let i = 0; i < rows.length; i += BATCH) {
    await prisma.labRedacao.createMany({
      data: rows.slice(i, i + BATCH).map((r) => ({ ...r, envio: new Date(r.envio) })) as never,
    });
  }
  console.log(`${rows.length} redações importadas`);
}

main().finally(() => prisma.$disconnect());
