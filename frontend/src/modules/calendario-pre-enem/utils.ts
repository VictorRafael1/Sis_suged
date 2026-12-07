// FUNÇÕES AUXILIARES DO CALENDÁRIO (datas, rótulos e exportação CSV).
// As datas são tratadas como texto "AAAA-MM-DD" para evitar problemas de fuso horário.
//
import { Evento } from './types';

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// 'YYYY-MM-DD…' sem passar por Date (evita deslocamento de fuso)
export const dia = (iso: string) => iso.slice(0, 10);
export const formatDate = (iso: string | null) => (iso ? dia(iso).split('-').reverse().join('/') : '—');
export const formatDateShort = (iso: string) => dia(iso).split('-').reverse().slice(0, 2).join('/');

// Data de hoje em "AAAA-MM-DD".
export function hojeIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const periodo = (e: Evento) => (e.dataFim ? `${formatDateShort(e.data)} a ${formatDate(e.dataFim)}` : formatDate(e.data));

// Evento cuja data já passou e ainda não foi finalizado (Realizado/Cancelado)
export const precisaFinalizar = (e: Evento, hoje = hojeIso()) => e.status === 'AGENDADO' && dia(e.dataFim ?? e.data) < hoje;

// Verdadeiro se o evento acontece naquele dia.
export const emDia = (e: Evento, iso: string) => dia(e.data) <= iso && iso <= dia(e.dataFim ?? e.data);

export function gresLabel(gres: string[]) {
  return gres.length ? gres.map((g) => `${g}ª GRE`).join(' × ') : '';
}

// Texto curto para os quadradinhos do calendário (o título completo continua no evento)
// Texto curto exibido dentro do quadradinho do calendário, conforme o tipo do evento.
export function rotuloCurto(e: Evento): string {
  const gre = e.gres.length ? e.gres.map((g) => `${g}ª`).join(' × ') : '';
  const mun = e.municipio ? e.municipio : '';
  switch (e.tipo) {
    case 'ESTRADA': return ['Estrada', gre && `${gre} GRE`, mun].filter(Boolean).join(' · ');
    case 'PPL': return ['PPL', mun].filter(Boolean).join(' · ');
    case 'ESQUENTA': return ['Esquenta', mun].filter(Boolean).join(' · ');
    case 'QUIZZ': return [e.titulo.match(/^\S+/)?.[0] + ' Quizz', gre && `${gre} GRE`].filter(Boolean).join(' · ');
    case 'AULAO': return ['Aulão', mun].filter(Boolean).join(' · ');
    default: return e.titulo;
  }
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
