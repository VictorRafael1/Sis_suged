// Importa os processos de suprimento de fundos da planilha "Processo UAB 2026"
// (já convertida para data/uab-suprimento.json). Idempotente: apaga e recria todos os
// processos (e seus documentos) — rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-uab-suprimento.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

interface Row {
  repasse: number;
  gre: number | null;
  polo: string;
  territorio: string | null;
  coordenador: string | null;
  processo: string | null;
  dataAbertura: string | null;
  dataPagamento: string | null;
  consumo: number;
  servico: number;
  dataLimite: string | null;
  prestacaoContas: string | null;
}

const toDate = (v: string | null) => (v ? new Date(v) : null);

// Apaga os processos atuais e grava os do JSON, calculando o total (consumo + serviço).
async function main() {
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'uab-suprimento.json'), 'utf8'));
  await prisma.uabSuprimento.deleteMany();
  await prisma.uabSuprimento.createMany({
    data: rows.map((r) => ({
      ...r,
      total: r.consumo + r.servico,
      dataAbertura: toDate(r.dataAbertura),
      dataPagamento: toDate(r.dataPagamento),
      dataLimite: toDate(r.dataLimite),
      prestacaoContas: toDate(r.prestacaoContas),
    })),
  });
  console.log(`${rows.length} processos de suprimento de fundos importados`);
}

main().finally(() => prisma.$disconnect());
