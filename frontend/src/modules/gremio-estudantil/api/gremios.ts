// CHAMADAS AO SERVIDOR: GRÊMIOS, MANDATOS, MEMBROS e ATIVIDADES.
// Cada função corresponde a uma rota de /api/gremios (veja backend/.../gremios.ts).
// Após criar/editar/excluir chamamos invalidate(...) para limpar o cache.
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { Gremio, Mandato, Membro, Atividade, GremioStatus, CargoDiretoria, GremioImportResult } from '../types';
import { GremioImportRow } from '../gremioParse';

export const getGremios = (params?: { gre?: string; municipio?: string; status?: GremioStatus }) => {
  const key = 'gremios:' + JSON.stringify(params ?? {});
  return withCache(key, () => api.get<Gremio[]>('/gremios', { params }).then((r) => r.data)).then(
    (data) => ({ data })
  );
};

export const getGremio = (id: string) =>
  withCache(`gremio:${id}`, () => api.get<Gremio>(`/gremios/${id}`).then((r) => r.data), 30_000).then(
    (data) => ({ data })
  );

export const createGremio = (data: { schoolId: string; estatutoUrl?: string; oferta?: string | null; localizacao?: 'URBANA' | 'RURAL' | null; tecnico?: string | null; status?: GremioStatus; observacao?: string }) =>
  api.post<Gremio>('/gremios', data).then((r) => { invalidate('gremios'); return r; });

export const updateGremio = (
  id: string,
  data: { estatutoUrl?: string; oferta?: string | null; localizacao?: 'URBANA' | 'RURAL' | null; tecnico?: string | null; status?: GremioStatus; observacao?: string }
) => api.put<Gremio>(`/gremios/${id}`, data).then((r) => { invalidate('gremios', `gremio:${id}`); return r; });

export const deleteGremio = (id: string) =>
  api.delete(`/gremios/${id}`).then((r) => { invalidate('gremios', `gremio:${id}`); return r; });

// Envio de arquivo do estatuto (formulário com arquivo).
export const uploadEstatuto = (gremioId: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api.post<Gremio>(`/gremios/${gremioId}/estatuto`, form).then((r) => { invalidate('gremios', `gremio:${gremioId}`); return r; });
};

export const createMandato = (
  gremioId: string,
  data: { dataPosse: string; dataVigencia: string; ataPosseUrl?: string; membros?: { nome: string; cargo: CargoDiretoria; contato?: string }[] }
) => api.post<Mandato>(`/gremios/${gremioId}/mandatos`, data).then((r) => { invalidate('gremios', `gremio:${gremioId}`); return r; });

export const updateMandato = (
  mandatoId: string,
  data: { dataPosse?: string; dataVigencia?: string; ataPosseUrl?: string }
) => api.put<Mandato>(`/gremios/mandatos/${mandatoId}`, data).then((r) => { invalidate('gremios', 'gremio:'); return r; });

export const deleteMandato = (mandatoId: string) =>
  api.delete(`/gremios/mandatos/${mandatoId}`).then((r) => { invalidate('gremios', 'gremio:'); return r; });

// Envio de arquivo da ata de posse.
export const uploadAta = (mandatoId: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api.post<Mandato>(`/gremios/mandatos/${mandatoId}/ata`, form).then((r) => { invalidate('gremios', 'gremio:'); return r; });
};

export const createMembro = (mandatoId: string, data: { nome: string; cargo: CargoDiretoria; contato?: string }) =>
  api.post<Membro>(`/gremios/mandatos/${mandatoId}/membros`, data).then((r) => { invalidate('gremios', 'gremio:'); return r; });

export const updateMembro = (
  membroId: string,
  data: { nome?: string; cargo?: CargoDiretoria; contato?: string }
) => api.put<Membro>(`/gremios/membros/${membroId}`, data).then((r) => { invalidate('gremios', 'gremio:'); return r; });

export const deleteMembro = (membroId: string) =>
  api.delete(`/gremios/membros/${membroId}`).then((r) => { invalidate('gremios', 'gremio:'); return r; });

export const createAtividade = (gremioId: string, data: { titulo: string; descricao?: string; data: string }) =>
  api.post<Atividade>(`/gremios/${gremioId}/atividades`, data).then((r) => { invalidate('gremios', `gremio:${gremioId}`); return r; });

export const updateAtividade = (
  atividadeId: string,
  data: { titulo?: string; descricao?: string; data?: string }
) => api.put<Atividade>(`/gremios/atividades/${atividadeId}`, data).then((r) => { invalidate('gremios', 'gremio:'); return r; });

export const deleteAtividade = (atividadeId: string) =>
  api.delete(`/gremios/atividades/${atividadeId}`).then((r) => { invalidate('gremios', 'gremio:'); return r; });

// Importação de planilha (só MASTER): cria escolas e grêmios novos, sem alterar os que já existem.
export const importGremios = (rows: GremioImportRow[]) =>
  api.post<GremioImportResult>('/gremios/import', { rows }).then((r) => { invalidate('gremios', 'gremio:'); return r; });
