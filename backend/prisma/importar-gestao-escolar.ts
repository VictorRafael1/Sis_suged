// Importa o histórico de gestores (2023-2026) gerado por data/convert_gestao_escolar.py.
// Idempotente: apaga todos os registros do módulo e recria a partir dos JSON.
//   DATABASE_URL=... npx ts-node prisma/importar-gestao-escolar.ts
// O arquivo gestao-escolar-pessoal.json (CPF e matrícula) é opcional e nunca vai para o Git;
// sem ele, o módulo funciona normalmente, só não mostra esses dados ao MASTER.
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';

// ATENÇÃO: este script APAGA todos os registros de GestaoEscolar (e, em cascata, os dados pessoais).
const prisma = new PrismaClient();

interface Row {
  chave: string;
  ano: number;
  referencia: string | null;
  inep: string | null;
  gre: string;
  municipio: string | null;
  escola: string;
  funcao: string;
  nome: string;
  portaria: string | null;
  observacao: string | null;
  contato: string | null;
  email: string | null;
}

// 1) lê os JSON; 2) apaga o que existe; 3) grava os registros e depois os dados pessoais.
async function main() {
  const dir = path.join(__dirname, 'data');
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(dir, 'gestao-escolar.json'), 'utf-8'));
  const arquivoPessoal = path.join(dir, 'gestao-escolar-pessoal.json');
  const pessoal: Record<string, { cpf: string | null; matricula: string | null }> = fs.existsSync(arquivoPessoal)
    ? JSON.parse(fs.readFileSync(arquivoPessoal, 'utf-8'))
    : {};

  const ids = new Map(rows.map((r) => [r.chave, randomUUID()]));
  await prisma.gestaoEscolar.deleteMany();
  await prisma.gestaoEscolar.createMany({
    data: rows.map(({ chave, ...r }) => ({ id: ids.get(chave)!, ...r })),
  });
  const dadosPessoais = Object.entries(pessoal)
    .filter(([chave]) => ids.has(chave))
    .map(([chave, p]) => ({ gestaoId: ids.get(chave)!, cpf: p.cpf, matricula: p.matricula }));
  if (dadosPessoais.length) await prisma.gestaoEscolarPessoal.createMany({ data: dadosPessoais });

  console.log(`${rows.length} registros importados; ${dadosPessoais.length} com CPF/matrícula (tabela separada).`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
