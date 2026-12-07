// Importa os grêmios da planilha "GRÊMIOS ESTUDANTIS - 2026.xlsx" (já convertida para
// data/gremios-estudantis.json): escola (criada se o INEP ainda não existir), grêmio,
// mandato com a ata/vigência e o presidente atual.
// Idempotente para as escolas da planilha: recria o grêmio (e mandatos) dessas escolas —
// rodar só em ambiente de desenvolvimento.
//   DATABASE_URL=... npx ts-node prisma/seed-gremios-estudantis.ts
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { municipioOficial } from './lib/municipios';
import { acharEscola } from './lib/escolas';

const prisma = new PrismaClient();

// Formato de cada linha do JSON (escola, grêmio, ata, vigência e presidente).
interface Row {
  inep: string;
  escola: string;
  gre: string;
  municipio: string;
  localizacao: string;
  oferta: string;
  estatutoUrl: string | null;
  ataUrl: string | null;
  dataPosse: string | null;
  dataVigencia: string | null;
  vigenciaTexto: string | null;
  presidente: string | null;
  contato: string | null;
  status: 'ATIVO' | 'EM_ATUALIZACAO' | 'INATIVO';
  observacao: string | null;
}

const toDate = (v: string | null) => (v ? new Date(`${v}T12:00:00.000Z`) : null);

// Para cada linha: acha (ou cria) a escola, recria o grêmio e, se houver dados, o mandato com o presidente.
async function main() {
  const rows: Row[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'gremios-estudantis.json'), 'utf8'));
  let escolasCriadas = 0;

  for (const r of rows) {
    // Escolas-anexo compartilham INEP: a chave real é (inep, nome)
    // INEP identifica a escola: só repete em ANEXO (ver lib/escolas.ts)
    let school = acharEscola(await prisma.school.findMany({ where: { inep: r.inep } }), r.inep, r.escola) ?? null;
    if (!school) {
      // Sem coordenada/diretor na planilha: lat/lng 0,0 = "localização a preencher" (como na importação de escolas)
      school = await prisma.school.create({
        data: { inep: r.inep, name: r.escola, gre: r.gre, municipio: municipioOficial(r.municipio), lat: 0, lng: 0, principalName: '', principalPhone: '' },
      });
      escolasCriadas++;
    }

    await prisma.gremio.deleteMany({ where: { schoolId: school.id } });
    const temMandato = r.ataUrl || r.dataPosse || r.dataVigencia || r.vigenciaTexto || r.presidente;
    await prisma.gremio.create({
      data: {
        schoolId: school.id,
        estatutoUrl: r.estatutoUrl,
        oferta: r.oferta || null,
        localizacao: r.localizacao || null,
        status: r.status,
        observacao: r.observacao,
        mandatos: temMandato
          ? {
              create: {
                dataPosse: toDate(r.dataPosse),
                dataVigencia: toDate(r.dataVigencia),
                vigenciaTexto: r.vigenciaTexto,
                ataPosseUrl: r.ataUrl,
                membros: r.presidente ? { create: { nome: r.presidente, cargo: 'PRESIDENTE', contato: r.contato } } : undefined,
              },
            }
          : undefined,
      },
    });
  }
  console.log(`${rows.length} grêmios importados (${escolasCriadas} escolas novas criadas)`);
}

main().finally(() => prisma.$disconnect());
