// CHAMADAS AO SERVIDOR: GESTÃO ESCOLAR — listar registros e (só MASTER) ver CPF/matrícula de um registro.
//
import api from '@/core/api/client';
import { withCache } from '@/core/api/cache';
import { DadosPessoais, Registro } from '../types';

export const getRegistros = () =>
  withCache('gestao-escolar:registros', () => api.get<Registro[]>('/gestao-escolar/registros').then((r) => r.data));

// Sem cache de propósito: dado pessoal não deve ficar guardado no navegador.
export const getDadosPessoais = (id: string) =>
  api.get<DadosPessoais>(`/gestao-escolar/registros/${id}/pessoal`).then((r) => r.data);
