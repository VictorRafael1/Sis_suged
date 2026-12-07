// FUNÇÕES AUXILIARES DO CACE (opções, formatação, cálculo de pendências e exportação CSV).
//
import { CaceConselho } from './types';

// Opções das caixas de seleção do formulário. Para incluir uma opção nova, acrescente o texto à lista.
export const OPCOES = {
  assinatura: ['CONSTA', 'NÃO CONSTA', 'NÃO INFORMADO'],
  tesoureiro: ['EXTERNO', 'INTERNO', 'NÃO INFORMADO'],
  ata: ['VIGENTE', 'FORA DA VIGÊNCIA', 'NÃO INFORMADO'],
  calendario: ['ATUALIZADO', 'DESATUALIZADO'],
  adequacao: ['ADEQUADO', 'INADEQUADO'],
} as const;

const NUM = new Intl.NumberFormat('pt-BR');
export const formatNumber = (n: number) => NUM.format(n);

// 'YYYY-MM-DD…' → 'DD/MM/YYYY' sem passar por Date (evita deslocamento de fuso)
export const formatIsoDate = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

// Dias em atraso = hoje − fim da vigência. Positivo = vigência vencida; negativo = ainda dentro do prazo.
export function diasEmAtraso(vigenciaFim: string | null, hoje = new Date()): number | null {
  if (!vigenciaFim) return null;
  const [y, m, d] = vigenciaFim.slice(0, 10).split('-').map(Number);
  const fim = Date.UTC(y, m - 1, d);
  const agora = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.round((agora - fim) / 86_400_000);
}

// Tipos de pendência que o sistema controla.
export type Pendencia = 'assinatura' | 'ata' | 'calendario' | 'composicao' | 'vigencia';

// Texto exibido para cada pendência.
export const PENDENCIA_LABEL: Record<Pendencia, string> = {
  assinatura: 'Sem assinatura',
  ata: 'Ata não vigente',
  calendario: 'Calendário desatualizado',
  composicao: 'Composição inadequada',
  vigencia: 'Mandato vencido',
};

// Lista as pendências de um conselho: sem assinatura, ata não vigente, calendário desatualizado,
// composição inadequada ou mandato vencido. Sem nenhuma = conselho regular.
export function pendencias(c: CaceConselho): Pendencia[] {
  const list: Pendencia[] = [];
  if (c.assinatura !== 'CONSTA') list.push('assinatura');
  if (c.ata !== 'VIGENTE') list.push('ata');
  if (c.calendario !== 'ATUALIZADO') list.push('calendario');
  if (c.adequacao === 'INADEQUADO') list.push('composicao');
  const atraso = diasEmAtraso(c.vigenciaFim);
  if (atraso !== null && atraso > 0) list.push('vigencia');
  return list;
}

// Extrai o número da GRE do texto (ex.: "4ª" -> 4).
export const greNumber = (gre: string | null) => Number((gre ?? '').replace(/\D/g, '')) || 0;

// Compara GREs para ordenação numérica.
export const compareGre = (a: string, b: string) => greNumber(a) - greNumber(b) || a.localeCompare(b);

// Baixa um arquivo CSV (abre no Excel; separador ponto e vírgula, com acentos corretos).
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
