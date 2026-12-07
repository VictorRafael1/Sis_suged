// LEITURA DA PLANILHA DE GRÊMIOS: acha o cabeçalho (linha com a coluna INEP), localiza as colunas pelo nome
// e converte cada linha em um grêmio (escola, estatuto, ata, vigência, presidente, situação...), com avisos.
//
import * as XLSX from 'xlsx';
import { GremioStatus } from './types';
import { normalizarGre } from '@/core/utils/gre';

export interface GremioImportRow {
  inep: string;
  escola: string;
  gre: string;
  municipio: string;
  localizacao: 'URBANA' | 'RURAL' | null;
  oferta: string | null;
  estatutoUrl: string | null;
  ataUrl: string | null;
  dataPosse: string | null;
  dataVigencia: string | null;
  vigenciaTexto: string | null;
  presidente: string | null;
  contato: string | null;
  tecnico: string | null;
  status: GremioStatus;
  observacao: string | null;
}

export interface GremioLinhaPreview extends GremioImportRow {
  linha: number;
  avisos: string[];
}

const norm = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const text = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();
const pad = (n: number) => String(n).padStart(2, '0');

// Data da célula -> "AAAA-MM-DD" (data completa) ou, se for só mês/ano ("04/2027"), devolve texto.
function lerData(v: unknown): { iso: string | null; texto: string | null } {
  if (v instanceof Date && !isNaN(v.getTime())) {
    // "0" formatado como data/hora no Excel vira 31/12/1899: significa vazio
    if (v.getFullYear() < 1950) return { iso: null, texto: null };
    // cellDates entrega a data à meia-noite local do arquivo; usa o fuso local para não voltar um dia
    return { iso: `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`, texto: null };
  }
  const t = text(v);
  if (!t || t === '0' || t.startsWith('#')) return { iso: null, texto: null };
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (br) {
    // só vale se a data existe (ex.: 31/04 não existe: vira texto)
    const d = new Date(Date.UTC(+br[3], +br[2] - 1, +br[1]));
    if (d.getUTCDate() === +br[1] && d.getUTCMonth() === +br[2] - 1) return { iso: `${br[3]}-${pad(+br[2])}-${pad(+br[1])}`, texto: null };
    return { iso: null, texto: t };
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (iso) return { iso: `${iso[1]}-${iso[2]}-${iso[3]}`, texto: null };
  return { iso: null, texto: t };
}

function lerStatus(v: unknown): GremioStatus | null {
  const n = norm(v);
  if (!n) return null;
  if (n.startsWith('ATIV') || n === 'ATUALIZADO') return 'ATIVO';
  if (n.startsWith('INATIV')) return 'INATIVO';
  if (n.startsWith('EM ATUAL') || n.startsWith('EM PROCESSO')) return 'EM_ATUALIZACAO';
  return null;
}

// Estatuto/ata: só links valem; texto solto (nome de arquivo, "sem estatuto"), "0" e #REF! viram nota na observação.
function lerLink(v: unknown): { url: string | null; nota: string } {
  const t = text(v);
  if (!t || t === '0' || t.startsWith('#')) return { url: null, nota: '' };
  return /^https?:\/\//i.test(t) ? { url: t, nota: '' } : { url: null, nota: t };
}

// Contato: aceita texto ou número (telefone); valores de data/hora vindos de erro de digitação são ignorados.
function lerContato(v: unknown): string | null {
  if (v instanceof Date) return null;
  const t = text(v);
  return !t || t === '0' ? null : t;
}

export function parseGremioSheet(ws: XLSX.WorkSheet): GremioLinhaPreview[] {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;

  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c).startsWith('INEP')));
  if (headerIdx < 0) throw new Error('Cabeçalho não encontrado: a planilha precisa ter a coluna "INEP"');
  const headers = grid[headerIdx].map(norm);
  const col = (...names: string[]) => headers.findIndex((h) => names.some((n) => h.startsWith(n)));
  const c = {
    inep: col('INEP', 'CODIGO INEP'),
    escola: col('ESCOLA', 'NOME DA ESCOLA', 'UNIDADE', 'NOME'),
    gre: col('GRE'),
    municipio: col('MUNICIPIO'),
    localizacao: col('LOCALIZACAO', 'ZONA'),
    oferta: col('OFERTA'),
    estatuto: col('ESTATUTO'),
    ata: col('ATA'),
    posse: col('DATA DA POSSE', 'DATA DE POSSE', 'POSSE'),
    vigencia: col('VIGENCIA', 'DATA DA VIGENCIA', 'VALIDADE'),
    presidente: headers.findIndex((h) => h.includes('PRESIDENTE')),
    contato: col('CONTATO', 'TELEFONE'),
    status: col('SITUACAO', 'STATUS'),
    obs: col('OBSERVACAO', 'OBS'),
  };
  if (c.escola < 0) throw new Error('Coluna "ESCOLA" não encontrada na planilha');

  const rows: GremioLinhaPreview[] = [];
  grid.slice(headerIdx + 1).forEach((r, i) => {
    const escola = text(r[c.escola]);
    const inepBruto = c.inep >= 0 ? text(r[c.inep]) : '';
    if (!escola && !inepBruto) return; // linhas em branco
    const linha = firstRow + headerIdx + i + 2;
    const avisos: string[] = [];
    // "0" e erros de fórmula (#REF!) na planilha significam "vazio"
    const get = (idx: number) => {
      const t = idx >= 0 && !(r[idx] instanceof Date) ? text(r[idx]) : '';
      return t === '0' || t.startsWith('#') ? '' : t;
    };

    const inep = inepBruto.split('.')[0].replace(/\D/g, '').padStart(8, '0').slice(-8);
    if (!inepBruto || inep === '00000000') avisos.push('INEP ausente ou inválido — a linha será ignorada');

    const { gre, ok: greOk } = normalizarGre(c.gre >= 0 ? r[c.gre] : '');
    if (!greOk) avisos.push(`GRE "${gre}" não está na lista de GREs do sistema`);

    const estatuto = lerLink(c.estatuto >= 0 ? r[c.estatuto] : '');
    const ata = lerLink(c.ata >= 0 ? r[c.ata] : '');
    const obsBruta = get(c.obs);
    const observacao = [
      obsBruta && obsBruta !== '0' ? obsBruta : '',
      estatuto.nota ? `Estatuto informado na planilha: ${estatuto.nota}` : '',
      ata.nota ? `Ata informada na planilha: ${ata.nota}` : '',
    ].filter(Boolean).join(' | ');

    const loc = norm(get(c.localizacao));
    const localizacao = loc.startsWith('URB') ? 'URBANA' : loc.startsWith('RUR') ? 'RURAL' : null;

    const posse = lerData(c.posse >= 0 ? r[c.posse] : '');
    const vig = lerData(c.vigencia >= 0 ? r[c.vigencia] : '');
    if (posse.texto) avisos.push(`Data de posse "${posse.texto}" não é uma data completa — ignorada`);

    const statusTexto = c.status >= 0 ? r[c.status] : '';
    const status = lerStatus(statusTexto);
    if (text(statusTexto) && !status) avisos.push(`Situação "${text(statusTexto)}" não reconhecida — será "Em atualização"`);

    rows.push({
      linha, avisos, inep, escola,
      gre,
      municipio: get(c.municipio),
      localizacao,
      oferta: get(c.oferta) || null,
      estatutoUrl: estatuto.url,
      ataUrl: ata.url,
      dataPosse: posse.iso,
      dataVigencia: vig.iso,
      vigenciaTexto: vig.texto,
      presidente: get(c.presidente) || null,
      contato: lerContato(c.contato >= 0 ? r[c.contato] : ''),
      tecnico: null,
      status: status ?? 'EM_ATUALIZACAO',
      observacao: observacao || null,
    });
  });
  if (rows.length === 0) throw new Error('Nenhuma linha de grêmio encontrada na planilha');
  return rows;
}

