// Recarrega o módulo de Monitoramento de Kits a partir da planilha "ARQUIVO ACOMPANHAMENTO DE
// DADOS DAS GRES" (aba INFORMAÇÕES GERAIS + diretor da aba INFORMAÇÕES DE CONTATO), já convertida
// para data/kits-gres.json.
//   1. APAGA todos os kits (equipamentos, fotos e transferências) e as escolas sem grêmio/UPES
//      vinculados (as escolas ligadas a grêmios/UPES são mantidas e atualizadas);
//   2. cria/atualiza as escolas da planilha (chave: INEP + nome);
//   3. cria os Kits de Mediação de cada escola pela coluna QTD DE KITS SUPERVISORES DE GRES/ SEDUC
//      (a coluna da planilha Oros não é usada).
//      Nas escolas com SALA MODELO = SIM, um dos kits da escola é do modelo Kit Sala Modelo (faz parte do
//      total, não é um kit a mais). SALA MODERNIZADA (SÓ TV) não vira kit (continua no JSON como tv).
// Rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-kits-gres.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { municipioOficial } from './lib/municipios';
import { acharEscola, colapsarDuplicadas } from './lib/escolas';

// ATENÇÃO: este script APAGA todos os kits e escolas sem vínculo antes de recarregar.
const prisma = new PrismaClient();

interface Row {
  gre: string;
  municipio: string;
  inep: string;
  nome: string;
  lat: number;
  lng: number;
  mediacao: number;
  salaModelo: number; // não vira kit (ver cabeçalho)
  tv: number; // não vira kit (ver cabeçalho)
  diretor: string | null;
  telefone: string | null;
}

async function main() {
  const rows: Row[] = colapsarDuplicadas(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'kits-gres.json'), 'utf8')) as Row[]);

  const modelo = await prisma.kitModel.findUniqueOrThrow({ where: { name: 'Kit de Mediação' }, include: { equipment: true } });
  const modeloSala = await prisma.kitModel.findUniqueOrThrow({ where: { name: 'Kit Sala Modelo' }, include: { equipment: true } });

  // 1. Apaga os kits atuais e as escolas que não estão ligadas a outros módulos
  const photos = await prisma.kitPhoto.findMany({ select: { filename: true } });
  await prisma.$transaction([
    prisma.transferRecord.deleteMany(),
    prisma.equipment.deleteMany({ where: { kitId: { not: null } } }),
    prisma.kitPhoto.deleteMany(),
    prisma.kit.deleteMany(),
  ]);
  photos.forEach((p) => fs.unlink(path.join(process.cwd(), 'uploads', 'kits', p.filename), () => {}));
  const removidas = await prisma.school.deleteMany({ where: { gremio: null, upesLocais: { none: {} } } });
  console.log(`Kits apagados; ${removidas.count} escolas sem vínculo removidas`);

  // 2. Escolas
  const existentes = await prisma.school.findMany();
  let criadas = 0;
  let atualizadas = 0;
  const schoolIds: string[] = [];

  for (const r of rows) {
    const found = acharEscola(existentes, r.inep, r.nome);
    const dados = {
      gre: r.gre,
      municipio: municipioOficial(r.municipio),
      ...(r.lat !== 0 || r.lng !== 0 ? { lat: r.lat, lng: r.lng } : {}),
      ...(r.diretor ? { principalName: r.diretor } : {}),
      ...(r.telefone ? { principalPhone: r.telefone } : {}),
    };
    if (found) {
      await prisma.school.update({ where: { id: found.id }, data: dados });
      schoolIds.push(found.id);
      atualizadas++;
    } else {
      const s = await prisma.school.create({
        data: { inep: r.inep, name: r.nome, lat: 0, lng: 0, principalName: '', principalPhone: '', ...dados },
      });
      schoolIds.push(s.id);
      criadas++;
    }
  }
  console.log(`Escolas: ${criadas} criadas, ${atualizadas} atualizadas`);

  // 3. Kits
  let counter = 0;
  let salas = 0;
  let semKitParaSala = 0;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].salaModelo > 0 && rows[i].mediacao === 0) semKitParaSala++;
    for (let k = 0; k < rows[i].mediacao; k++) {
      counter++;
      const m = k === 0 && rows[i].salaModelo > 0 ? modeloSala : modelo;
      if (m === modeloSala) salas++;
      await prisma.kit.create({
        data: {
          code: `K${String(counter).padStart(3, '0')}`,
          kitModelId: m.id,
          schoolId: schoolIds[i],
          equipment: {
            create: m.equipment.map(({ name, quantity, notes }) => ({ name, quantity, notes: notes ?? undefined })),
          },
        },
      });
    }
  }
  console.log(`Kits criados: ${counter} (${salas} do modelo Sala Modelo, ${counter - salas} de Mediação); ${semKitParaSala} escolas com Sala Modelo = SIM não têm kit na coluna do supervisor`);
}

main().finally(() => prisma.$disconnect());
