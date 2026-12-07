// LEITURA DA PLANILHA DA UAPI: descobre colunas pelo nome do cabeçalho, reconhece o município (corrige
// pequenas variações de grafia e remove "Zona Norte" etc.), busca as coordenadas em constants/uapiCoords.ts,
// sugere curso/grau/etapa a partir do título e do nome do arquivo, e gera avisos por linha.
//
import * as XLSX from 'xlsx';
import { stripAccents } from './utils';
import { MUNICIPIOS_PI } from '@/core/constants/municipiosPI';
import { UAPI_COORDS } from './constants/uapiCoords';
import { UapiImportRow } from './types';

const norm = (s: unknown) =>
  stripAccents(String(s ?? '')).toUpperCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
const text = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();

// Municípios oficiais do Piauí (nome padronizado -> nome oficial).
const OFICIAIS = new Map(MUNICIPIOS_PI.map((m) => [norm(m), m]));

// Distância de edição entre dois textos (quantas letras trocar), usada para corrigir erros de 1 letra.
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export interface MunicipioResolvido {
  oficial: string | null;
  ajustado: boolean; // o nome da planilha não era exatamente o oficial
  coords: [number, number] | null;
}

// "Teresina - Zona Norte" → Teresina; "Cabeceiras" → "Cabeceiras do Piauí"; erros de 1 letra são corrigidos
// Descobre o município oficial e as coordenadas a partir do texto da planilha.
export function resolveMunicipio(raw: string): MunicipioResolvido {
  const key = norm(raw);
  const base = key.replace(/ - (CENTRO|ZONA [A-Z ]+)$/, '');
  let oficial =
    OFICIAIS.get(base) ??
    OFICIAIS.get(base.replace(/ D([OAE]) PI$/, ' D$1 PIAUI')) ??
    OFICIAIS.get(`${base} DO PIAUI`) ??
    null;
  if (!oficial) {
    const near = [...OFICIAIS.entries()].filter(([k]) => distance(base, k) <= 1);
    if (near.length === 1) oficial = near[0][1];
  }
  const coords = UAPI_COORDS[key] ?? (oficial ? UAPI_COORDS[norm(oficial)] : undefined) ?? null;
  return { oficial, ajustado: !!oficial && norm(oficial) !== base, coords };
}

export interface UapiLinhaPreview extends UapiImportRow {
  linha: number;
  avisos: string[];
}

// Tira da linha da prévia o que é só da tela (linha e avisos), deixando o local que vai para o servidor.
export const paraEnvio = ({ nome, municipio, territorio, gre, endereco, lat, lng, kitsInformados, observacao }: UapiLinhaPreview): UapiImportRow =>
  ({ nome, municipio, territorio, gre, endereco, lat, lng, kitsInformados, observacao });

export interface UapiPlanilha {
  titulo: string;
  cursoSugerido: string;
  grauSugerido: string;
  etapaSugerida: string;
  rows: UapiLinhaPreview[];
}

const CABECALHO_INSTITUCIONAL = /^(SECRETARIA|SUPERINTEND|UNIDADE DE|UNIVERSIDADE|ORDEM)/;

// Siglas usadas no nome do arquivo ("Polos UAPI - Novas Ofertas - TSI.xls"), para quando o título da planilha não traz o curso.
const CURSOS_POR_SIGLA: { sigla: RegExp; curso: string; grau: string }[] = [
  { sigla: /\bTSI\b/i, curso: 'SISTEMA PARA INTERNET', grau: 'TECNÓLOGO' },
  { sigla: /\bTER\b/i, curso: 'ENERGIAS RENOVÁVEIS', grau: '' },
];

// Sugere grau e curso a partir do título (ex.: "BACHARELADO EM X"; se o título não tiver o curso, pela sigla no nome do
// arquivo) e a etapa pelo nome do arquivo.
function sugerir(titulo: string, arquivo: string) {
  const novas = /^NOVAS OFERTAS/i.test(titulo);
  const t = titulo.replace(/^NOVAS OFERTAS UAPI\s*(-\s*)?/i, '').trim();
  let grau = '';
  let curso = t;
  const grad = /^(BACHARELADO|LICENCIATURA)\s+EM\s+(.*)$/i.exec(t);
  const tec = /^TECN[ÓO]LOGO(?:\s+SUPERIOR)?\s+EM\s+(.*)$/i.exec(t);
  if (grad) { grau = grad[1].toUpperCase(); curso = grad[2]; }
  else if (tec) { grau = 'TECNÓLOGO'; curso = tec[1]; }
  else if (!t) {
    const porSigla = CURSOS_POR_SIGLA.find((c) => c.sigla.test(arquivo));
    if (porSigla) { curso = porSigla.curso; grau = porSigla.grau; }
  }
  const etapaArq = /etapa\s*(\d+)/i.exec(arquivo);
  return {
    cursoSugerido: curso.toUpperCase(),
    grauSugerido: grau,
    etapaSugerida: etapaArq ? `Etapa ${etapaArq[1]}` : novas ? 'Novas Ofertas' : '',
  };
}

