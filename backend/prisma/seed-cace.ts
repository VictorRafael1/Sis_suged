// Importa os conselhos escolares da planilha "BANCO DE DADOS - CONSELHOS ESCOLARES.xlsx"
// (já convertida para data/cace.json). Idempotente: apaga e recria todos os conselhos —
// rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-cace.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// ATENÇÃO: este script APAGA todos os conselhos e recria a partir de data/cace.json.
const prisma = new PrismaClient();

// Formato de cada linha do arquivo JSON.
interface Row {
  inep: string;
  territorio: string | null;
  gre: string | null;
  municipio: string | null;
  entidade: string;
  assinatura: string | null;
  tesoureiro: string | null;
  ata: string | null;
  calendario: string | null;
  estudantes: number | null;
  conselheiros: number | null;
  adequacao: string | null;
  vigenciaFim: string | null;
  observacao: string | null;
}

// 1) lê o JSON; 2) apaga os conselhos atuais; 3) grava os novos.
async function main() {
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'cace.json'), 'utf8'));
  await prisma.caceConselho.deleteMany();
  await prisma.caceConselho.createMany({
    data: rows.map((r) => ({ ...r, vigenciaFim: r.vigenciaFim ? new Date(r.vigenciaFim) : null })),
  });
  console.log(`${rows.length} conselhos escolares importados`);
}

main().finally(() => prisma.$disconnect());
