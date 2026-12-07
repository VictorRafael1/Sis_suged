// CHAMADAS AO SERVIDOR: KITS E MODELOS DE KIT.
// As leituras usam cache (core/api/cache.ts). Depois de qualquer alteração chamamos invalidate(...)
// para a próxima leitura buscar dados novos.
//
import api from '@/core/api/client';
import { Kit, KitModel, KitPhoto } from '../types';
import { withCache, invalidate } from '@/core/api/cache';

export const getKitModels = () =>
  withCache('kitModels', () => api.get<KitModel[]>('/kit-models').then((r) => r.data)).then(
    (data) => ({ data })
  );

// Lista de kits (filtros opcionais). Cada combinação de filtros tem sua própria entrada no cache.
export const getKits = (params?: { kitModelId?: string; schoolId?: string; gre?: string }) => {
  const key = 'kits:' + JSON.stringify(params ?? {});
  return withCache(key, () => api.get<Kit[]>('/kits', { params }).then((r) => r.data)).then(
    (data) => ({ data })
  );
};

// Um kit completo (detalhe), com cache curto de 30 s.
export const getKit = (id: string) =>
  withCache(`kit:${id}`, () => api.get<Kit>(`/kits/${id}`).then((r) => r.data), 30_000).then(
    (data) => ({ data })
  );

export const createKit = (data: {
  kitModelId: string;
  schoolId: string;
  notes?: string;
  equipment?: { name: string; quantity: number; notes?: string }[];
}) => api.post<Kit>('/kits', data).then((r) => { invalidate('kits', 'schools', 'stats'); return r; });

export const updateKit = (
  id: string,
  data: { notes?: string; equipment: { name: string; quantity: number; notes?: string }[] }
) => api.put<Kit>(`/kits/${id}`, data).then((r) => { invalidate(`kit:${id}`, 'kits'); return r; });

export const deleteKit = (id: string) =>
  api.delete(`/kits/${id}`).then((r) => { invalidate('kits', `kit:${id}`, 'schools', 'stats'); return r; });

// Apaga TODOS os kits (MASTER).
export const deleteAllKits = () =>
  api.delete('/kits').then((r) => { invalidate('kits', 'schools', 'stats', 'transfers'); return r; });

// Envia fotos do kit (formato de formulário com arquivos).
export const uploadKitPhotos = (kitId: string, files: File[]) => {
  const form = new FormData();
  files.forEach((file) => form.append('photos', file));
  return api.post<KitPhoto[]>(`/kits/${kitId}/photos`, form).then((r) => {
    invalidate(`kit:${kitId}`, 'kits');
    return r;
  });
};

export const deleteKitPhoto = (kitId: string, photoId: string) =>
  api.delete(`/kits/${kitId}/photos/${photoId}`).then((r) => {
    invalidate(`kit:${kitId}`, 'kits');
    return r;
  });

// Transfere o kit para outra escola.
export const transferKit = (
  id: string,
  data: { toSchoolId: string; transferDate: string; notes?: string }
) =>
  api.post(`/kits/${id}/transfer`, data).then((r) => {
    invalidate('kits', `kit:${id}`, 'transfers', 'schools', 'stats');
    return r;
  });

// Importa kits de uma planilha. Demora (o servidor consulta o mapa de cada município), por isso o limite é de 10 minutos.
export const importKits = (rows: { gre: string; municipio: string; inep: string; schoolName: string; quantity: number }[]) =>
  api.post<{ schoolsCreated: number; schoolsFound: number; kitsCreated: number; kitsReplaced: number; errors: string[]; geocodingFailed: { municipio: string; schoolCount: number; kitCount: number }[] }>('/kits/import', rows, { timeout: 600000 }).then((r) => {
    invalidate('kits', 'schools', 'stats');
    return r;
  });

// Troca a lista-padrão de equipamentos de um modelo.
export const updateKitModelEquipment = (
  modelId: string,
  equipment: { name: string; quantity: number; notes?: string }[]
) => api.put(`/kit-models/${modelId}/equipment`, equipment).then((r) => { invalidate('kitModels'); return r; });

export const createKitModel = (name: string) =>
  api.post<KitModel>('/kit-models', { name }).then((r) => { invalidate('kitModels'); return r; });

export const deleteKitModel = (id: string) =>
  api.delete(`/kit-models/${id}`).then((r) => { invalidate('kitModels'); return r; });

// Copia a lista-padrão do modelo para todos os kits dele.
export const syncKitModelEquipment = (modelId: string) =>
  api.post<{ updated: number }>(`/kit-models/${modelId}/sync-equipment`).then((r) => {
    // Rewrites equipment on every kit of this model, including individual kit
    // detail caches (kit:<id>) we can't enumerate here — clear everything.
    invalidate();
    return r;
  });