// As três planilhas têm colunas em posições diferentes: as colunas são localizadas pelo nome do cabeçalho.
// Interpreta a planilha inteira e devolve prévia, avisos e sugestões.
export function parseUapiSheet(ws: XLSX.WorkSheet, arquivo: string): UapiPlanilha {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;

  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c) === 'MUNICIPIO'));
  if (headerIdx < 0) throw new Error('Cabeçalho não encontrado: a planilha precisa ter a coluna "MUNICÍPIO"');
  const headers = grid[headerIdx].map(norm);
  const col = (...names: string[]) => headers.findIndex((h) => names.some((n) => h.startsWith(n)));
  const c = {
    territorio: col('TERRITORIO'),
    municipio: col('MUNICIPIO'),
    gre: headers.findIndex((h) => h === 'GRE'),
    endereco: col('ENDERECO'),
    kits: col('TOTAL KITS', 'KITS'),
    obs: col('OBSERVACAO'),
  };
  if (c.endereco < 0) throw new Error('Coluna "ENDEREÇO" não encontrada na planilha');

  const titulo = grid
    .slice(0, headerIdx)
    .flat()
    .map(text)
    .find((t) => t && !CABECALHO_INSTITUCIONAL.test(norm(t))) ?? '';

  const rows: UapiLinhaPreview[] = [];
  let territorio = '';
  grid.slice(headerIdx + 1).forEach((r, i) => {
    const municipioRaw = text(r[c.municipio]);
    if (!municipioRaw) return; // linhas em branco entre os registros
    const linha = firstRow + headerIdx + i + 2;
    const terr = c.territorio >= 0 ? text(r[c.territorio]) : '';
    if (terr) territorio = terr; // território só vem preenchido na 1ª linha de cada grupo (células mescladas)

    const gre = c.gre >= 0 ? text(r[c.gre]) : '';
    const res = resolveMunicipio(municipioRaw);
    const kitsRaw = c.kits >= 0 ? Number(r[c.kits]) : NaN;
    const avisos: string[] = [];
    if (!res.oficial) avisos.push('município não reconhecido');
    else if (res.ajustado) avisos.push(`"${municipioRaw}" padronizado para "${res.oficial}"`);
    if (!gre) avisos.push('sem GRE');
    if (!res.coords) avisos.push('sem coordenadas (não aparece no mapa)');

    // O nome do local usa o nome oficial (senão "Ribeira do PI" e "Ribeira do Piauí" virariam dois locais);
    // divisões internas, como "Teresina - Zona Sul", são preservadas.
    const zona = / - (Centro|Zona [A-Za-zÀ-ú ]+)$/i.exec(municipioRaw);
    const nome = res.oficial ? `${res.oficial}${zona ? ` - ${zona[1]}` : ''}` : municipioRaw;
    rows.push({
      linha,
      avisos,
      nome,
      municipio: res.oficial ?? municipioRaw,
      territorio,
      gre,
      endereco: text(r[c.endereco]),
      lat: res.coords?.[0] ?? null,
      lng: res.coords?.[1] ?? null,
      kitsInformados: Number.isInteger(kitsRaw) && kitsRaw >= 0 ? kitsRaw : null,
      observacao: c.obs >= 0 ? text(r[c.obs]) || null : null,
    });
  });

  if (rows.length === 0) throw new Error('Nenhum município encontrado na planilha');
  const dup = rows.map((r) => r.nome).filter((n, i, a) => a.indexOf(n) !== i);
  if (dup.length) throw new Error(`Municípios repetidos na planilha: ${[...new Set(dup)].join(', ')}`);
  return { titulo, ...sugerir(titulo, arquivo), rows };
}