// ABAS DE TÉCNICOS: as demais abas da planilha (ex.: EDNA, JÚLIO, LUAN...) têm as mesmas colunas e listam as
// escolas acompanhadas por cada técnico. Ficam de fora a aba escolhida, o consolidado (GERAL), o painel (DADOS)
// e as escolas excluídas. Devolve, por INEP, o nome do técnico (ex.: "Edna") e o total por aba.
const ABAS_IGNORADAS = /^(GERAL|DADOS|ESCOLAS EXCLU)/;
export function lerTecnicos(wb: XLSX.WorkBook, abaPrincipal: string) {
  const porInep = new Map<string, string>();
  const abas: { aba: string; nome: string; total: number }[] = [];
  for (const aba of wb.SheetNames) {
    if (aba === abaPrincipal || ABAS_IGNORADAS.test(norm(aba))) continue;
    try {
      const linhas = parseGremioSheet(wb.Sheets[aba]).filter((l) => l.inep !== '00000000');
      if (linhas.length === 0) continue;
      const nome = aba.trim().charAt(0).toUpperCase() + aba.trim().slice(1).toLowerCase();
      linhas.forEach((l) => { if (!porInep.has(l.inep)) porInep.set(l.inep, nome); });
      abas.push({ aba, nome, total: linhas.length });
    } catch {
      // aba sem o formato de grêmios: não é aba de técnico
    }
  }
  return { porInep, abas };
}
