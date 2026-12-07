// Importa os eventos do PDF "Calendário do Pré-Enem" (já convertido para data/calendario-pre-enem.json).
// Idempotente: apaga e recria TODOS os eventos — apaga também as finalizações/edições feitas no sistema;
// rodar só em ambiente de desenvolvimento ou antes de começar a usar o calendário.
//   python3 prisma/data/convert_calendario_pre_enem.py "<calendario.pdf>" prisma/data/calendario-pre-enem.json
//   DATABASE_URL=... npx ts-node prisma/seed-calendario-pre-enem.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { municipioOficial } from './lib/municipios';

// ATENÇÃO: apaga TODOS os eventos do calendário e recria a partir do JSON.
const prisma = new PrismaClient();

interface Row {
  data: string; dataFim: string | null; tipo: string; titulo: string;
  gres: string[]; municipio: string | null; local: string | null; turno: string | null;
}

// grafias abreviadas do PDF que a lista oficial não reconhece sozinha
const APELIDOS: Record<string, string> = { 'S. RAIMUNDO': 'São Raimundo Nonato', 'SÃO RAIMUNDO': 'São Raimundo Nonato' };
// Grava as datas ao meio-dia (UTC) para o dia não "voltar" por causa de fuso horário.
const noon = (v: string) => new Date(`${v}T12:00:00.000Z`);

async function main() {
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'calendario-pre-enem.json'), 'utf8'));
  await prisma.calendarioPreEnemEvento.deleteMany();
  await prisma.calendarioPreEnemEvento.createMany({
    data: rows.map((r) => ({
      data: noon(r.data),
      dataFim: r.dataFim ? noon(r.dataFim) : null,
      tipo: r.tipo,
      titulo: r.titulo,
      gres: r.gres,
      municipio: r.municipio ? APELIDOS[r.municipio.toUpperCase()] ?? municipioOficial(r.municipio) : null,
      local: r.local,
      turno: r.turno,
    })),
  });
  console.log(`${rows.length} eventos do calendário importados`);
}

main().finally(() => prisma.$disconnect());
