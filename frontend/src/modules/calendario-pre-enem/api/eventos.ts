// CHAMADAS AO SERVIDOR: EVENTOS DO CALENDÁRIO PRÉ-ENEM — listar, criar, editar, excluir.
//
import api from '@/core/api/client';
import { withCache, invalidate } from '@/core/api/cache';
import { Evento, EventoInput } from '../types';

export const getEventos = () =>
  withCache('calendario-pre-enem:eventos', () => api.get<Evento[]>('/calendario-pre-enem/eventos').then((r) => r.data));

export const createEvento = (data: EventoInput) =>
  api.post<Evento>('/calendario-pre-enem/eventos', data).then((r) => { invalidate('calendario-pre-enem'); return r; });

export const updateEvento = (id: string, data: EventoInput) =>
  api.put<Evento>(`/calendario-pre-enem/eventos/${id}`, data).then((r) => { invalidate('calendario-pre-enem'); return r; });

export const deleteEvento = (id: string) =>
  api.delete(`/calendario-pre-enem/eventos/${id}`).then((r) => { invalidate('calendario-pre-enem'); return r; });
