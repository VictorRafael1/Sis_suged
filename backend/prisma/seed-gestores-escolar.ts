// SEED DO MÓDULO GESTORES ESCOLAR (DADOS FICTÍCIOS): lê data/gestores-escolar.json e recria a tabela.
// Rode (dentro da pasta backend):  npx ts-node prisma/seed-gestores-escolar.ts
//
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  const rows = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'gestores-escolar.json'), 'utf8'));
  await prisma.gestorEscolar.deleteMany();
  await prisma.gestorEscolar.createMany({ data: rows });
  console.log(`${rows.length} gestores (fictícios) importados`);
}

main().finally(() => prisma.$disconnect());
