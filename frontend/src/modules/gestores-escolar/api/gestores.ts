// CHAMADAS AO SERVIDOR: GESTORES ESCOLAR — listar, criar, editar e excluir.
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { Gestor, GestorInput } from '../types';

export const getGestores = () =>
  withCache('gestores-escolar:gestores', () => api.get<Gestor[]>('/gestores-escolar/gestores').then((r) => r.data));

export const createGestor = (data: Partial<GestorInput>) =>
  api.post<Gestor>('/gestores-escolar/gestores', data).then((r) => { invalidate('gestores-escolar'); return r; });

export const updateGestor = (id: string, data: Partial<GestorInput>) =>
  api.put<Gestor>(`/gestores-escolar/gestores/${id}`, data).then((r) => { invalidate('gestores-escolar'); return r; });

export const deleteGestor = (id: string) =>
  api.delete(`/gestores-escolar/gestores/${id}`).then((r) => { invalidate('gestores-escolar'); return r; });
