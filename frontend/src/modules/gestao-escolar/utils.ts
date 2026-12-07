// FUNÇÕES AUXILIARES DO MÓDULO GESTÃO ESCOLAR: comparação de nomes, histórico por escola e cálculo das trocas de diretor.
//
import { EscolaHistorico, Registro, Troca } from './types';

export const ANOS = [2023, 2024, 2025, 2026] as const;
export const PERIODOS = [[2023, 2024], [2024, 2025], [2025, 2026]] as const;
export const DIRETOR = 'DIRETOR(A)';

const NUM = new Intl.NumberFormat('pt-BR');
export const formatNumber = (n: number) => NUM.format(n);

// Nome sem acento, em maiúsculas e sem pontuação, para comparar grafias diferentes da mesma pessoa.
export const normalizaNome = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();

const bigramas = (s: string) => {
  const m = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
  return m;
};

// Semelhança de 0 a 1 entre dois textos (coeficiente de Dice sobre pares de letras).
function semelhanca(a: string, b: string): number {
  const x = bigramas(a);
  const y = bigramas(b);
  let comum = 0;
  x.forEach((n, k) => { comum += Math.min(n, y.get(k) ?? 0); });
  return a.length + b.length < 2 ? 0 : (2 * comum) / (a.length - 1 + (b.length - 1));
}

// Número de letras diferentes entre duas palavras (distância de Levenshtein).
function distancia(a: string, b: string): number {
  let antes = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      atual[j] = Math.min(antes[j] + 1, atual[j - 1] + 1, antes[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    antes = atual;
  }
  return antes[b.length];
}

const CONECTIVOS = new Set(['DE', 'DA', 'DO', 'DOS', 'DAS', 'E']);
// A planilha marca com "(NOVO)" / "(NOVA)" quem acabou de assumir: é troca, mesmo que o primeiro nome coincida.
const MARCADOR_NOVO = /\(\s*NOV[OA]\s*\)/i;
const palavras = (s: string) => normalizaNome(s.replace(MARCADOR_NOVO, ' ')).split(' ').filter((t) => t && !CONECTIVOS.has(t));

// Duas palavras do nome são a mesma? Igual, inicial ("N" = "NASCIMENTO") ou com 1 letra errada (2 nas palavras longas).
function mesmaPalavra(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length === 1 || b.length === 1) return a[0] === b[0];
  if (Math.min(a.length, b.length) < 4) return false;
  return distancia(a, b) <= (Math.max(a.length, b.length) >= 8 ? 2 : 1);
}

// É a mesma pessoa? O nome mais curto precisa "caber" no mais longo, palavra por palavra, ignorando "DE/DA/DOS...":
// (nomes de exemplo fictícios)
//   "ANA LIMA" = "ANA DOS SANTOS LIMA" | "Mª DAS DORES RAMOS" = "MARIA DAS DORES RAMOS DA SILVA"
//   "J. DA COSTA" = "JOAQUIM DA COSTA" | "CLAIDE" = "CLEIDE" | "ARCANGELA" (só o primeiro nome) = "ARCÂNGELA ALVES DE FREITAS"
// Em nomes de 4+ palavras, aceita também 1 sobrenome diferente. Nome com "(NOVO)"/"(NOVA)" nunca é a mesma pessoa.
export function mesmaPessoa(a: string, b: string): boolean {
  if (MARCADOR_NOVO.test(a) !== MARCADOR_NOVO.test(b)) return false;
  const x = palavras(a);
  const y = palavras(b);
  if (!x.length || !y.length) return false;
  const [curto, longo] = x.length <= y.length ? [x, y] : [y, x];
  const usadas = new Set<number>();
  let iguais = 0;
  for (const t of curto) {
    const i = longo.findIndex((u, k) => !usadas.has(k) && mesmaPalavra(t, u));
    if (i >= 0) { usadas.add(i); iguais += 1; }
  }
  if (curto.length === 1) return curto[0].length >= 3 && mesmaPalavra(curto[0], longo[0]); // só o primeiro nome
  if (iguais === curto.length) return true;
  if (curto.length >= 4 && iguais === curto.length - 1 && mesmaPalavra(curto[0], longo[0])) return true;
  return semelhanca(x.join(' '), y.join(' ')) >= 0.85; // nomes colados ("DASILVA") ou com erro espalhado
}

// Agrupa os registros por escola (INEP). Registros sem INEP ficam de fora e são contados à parte.
export function montaHistorico(registros: Registro[]) {
  const mapa = new Map<string, EscolaHistorico>();
  let semInep = 0;
  for (const r of [...registros].sort((a, b) => a.ano - b.ano)) {
    if (!r.inep) { semInep += 1; continue; }
    const e = mapa.get(r.inep) ?? { inep: r.inep, escola: r.escola, gre: r.gre, municipio: r.municipio ?? '', diretores: {}, registros: [] };
    e.escola = r.escola; // o último ano (mais recente) vence
    e.gre = r.gre;
    e.municipio = r.municipio ?? e.municipio;
    e.registros.push(r);
    if (r.funcao === DIRETOR) (e.diretores[r.ano] ??= []).push(r.nome);
    mapa.set(r.inep, e);
  }
  return { escolas: [...mapa.values()], semInep };
}

// Trocas de diretor: compara anos seguidos (2023→2024, 2024→2025, 2025→2026) nas escolas que têm diretor nos dois.
export function calculaTrocas(escolas: EscolaHistorico[]): Troca[] {
  const trocas: Troca[] = [];
  for (const e of escolas) {
    for (const [de, para] of PERIODOS) {
      const antes = e.diretores[de];
      const depois = e.diretores[para];
      if (!antes?.length || !depois?.length) continue;
      if (antes.some((a) => depois.some((d) => mesmaPessoa(a, d)))) continue;
      trocas.push({ inep: e.inep, escola: e.escola, gre: e.gre, municipio: e.municipio, de, para, nomeDe: antes.join(' / '), nomePara: depois.join(' / ') });
    }
  }
  return trocas;
}

// Quantas trocas a escola teve no total.
export const trocasDaEscola = (e: EscolaHistorico) =>
  PERIODOS.filter(([de, para]) => {
    const a = e.diretores[de];
    const d = e.diretores[para];
    return a?.length && d?.length && !a.some((x) => d.some((y) => mesmaPessoa(x, y)));
  }).length;

// Baixa um arquivo CSV (abre no Excel).
export function downloadCsv(filename: string, header: string[], rows: (string | number | null)[][]) {
  const esc = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
