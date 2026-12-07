// CHAMADAS AO SERVIDOR: CONSELHOS ESCOLARES (CACE) — listar, criar, editar, excluir e importar planilha (só MASTER).
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { CaceConselho, CaceConselhoInput, CaceImportResult } from '../types';
import { CaceImportRow } from '../caceParse';

export const getConselhos = () =>
  withCache('cace:conselhos', () => api.get<CaceConselho[]>('/cace/conselhos').then((r) => r.data));

export const createConselho = (data: Partial<CaceConselhoInput>) =>
  api.post<CaceConselho>('/cace/conselhos', data).then((r) => { invalidate('cace'); return r; });

export const updateConselho = (id: string, data: Partial<CaceConselhoInput>) =>
  api.put<CaceConselho>(`/cace/conselhos/${id}`, data).then((r) => { invalidate('cace'); return r; });

export const deleteConselho = (id: string) =>
  api.delete(`/cace/conselhos/${id}`).then((r) => { invalidate('cace'); return r; });

export const importConselhos = (rows: CaceImportRow[], atualizar: boolean) =>
  api.post<CaceImportResult>('/cace/conselhos/import', { rows, atualizar }).then((r) => { invalidate('cace'); return r; });
