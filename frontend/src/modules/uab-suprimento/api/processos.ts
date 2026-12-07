// CHAMADAS AO SERVIDOR: PROCESSOS DE SUPRIMENTO DE FUNDOS UAB, seus documentos e a importação de planilha (só MASTER).
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { UabProcesso, UabProcessoInput, UabDocumento, UabImportResult } from '../types';
import { UabImportRow } from '../uabParse';

export const getProcessos = () =>
  withCache('uab-suprimento:processos', () => api.get<UabProcesso[]>('/uab-suprimento/processos').then((r) => r.data));

export const createProcesso = (data: UabProcessoInput) =>
  api.post<UabProcesso>('/uab-suprimento/processos', data).then((r) => { invalidate('uab-suprimento'); return r; });

export const updateProcesso = (id: string, data: UabProcessoInput) =>
  api.put<UabProcesso>(`/uab-suprimento/processos/${id}`, data).then((r) => { invalidate('uab-suprimento'); return r; });

export const deleteProcesso = (id: string) =>
  api.delete(`/uab-suprimento/processos/${id}`).then((r) => { invalidate('uab-suprimento'); return r; });

// Anexa um documento (arquivo) a um processo.
export const uploadDocumento = (id: string, file: File, nome?: string) => {
  const form = new FormData();
  if (nome) form.append('nome', nome);
  form.append('file', file);
  return api.post<UabDocumento>(`/uab-suprimento/processos/${id}/documentos`, form).then((r) => { invalidate('uab-suprimento'); return r; });
};

export const deleteDocumento = (id: string, docId: string) =>
  api.delete(`/uab-suprimento/processos/${id}/documentos/${docId}`).then((r) => { invalidate('uab-suprimento'); return r; });

export const importProcessos = (rows: UabImportRow[], atualizar: boolean) =>
  api.post<UabImportResult>('/uab-suprimento/processos/import', { rows, atualizar }).then((r) => { invalidate('uab-suprimento'); return r; });
