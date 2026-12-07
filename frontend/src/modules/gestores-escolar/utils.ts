// FUNÇÕES AUXILIARES DO MÓDULO GESTORES ESCOLAR (números, telefone, pendências de cadastro e CSV).
//
import { Gestor } from './types';

const NUM = new Intl.NumberFormat('pt-BR');
export const formatNumber = (n: number) => NUM.format(n);

export const SITUACAO_SEM = 'SEM SITUAÇÃO EDUCACIONAL SEDUC';
export const SITUACOES = ['EM ATIVIDADE', SITUACAO_SEM] as const;

// Link do WhatsApp quando o telefone é de celular brasileiro (DDD + 9 + 8 dígitos); senão, null.
export function whatsappLink(telefone: string | null): string | null {
  const d = (telefone ?? '').replace(/\D/g, '');
  const local = d.length >= 12 && d.startsWith('55') ? d.slice(2) : d;
  return /^\d{2}9\d{8}$/.test(local) ? `https://wa.me/55${local}` : null;
}

// Pendências de cadastro de um gestor (usadas no dashboard e no filtro da lista).
export type Pendencia = 'sem-contato' | 'sem-email' | 'sem-situacao';

export const PENDENCIA_LABEL: Record<Pendencia, string> = {
  'sem-contato': 'Sem telefone de contato',
  'sem-email': 'Sem e-mail',
  'sem-situacao': 'Sem situação educacional na SEDUC',
};

export function pendencias(g: Gestor): Pendencia[] {
  const out: Pendencia[] = [];
  if (!g.contato) out.push('sem-contato');
  if (!g.email) out.push('sem-email');
  if (g.situacao === SITUACAO_SEM) out.push('sem-situacao');
  return out;
}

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
