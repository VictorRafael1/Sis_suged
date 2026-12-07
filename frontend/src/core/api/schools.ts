// CHAMADAS AO SERVIDOR PARA ESCOLAS
// Funções que a tela usa para listar, criar, editar, excluir e importar escolas.
// As consultas de leitura usam cache; depois de uma alteração chamamos invalidate(...)
// para a lista ser buscada de novo (senão a tela mostraria dado antigo por até 1 minuto).
//
import api from '@/core/api/client';
import { School } from '@/core/types';
import { withCache, invalidate } from '@/core/api/cache';

export const getSchools = (params?: { gre?: string; name?: string; inep?: string }) =>
  withCache('schools', () => api.get<School[]>('/schools', { params }).then((r) => r.data)).then(
    (data) => ({ data })
  );

export const getSchool = (id: string) =>
  withCache(`school:${id}`, () => api.get<School>(`/schools/${id}`).then((r) => r.data), 30_000).then(
    (data) => ({ data })
  );

export const createSchool = (data: Omit<School, 'id' | 'createdAt' | 'updatedAt' | '_count' | 'kits'>) =>
  api.post<School>('/schools', data).then((r) => { invalidate('schools'); return r; });

export const updateSchool = (id: string, data: Omit<School, 'id' | 'createdAt' | 'updatedAt' | '_count' | 'kits'>) =>
  api.put<School>(`/schools/${id}`, data).then((r) => { invalidate('schools', `school:${id}`); return r; });

export const deleteSchool = (id: string) =>
  api.delete(`/schools/${id}`).then((r) => { invalidate('schools', `school:${id}`); return r; });

// Importação em lote (planilha).
export const importSchools = (rows: Omit<School, 'id' | 'createdAt' | 'updatedAt' | '_count' | 'kits'>[]) =>
  api.post<{ imported: number; skippedInvalid: number; skippedDuplicate: number; errors: string[] }>('/schools/import', rows).then((r) => {
    invalidate('schools');
    return r;
  });

export const removeDuplicateSchools = () =>
  api.post<{ removed: number }>('/schools/remove-duplicates').then((r) => {
    invalidate('schools', 'kits', 'stats');
    return r;
  });

export const deleteAllSchools = () =>
  api.delete('/schools/all').then((r) => { invalidate('schools', 'kits', 'stats', 'transfers'); return r; });

export const bulkDeleteSchools = (ids: string[]) =>
  api.delete<{ deleted: number }>('/schools/bulk', { data: { ids } }).then((r) => {
    invalidate('schools');
    return r;
  });

// Ajustes de localização feitos aos poucos (lotes de 5), porque o serviço de mapas limita pedidos.
export const refineLocations = (offset: number, limit = 5) =>
  api.post<{ processed: number; updated: number; total: number; done: boolean }>(
    '/schools/refine-locations',
    { offset, limit },
    { timeout: 30000 }
  );

export const fillMunicipios = (offset: number, limit = 5) =>
  api.post<{ processed: number; updated: number; skippedNoCoords: number; total: number; done: boolean }>(
    '/schools/fill-municipios',
    { offset, limit },
    { timeout: 30000 }
  ).then((r) => { invalidate('schools', 'stats'); return r; });

export const fillLocation = (
  rows: { name: string; inep?: string; municipio?: string; lat?: number; lng?: number }[],
  overwrite = false
) =>
  api.post<{ updated: number; alreadyFilled: number; notFound: number; ambiguous: number; errors: string[] }>(
    '/schools/fill-location',
    rows,
    { timeout: 60000, params: { overwrite } }
  ).then((r) => { invalidate('schools', 'stats'); return r; });
