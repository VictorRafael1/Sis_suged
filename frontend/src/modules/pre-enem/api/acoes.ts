// CHAMADAS AO SERVIDOR: AÇÕES DO PRÉ-ENEM (listar, criar, editar, excluir).
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { PreEnemAcao, PreEnemAcaoInput } from '../types';

export const getAcoes = () =>
  withCache('pre-enem:acoes', () => api.get<PreEnemAcao[]>('/pre-enem/acoes').then((r) => r.data));

export const createAcao = (data: PreEnemAcaoInput) =>
  api.post<PreEnemAcao>('/pre-enem/acoes', data).then((r) => { invalidate('pre-enem'); return r; });

export const updateAcao = (id: string, data: Partial<PreEnemAcaoInput>) =>
  api.put<PreEnemAcao>(`/pre-enem/acoes/${id}`, data).then((r) => { invalidate('pre-enem'); return r; });

export const deleteAcao = (id: string) =>
  api.delete(`/pre-enem/acoes/${id}`).then((r) => { invalidate('pre-enem'); return r; });
