// FORMATADORES do módulo (dinheiro, números e datas no padrão brasileiro).
//
import { FieldConfig } from './constants/tipos';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUM = new Intl.NumberFormat('pt-BR');

export const formatMoney = (n: number) => BRL.format(n);
export const formatNumber = (n: number) => NUM.format(n);

// 'YYYY-MM-DD' → 'DD/MM/YYYY' sem passar por Date (evita deslocamento de fuso)
export const formatIsoDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

// Formata o valor de um campo conforme o tipo (dinheiro, número, data ou texto). Vazio vira "—".
export function formatValue(field: FieldConfig, value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (field.kind === 'money' && typeof value === 'number') return formatMoney(value);
  if (field.kind === 'number' && typeof value === 'number') return formatNumber(value);
  if (field.kind === 'date' && typeof value === 'string') return formatIsoDate(value);
  return String(value);
}
