// CHAMADAS AO SERVIDOR: UPES (polos UAB e as ofertas de cursos de cada polo), mais a importação de planilha.
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import {
  UpesPolo, UpesPoloInput, UpesOferta, UpesOfertaInput, UpesImportRow, UpesImportResult,
} from '../types';

export const getPolos = () =>
  withCache('upes:polos', () => api.get<UpesPolo[]>('/upes/polos').then((r) => r.data));

export const getOfertas = () =>
  withCache('upes:ofertas', () => api.get<UpesOferta[]>('/upes/ofertas').then((r) => r.data));

export const createPolo = (data: UpesPoloInput) =>
  api.post<UpesPolo>('/upes/polos', data).then((r) => { invalidate('upes'); return r; });

export const updatePolo = (id: string, data: Partial<UpesPoloInput>) =>
  api.put<UpesPolo>(`/upes/polos/${id}`, data).then((r) => { invalidate('upes'); return r; });

export const deletePolo = (id: string) =>
  api.delete(`/upes/polos/${id}`).then((r) => { invalidate('upes'); return r; });

export const createOferta = (data: UpesOfertaInput) =>
  api.post<UpesOferta>('/upes/ofertas', data).then((r) => { invalidate('upes'); return r; });

export const updateOferta = (id: string, data: Partial<UpesOfertaInput>) =>
  api.put<UpesOferta>(`/upes/ofertas/${id}`, data).then((r) => { invalidate('upes'); return r; });

export const deleteOferta = (id: string) =>
  api.delete(`/upes/ofertas/${id}`).then((r) => { invalidate('upes'); return r; });

// Importa a planilha de polos e cursos.
export const importUpes = (rows: UpesImportRow[]) =>
  api.post<UpesImportResult>('/upes/import', { rows }).then((r) => { invalidate('upes'); return r; });
