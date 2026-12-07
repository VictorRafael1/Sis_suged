// LEITURA DA PLANILHA "PROCESSO UAB 2026": cada aba é um trimestre (repasse). Acha o cabeçalho (linha com POLO e PROCESSO),
// localiza as colunas pelo nome e converte cada linha em um processo. Também aponta dados suspeitos (número de processo
// com ano diferente, total que não bate com consumo + serviço etc.). "Total" da planilha é conferido, mas o sistema
// recalcula sozinho (consumo + serviço).
//
import * as XLSX from 'xlsx';

export interface UabImportRow {
  repasse: number;
  polo: string;
  gre: number | null;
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

// Categorias de aviso (texto exibido). "bloqueia" = a linha não é importada.
export const UAB_AVISOS = {
  sem_polo: { texto: 'Polo em branco', bloqueia: true },
  sem_repasse: { texto: 'Trimestre (REP Nº) não identificado', bloqueia: true },
  repetido: { texto: 'Mesmo polo repetido no mesmo trimestre', bloqueia: true },
  processo_ano: { texto: 'Número do processo com ano diferente dos demais (conferir)', bloqueia: false },
  processo_formato: { texto: 'Número do processo fora do formato 00000.000000/AAAA-DD', bloqueia: false },
  sem_processo: { texto: 'Sem número de processo', bloqueia: false },
  total_diferente: { texto: 'Total da planilha diferente de consumo + serviço', bloqueia: false },
  sem_valor: { texto: 'Sem valor de consumo nem de serviço', bloqueia: false },
  valor_alto: { texto: 'Total acima de R$ 5.000,00 (conferir)', bloqueia: false },
  prazo_antes_abertura: { texto: 'Data limite anterior à data de abertura', bloqueia: false },
} as const;
export type UabAvisoTipo = keyof typeof UAB_AVISOS;

export interface UabLinhaPreview extends UabImportRow {
  aba: string;
  linha: number;
  avisos: { tipo: UabAvisoTipo; detalhe: string }[];
  bloqueada: boolean;
}

const VALOR_TIPICO_MAX = 5000;
// Número de processo do SEI: captura o ano.
const ANO_PROCESSO = /^\d{5}\.\d{6}\/(\d{4})-\d{2}$/;
// Tira da linha da prévia o que é só da tela (aba, linha, avisos, bloqueada), deixando o processo que vai para o servidor.
export const paraEnvio = ({ repasse, polo, gre, territorio, coordenador, processo, dataAbertura, dataPagamento, consumo, servico, dataLimite, prestacaoContas }: UabLinhaPreview): UabImportRow =>
  ({ repasse, polo, gre, territorio, coordenador, processo, dataAbertura, dataPagamento, consumo, servico, dataLimite, prestacaoContas });

const norm = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const text = (v: unknown) => (v instanceof Date ? '' : String(v ?? '').replace(/\s+/g, ' ').trim());
const pad = (n: number) => String(n).padStart(2, '0');

function lerData(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime()) && v.getFullYear() >= 1950) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text(v));
  return br ? `${br[3]}-${pad(+br[2])}-${pad(+br[1])}` : null;
}

