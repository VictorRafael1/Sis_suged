// CHAMADAS AO SERVIDOR: UAPI (locais de oferta, ofertas previstas, importação e histórico).
// Após qualquer alteração, "done" limpa o cache do UAPI para a próxima leitura trazer dados novos.
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import {
  UapiLocal, UapiLocalInput, UapiOferta, UapiOfertaInput, UapiImportacao, UapiImportRow, UapiImportResult,
} from '../types';

const done = <T>(r: T): T => { invalidate('upes:uapi'); return r; };

export const getLocais = () =>
  withCache('upes:uapi:locais', () => api.get<UapiLocal[]>('/upes/uapi/locais').then((r) => r.data));

export const getImportacoes = () =>
  api.get<UapiImportacao[]>('/upes/uapi/importacoes').then((r) => r.data);

export const createLocal = (data: UapiLocalInput) =>
  api.post<UapiLocal>('/upes/uapi/locais', data).then(done);

export const updateLocal = (id: string, data: Partial<UapiLocalInput>) =>
  api.put<UapiLocal>(`/upes/uapi/locais/${id}`, data).then(done);

export const deleteLocal = (id: string) =>
  api.delete(`/upes/uapi/locais/${id}`).then(done);

export const createOfertaPrevista = (data: UapiOfertaInput) =>
  api.post<UapiOferta>('/upes/uapi/previstas', data).then(done);

export const updateOfertaPrevista = (id: string, data: Partial<UapiOfertaInput>) =>
  api.put<UapiOferta>(`/upes/uapi/previstas/${id}`, data).then(done);

export const deleteOfertaPrevista = (id: string) =>
  api.delete(`/upes/uapi/previstas/${id}`).then(done);

// Importa uma planilha de novas ofertas (só o MASTER).
export const importUapi = (data: { arquivo: string; curso: string; grau: string; etapa: string; rows: UapiImportRow[] }) =>
  api.post<UapiImportResult>('/upes/uapi/import', data).then(done);

// Desfaz uma importação inteira (só o MASTER).
export const undoImportacao = (id: string) =>
  api.delete<{ ofertasRemovidas: number; locaisRemovidos: number }>(`/upes/uapi/importacoes/${id}`).then(done);
