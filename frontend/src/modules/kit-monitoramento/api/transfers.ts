// CHAMADAS AO SERVIDOR: HISTÓRICO DE TRANSFERÊNCIAS e ESTATÍSTICAS do dashboard.
//
import api from '@/core/api/client';
import { TransferRecord } from '../types';
import { withCache } from '@/core/api/cache';

export const getTransfers = (params?: {
  kitModelId?: string;
  schoolId?: string;
  dateFrom?: string;
  dateTo?: string;
}) => {
  const key = 'transfers:' + JSON.stringify(params ?? {});
  return withCache(key, () => api.get<TransferRecord[]>('/transfers', { params }).then((r) => r.data)).then(
    (data) => ({ data })
  );
};

// Números do Dashboard de Kits (cache de 30 s).
export const getStats = () =>
  withCache('stats', () => api.get<import('../types').Stats>('/stats').then((r) => r.data), 30_000).then((data) => ({ data }));