// Valor em dinheiro: número da célula ou texto como "R$ 5.000,00". Vazio = 0.
function lerValor(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(0, v) : 0;
  const t = text(v).replace(/[^\d,.-]/g, '');
  if (!t) return 0;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

// "1º", "6º", 13 → número (primeiro grupo de dígitos); sem dígitos → null.
const lerNumero = (v: unknown): number | null => {
  const m = /\d+/.exec(text(v));
  return m ? Number(m[0]) : null;
};

export function parseUabWorkbook(wb: XLSX.WorkBook): UabLinhaPreview[] {
  const out: UabLinhaPreview[] = [];

  for (const aba of wb.SheetNames) {
    const ws = wb.Sheets[aba];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;
    const headerIdx = grid.findIndex((r) => r.some((c) => norm(c) === 'POLO') && r.some((c) => norm(c).startsWith('PROCESSO')));
    if (headerIdx < 0) continue; // aba sem a tabela (ex.: resumo): ignora
    const headers = grid[headerIdx].map(norm);
    const exact = (n: string) => headers.indexOf(n);
    const starts = (n: string) => headers.findIndex((h) => h.startsWith(n));
    const c = {
      rep: starts('REP'), gre: exact('GRE'), polo: exact('POLO'), territorio: starts('TERRITORIO'), coord: starts('COORDENADOR'),
      processo: starts('PROCESSO'), abertura: starts('DATA ABERTURA'), pagamento: starts('DATA PAGAMENTO'),
      consumo: exact('CONSUMO'), servico: starts('SERVICO'), total: exact('TOTAL'), limite: starts('DATA LIMITE'), prestacao: starts('PRESTACAO'),
    };
    const repasseAba = lerNumero(aba);

    const dados = grid.slice(headerIdx + 1).map((r, i) => ({ r, linha: firstRow + headerIdx + i + 2 }))
      .filter(({ r }) => c.polo >= 0 && text(r[c.polo]) !== '');

    const repasseDe = (r: unknown[]) => (c.rep >= 0 ? lerNumero(r[c.rep]) : null) ?? repasseAba;
    const cont = new Map<string, number>();
    dados.forEach(({ r }) => { const k = `${repasseDe(r)}|${norm(r[c.polo])}`; cont.set(k, (cont.get(k) ?? 0) + 1); });

    for (const { r, linha } of dados) {
      const avisos: UabLinhaPreview['avisos'] = [];
      const add = (tipo: UabAvisoTipo, detalhe = '') => avisos.push({ tipo, detalhe });
      const repasse = repasseDe(r);
      const polo = text(r[c.polo]);
      const territorio = c.territorio >= 0 ? text(r[c.territorio]) || null : null;
      const consumo = c.consumo >= 0 ? lerValor(r[c.consumo]) : 0;
      const servico = c.servico >= 0 ? lerValor(r[c.servico]) : 0;
      const processo = c.processo >= 0 ? text(r[c.processo]) || null : null;
      const dataAbertura = c.abertura >= 0 ? lerData(r[c.abertura]) : null;
      const dataLimite = c.limite >= 0 ? lerData(r[c.limite]) : null;
      const row: UabImportRow = {
        repasse: repasse ?? 0, polo, gre: c.gre >= 0 ? lerNumero(r[c.gre]) : null, territorio,
        coordenador: c.coord >= 0 ? text(r[c.coord]) || null : null, processo, dataAbertura,
        dataPagamento: c.pagamento >= 0 ? lerData(r[c.pagamento]) : null, consumo, servico, dataLimite,
        prestacaoContas: c.prestacao >= 0 ? lerData(r[c.prestacao]) : null,
      };

      if (repasse === null) add('sem_repasse');
      if ((cont.get(`${repasse}|${norm(polo)}`) ?? 0) > 1) add('repetido');
      if (!processo) add('sem_processo');
      else {
        if (!ANO_PROCESSO.test(processo)) add('processo_formato', processo);
      }
      const total = c.total >= 0 ? lerValor(r[c.total]) : consumo + servico;
      if (consumo + servico === 0) add('sem_valor');
      if (c.total >= 0 && Math.abs(total - (consumo + servico)) > 0.005) add('total_diferente', `planilha ${total} x soma ${consumo + servico}`);
      if (consumo + servico > VALOR_TIPICO_MAX) add('valor_alto', `${consumo + servico}`);
      if (dataAbertura && dataLimite && dataLimite < dataAbertura) add('prazo_antes_abertura', `${dataAbertura.split('-').reverse().join('/')} → ${dataLimite.split('-').reverse().join('/')}`);

      out.push({ ...row, aba, linha, avisos, bloqueada: avisos.some((a) => UAB_AVISOS[a.tipo].bloqueia) });
    }
  }
  // Ano de referência = o mais comum entre os números de processo; o que destoa dele é aviso (ex.: ".../2029-79" num ano de 2026).
  const anos = new Map<string, number>();
  out.forEach((r) => { const a = ANO_PROCESSO.exec(r.processo ?? '')?.[1]; if (a) anos.set(a, (anos.get(a) ?? 0) + 1); });
  const anoRef = [...anos].sort((a, b) => b[1] - a[1])[0]?.[0];
  out.forEach((r) => {
    const a = ANO_PROCESSO.exec(r.processo ?? '')?.[1];
    if (anoRef && a && a !== anoRef) {
      r.avisos.push({ tipo: 'processo_ano', detalhe: `${r.processo} (esperado ${anoRef})` });
    }
  });
  if (!out.length) throw new Error('Nenhum processo encontrado: a planilha precisa ter as colunas "Polo" e "Processo"');
  return out;
}
