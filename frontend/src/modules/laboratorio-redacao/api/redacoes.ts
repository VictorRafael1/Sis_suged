// CHAMADAS AO SERVIDOR: LABORATÓRIO DE REDAÇÃO (consulta + importação do relatório, só MASTER).
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { CorretorDetalhe, GreCorretores, Filtros, LabImportResult, LabStats, Redacao, RedacoesPage, RedacoesQuery } from '../types';
import { LabImportRow } from '../labParse';

// Remove filtros vazios antes de enviar ao servidor.
const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

// Estatísticas do painel (opcionalmente de uma GRE só).
export const getStats = (gre?: string) =>
  withCache(`lab-redacao:stats:${gre ?? ''}`, () =>
    api.get<LabStats>('/laboratorio-redacao/stats', { params: clean({ gre }) }).then((r) => r.data)
  );

// GREs e corretores existentes (para preencher as caixas de filtro).
export const getFiltros = () =>
  withCache('lab-redacao:filtros', () => api.get<Filtros>('/laboratorio-redacao/filtros').then((r) => r.data));

// Lista paginada (25 por página) com filtros.
export const getRedacoes = (query: RedacoesQuery) =>
  api.get<RedacoesPage>('/laboratorio-redacao/redacoes', { params: clean({ ...query, pageSize: 25 }) }).then((r) => r.data);

// Uma redação completa.
export const getRedacao = (id: string) =>
  api.get<Redacao>(`/laboratorio-redacao/redacoes/${id}`).then((r) => r.data);

// Resumo de um professor corretor.
export const getCorretor = (nome: string) =>
  api.get<CorretorDetalhe>('/laboratorio-redacao/corretor', { params: { nome } }).then((r) => r.data);

// Corretores de uma GRE.
export const getGreCorretores = (gre: number) =>
  api.get<GreCorretores>(`/laboratorio-redacao/gre/${gre}/corretores`).then((r) => r.data);

// Envia um lote do relatório. simular = true só calcula o que mudaria, sem gravar.
export const importarLote = (rows: LabImportRow[], simular: boolean) =>
  api.post<LabImportResult>('/laboratorio-redacao/import', { rows, simular }).then((r) => {
    if (!simular) invalidate('lab-redacao');
    return r.data;
  });
