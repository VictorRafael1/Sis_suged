// FUNÇÕES AUXILIARES DO UAB / SUPRIMENTO (dinheiro, datas, situação da prestação de contas e CSV).
//
import { UabProcesso } from './types';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUM = new Intl.NumberFormat('pt-BR');
export const formatMoney = (n: number) => BRL.format(n);
export const formatNumber = (n: number) => NUM.format(n);

// 'YYYY-MM-DD…' → 'DD/MM/YYYY' sem passar por Date (evita deslocamento de fuso)
export const formatIsoDate = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

// Texto do trimestre (ex.: "2º Trimestre").
export const repasseLabel = (n: number) => `${n}º Trimestre`;

// Situação da prestação de contas:
//  prestada → há data de prestação; vencida → sem prestação e data limite já passou;
//  vence-breve → sem prestação e a data limite é hoje ou nos próximos DIAS_ALERTA dias;
//  no-prazo → sem prestação e com mais folga que isso; sem-prazo → nenhuma das duas datas informada.
export type SituacaoPrestacao = 'prestada' | 'vencida' | 'vence-breve' | 'no-prazo' | 'sem-prazo';

export const DIAS_ALERTA = 7;

export const SITUACAO_LABEL: Record<SituacaoPrestacao, string> = {
  prestada: 'Prestação realizada',
  vencida: 'Prazo vencido',
  'vence-breve': `Vence em até ${DIAS_ALERTA} dias`,
  'no-prazo': 'Dentro do prazo',
  'sem-prazo': 'Sem prazo definido',
};

const MS_DIA = 86_400_000;

// Dias entre hoje e a data limite (negativo = já passou). null se não há data limite.
// Compara só o dia (meia-noite UTC), sem hora e sem deslocamento de fuso.
export function diasParaPrazo(p: UabProcesso, hoje = new Date()): number | null {
  if (!p.dataLimite) return null;
  const [y, m, d] = p.dataLimite.slice(0, 10).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / MS_DIA);
}

// Calcula a situação da prestação de contas de um processo (veja as regras no comentário acima).
export function situacao(p: UabProcesso, hoje = new Date()): SituacaoPrestacao {
  if (p.prestacaoContas) return 'prestada';
  const dias = diasParaPrazo(p, hoje);
  if (dias === null) return 'sem-prazo';
  if (dias < 0) return 'vencida';
  return dias <= DIAS_ALERTA ? 'vence-breve' : 'no-prazo';
}

// Texto curto do prazo de um processo ainda sem prestação ("3 dias de atraso", "vence hoje", "faltam 5 dias"); '' nos demais casos.
export function prazoTexto(p: UabProcesso, hoje = new Date()): string {
  const dias = p.prestacaoContas ? null : diasParaPrazo(p, hoje);
  if (dias === null) return '';
  if (dias < 0) return `${-dias} dia${dias === -1 ? '' : 's'} de atraso`;
  if (dias === 0) return 'vence hoje';
  return dias <= DIAS_ALERTA ? `faltam ${dias} dia${dias === 1 ? '' : 's'}` : '';
}

export const compareNum = (a: number | null, b: number | null) => (a ?? 999) - (b ?? 999);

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
