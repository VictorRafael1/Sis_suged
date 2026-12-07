// LEITURA DA PLANILHA DA CACE ("BANCO DE DADOS - CONSELHOS ESCOLARES"): acha o cabeçalho (linha com INEP e ENTIDADE),
// localiza as colunas pelo nome e converte cada linha em um conselho. Aplica as mesmas verificações do relatório de erros
// (prisma/data/convert_cace.py): o que impede a importação (INEP inválido/repetido, entidade em branco) e os avisos de dado.
// A coluna "DIAS EM ATRASO" é ignorada: o sistema recalcula a partir do término da vigência.
//
import * as XLSX from 'xlsx';
import { MUNICIPIOS_PI } from '@/core/constants/municipiosPI';

export interface CaceImportRow {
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

// Categorias de aviso (texto exibido). "bloqueia" = a linha não é importada.
export const CACE_AVISOS = {
  inep_invalido: { texto: 'INEP inválido (não tem 8 dígitos) ou repetido', bloqueia: true },
  sem_entidade: { texto: 'Entidade (nome da escola) em branco', bloqueia: true },
  sem_localizacao: { texto: 'Território, GRE ou município em branco', bloqueia: false },
  municipio_grafia: { texto: 'Município escrito diferente das demais linhas (ajustado)', bloqueia: false },
  municipio_fora: { texto: 'Município que não existe na lista oficial dos 224 do Piauí', bloqueia: false },
  sem_numeros: { texto: 'Sem nº de estudantes ou de conselheiros', bloqueia: false },
  zero_numeros: { texto: 'Estudantes ou conselheiros = 0', bloqueia: false },
  sem_vigencia: { texto: 'Sem término de vigência', bloqueia: false },
  vigencia_vencida: { texto: 'Vigência vencida', bloqueia: false },
  ata_contradicao: { texto: 'Ata "VIGENTE" com vigência vencida, ou "FORA DA VIGÊNCIA" com vigência futura', bloqueia: false },
  nao_informado: { texto: 'Assinatura, Tesoureiro ou Ata "NÃO INFORMADO"/em branco', bloqueia: false },
  sem_calendario: { texto: 'Calendário em branco', bloqueia: false },
  adequado_duvida: { texto: 'Marcado ADEQUADO com menos de 13 conselheiros (conferir)', bloqueia: false },
} as const;
export type CaceAvisoTipo = keyof typeof CACE_AVISOS;

export interface CaceLinhaPreview extends CaceImportRow {
  linha: number;
  avisos: { tipo: CaceAvisoTipo; detalhe: string }[];
  bloqueada: boolean;
}

// Tira da linha da prévia o que é só da tela (linha, avisos, bloqueada), deixando o conselho que vai para o servidor.
export const paraEnvio = ({ inep, territorio, gre, municipio, entidade, assinatura, tesoureiro, ata, calendario, estudantes, conselheiros, adequacao, vigenciaFim, observacao }: CaceLinhaPreview): CaceImportRow =>
  ({ inep, territorio, gre, municipio, entidade, assinatura, tesoureiro, ata, calendario, estudantes, conselheiros, adequacao, vigenciaFim, observacao });

const norm = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const text = (v: unknown) => (v instanceof Date ? '' : String(v ?? '').replace(/\s+/g, ' ').trim());
const pad = (n: number) => String(n).padStart(2, '0');
const OFICIAIS = new Set(MUNICIPIOS_PI.map(norm));

function lerData(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime()) && v.getFullYear() >= 1950) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text(v));
  return br ? `${br[3]}-${pad(+br[2])}-${pad(+br[1])}` : null;
}

function lerInteiro(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v) : null;
  const t = text(v);
  return /^\d+$/.test(t) ? Number(t) : null;
}

