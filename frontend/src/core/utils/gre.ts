// NOME OFICIAL DA GRE a partir de grafias de planilhas: "1  PARNAÍBA", "GRE Parnaíba", "01ª GRE - Parnaíba",
// "4 TERESINA CENTRO NORTE"... Devolve o valor de GRE_OPTIONS (ex.: "01ª GRE - Parnaíba"); se não reconhecer,
// devolve o texto original com ok = false.
//
import { GRE_OPTIONS } from '@/core/types';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

// Nome sem o número ("01ª GRE - Parnaíba" -> "PARNAIBA"), apontando para o valor oficial.
const POR_NOME = new Map<string, string>(
  GRE_OPTIONS.map((g) => [norm(g.replace(/^\d+ª GRE - /, '')), g as string])
);
// Outras grafias usadas nas planilhas.
POR_NOME.set('TERESINA CENTRO NORTE', GRE_OPTIONS[3]);

export function normalizarGre(valor: unknown): { gre: string; ok: boolean } {
  const original = String(valor ?? '').replace(/\s+/g, ' ').trim();
  if (!original) return { gre: '', ok: true };
  // [número][ª] [GRE] [-] nome
  const m = /^(\d{1,2})\s*[ªº]?\s*(?:GRE\b)?\s*[-–.]?\s*(.*)$/i.exec(original);
  const numero = m ? Number(m[1]) : NaN;
  const nome = norm((m ? m[2] : original).replace(/^GRE\b\s*[-–]?\s*/i, ''));
  const oficial = (nome && POR_NOME.get(nome)) || (numero >= 1 && numero <= GRE_OPTIONS.length ? GRE_OPTIONS[numero - 1] : undefined);
  return oficial ? { gre: oficial, ok: true } : { gre: original, ok: false };
}
