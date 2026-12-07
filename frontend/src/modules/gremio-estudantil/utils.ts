// FUNÇÕES AUXILIARES DO MÓDULO GRÊMIO (cálculos sobre mandatos e datas).
//
import { Gremio, Mandato, Membro } from './types';

const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : -Infinity);

// Mandato mais recente: pela posse; sem posse, pela data de vigência; sem datas, o último cadastrado
export function getMandatoAtual(mandatos?: Mandato[]): Mandato | undefined {
  if (!mandatos || mandatos.length === 0) return undefined;
  return [...mandatos].sort(
    (a, b) => time(b.dataPosse) - time(a.dataPosse) || time(b.dataVigencia) - time(a.dataVigencia) || time(b.createdAt) - time(a.createdAt)
  )[0];
}

// Ordena mandatos do mais recente para o mais antigo.
export function sortMandatos(mandatos: Mandato[]): Mandato[] {
  return [...mandatos].sort(
    (a, b) => time(b.dataPosse) - time(a.dataPosse) || time(b.dataVigencia) - time(a.dataVigencia) || time(b.createdAt) - time(a.createdAt)
  );
}

// Vigência com data completa; sem data (planilha trazia só mês/ano, ciclo de anos etc.) não é considerada vigente nem vencida
export function hasVigenciaData(mandato?: Mandato): boolean {
  return !!mandato?.dataVigencia;
}

// Verdadeiro se a data de vigência ainda não passou.
export function isMandatoVigente(mandato?: Mandato): boolean {
  if (!mandato?.dataVigencia) return false;
  return new Date(mandato.dataVigencia).getTime() >= Date.now();
}

// Formata a data como dia/mês/ano (usando UTC para o dia não "voltar" por fuso horário).
export const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—');

// Devolve o presidente do mandato, se houver.
export function getPresidente(mandato?: Mandato): Membro | undefined {
  return mandato?.membros.find((m) => m.cargo === 'PRESIDENTE');
}

// Diz se o link é de um arquivo enviado para este sistema (e não um link externo).
export function isUploadedDocument(url?: string): boolean {
  return !!url && url.includes('/uploads/gremios/');
}

// PENDÊNCIAS de cadastro: cada uma tem o texto exibido e a regra que seleciona os grêmios com o problema.
// Usadas pelos filtros da lista (?pendencia=...) e pelos cartões do dashboard.
export type PendenciaKey = 'estatuto' | 'ata' | 'presidente' | 'contato';
export const PENDENCIAS: Record<PendenciaKey, { label: string; match: (g: Gremio) => boolean }> = {
  estatuto: { label: 'Sem estatuto', match: (g) => !g.estatutoUrl },
  ata: { label: 'Sem ata de posse', match: (g) => !getMandatoAtual(g.mandatos)?.ataPosseUrl },
  presidente: { label: 'Sem presidente', match: (g) => !getPresidente(getMandatoAtual(g.mandatos)) },
  contato: { label: 'Presidente sem contato', match: (g) => { const p = getPresidente(getMandatoAtual(g.mandatos)); return !!p && !p.contato; } },
};