export function parseCaceSheet(ws: XLSX.WorkSheet, hoje = new Date()): CaceLinhaPreview[] {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;

  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c) === 'INEP') && r.some((c) => norm(c) === 'ENTIDADE'));
  if (headerIdx < 0) throw new Error('Cabeçalho não encontrado: a planilha precisa ter as colunas "INEP" e "ENTIDADE"');
  const headers = grid[headerIdx].map(norm);
  const exact = (name: string) => headers.indexOf(name);
  const starts = (name: string) => headers.findIndex((h) => h.startsWith(name));
  const c = {
    inep: exact('INEP'), territorio: starts('TERRITORIO'), gre: exact('GRE'), municipio: starts('MUNICIPIO'),
    entidade: exact('ENTIDADE'), assinatura: starts('ASSINATURA'), tesoureiro: starts('TESOUREIRO'), ata: exact('ATA'),
    calendario: starts('CALENDARIO'), estudantes: exact('ESTUDANTES'), conselheiros: exact('CONSELHEIROS'),
    adequacao: starts('CONSELHEIRO/ESTUDANTE'), vigencia: starts('TERMINO'), obs: starts('OBSERVACAO'),
  };

  const dados = grid.slice(headerIdx + 1).map((r, i) => ({ r, linha: firstRow + headerIdx + i + 2 }))
    .filter(({ r }) => r.some((x) => x !== '' && x !== null));
  const get = (r: unknown[], idx: number) => (idx >= 0 ? text(r[idx]) || null : null);
  const inepDe = (r: unknown[]) => (c.inep >= 0 ? text(r[c.inep]).replace(/\.0+$/, '') : '');

  const inepCont = new Map<string, number>();
  dados.forEach(({ r }) => inepCont.set(inepDe(r), (inepCont.get(inepDe(r)) ?? 0) + 1));

  // Grafia predominante de cada município: a que destoa dela é ajustada (ex.: "Castelo do Piauí" x "CASTELO DO PIAUÍ").
  const grafias = new Map<string, Map<string, number>>();
  dados.forEach(({ r }) => {
    const m = get(r, c.municipio);
    if (!m) return;
    const g = grafias.get(norm(m)) ?? new Map<string, number>();
    g.set(m, (g.get(m) ?? 0) + 1);
    grafias.set(norm(m), g);
  });
  const predominante = new Map([...grafias].map(([k, g]) => [k, [...g].sort((a, b) => b[1] - a[1])[0][0]]));

  const hojeIso = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;

  return dados.map(({ r, linha }) => {
    const avisos: CaceLinhaPreview['avisos'] = [];
    const add = (tipo: CaceAvisoTipo, detalhe = '') => avisos.push({ tipo, detalhe });
    const inep = inepDe(r);
    const municipioBruto = get(r, c.municipio);
    const municipio = municipioBruto ? predominante.get(norm(municipioBruto)) ?? municipioBruto : null;
    const row: CaceImportRow = {
      inep,
      territorio: get(r, c.territorio),
      gre: get(r, c.gre),
      municipio,
      entidade: get(r, c.entidade) ?? '',
      assinatura: get(r, c.assinatura),
      tesoureiro: get(r, c.tesoureiro),
      ata: get(r, c.ata),
      calendario: get(r, c.calendario),
      estudantes: c.estudantes >= 0 ? lerInteiro(r[c.estudantes]) : null,
      conselheiros: c.conselheiros >= 0 ? lerInteiro(r[c.conselheiros]) : null,
      adequacao: get(r, c.adequacao),
      vigenciaFim: c.vigencia >= 0 ? lerData(r[c.vigencia]) : null,
      observacao: get(r, c.obs),
    };

    if (!/^\d{8}$/.test(inep) || (inepCont.get(inep) ?? 0) > 1) add('inep_invalido', inep || 'em branco');
    if (!row.entidade) add('sem_entidade');
    if (!(row.territorio && row.gre && row.municipio)) add('sem_localizacao', `território=${row.territorio ?? '—'} GRE=${row.gre ?? '—'} município=${row.municipio ?? '—'}`);
    if (municipioBruto && !OFICIAIS.has(norm(municipioBruto))) add('municipio_fora', municipioBruto);
    else if (municipioBruto && municipio !== municipioBruto) add('municipio_grafia', `"${municipioBruto}" → "${municipio}"`);
    if (row.estudantes === null || row.conselheiros === null) add('sem_numeros', `estudantes=${row.estudantes ?? '—'} conselheiros=${row.conselheiros ?? '—'}`);
    else if (row.estudantes === 0 || row.conselheiros === 0) add('zero_numeros', `estudantes=${row.estudantes} conselheiros=${row.conselheiros}`);
    const v = row.vigenciaFim;
    if (!v) add('sem_vigencia');
    else if (v < hojeIso) add('vigencia_vencida', v.split('-').reverse().join('/'));
    if (v && ((row.ata === 'VIGENTE' && v < hojeIso) || (row.ata === 'FORA DA VIGÊNCIA' && v >= hojeIso))) add('ata_contradicao', `ata=${row.ata} vigência=${v.split('-').reverse().join('/')}`);
    const faltando = (['assinatura', 'tesoureiro', 'ata'] as const).filter((k) => !row[k] || row[k] === 'NÃO INFORMADO');
    if (faltando.length) add('nao_informado', faltando.join(', '));
    if (!row.calendario) add('sem_calendario');
    if (row.adequacao === 'ADEQUADO' && row.conselheiros !== null && row.conselheiros < 13) add('adequado_duvida', `${row.conselheiros} conselheiros`);

    return { ...row, linha, avisos, bloqueada: avisos.some((a) => CACE_AVISOS[a.tipo].bloqueia) };
  });
}
