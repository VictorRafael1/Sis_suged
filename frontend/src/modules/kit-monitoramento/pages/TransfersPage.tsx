// HISTÓRICO DE TRANSFERÊNCIAS (/monitoramento-kits/transferencias): lista as transferências com filtros
// por modelo, escola e período, e o botão "+ Nova Transferência".
//
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TransferRecord, KitModel } from '../types';
import { School } from '@/core/types';
import { getTransfers } from '../api/transfers';
import { getKitModels } from '../api/kits';
import { getSchools } from '@/core/api/schools';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';
import Button from '@/core/components/ui/Button';
import NewTransferModal from '../components/transfers/NewTransferModal';
import { SkeletonRow } from '@/core/components/ui/Skeleton';

export default function TransfersPage() {
  // Dados e filtros da tela.
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [models, setModels] = useState<KitModel[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [modelFilter, setModelFilter] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [newTransferOpen, setNewTransferOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Busca as transferências já aplicando os filtros escolhidos.
  const load = () =>
    getTransfers({
      kitModelId: modelFilter || undefined,
      schoolId: schoolFilter || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }).then((r) => setTransfers(r.data));

  // Ao abrir: carrega modelos, escolas e transferências.
  useEffect(() => {
    Promise.all([getKitModels(), getSchools(), getTransfers()]).then(([modelsRes, schoolsRes, transfersRes]) => {
      setModels(modelsRes.data);
      setSchools(schoolsRes.data);
      setTransfers(transfersRes.data);
      setLoading(false);
    });
  }, []);

  // Quando um filtro muda: busca de novo no servidor.
  useEffect(() => {
    if (!loading) load();
  }, [modelFilter, schoolFilter, dateFrom, dateTo]);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transferências</h1>
          <p className="text-gray-500 text-sm mt-1">{transfers.length} registro(s) encontrado(s)</p>
        </div>
        <Button onClick={() => setNewTransferOpen(true)}>+ Nova Transferência</Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
        >
          <option value="">Todos os modelos</option>
          {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
        >
          <option value="">Todas as escolas</option>
          {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input
          type="date"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <input
          type="date"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
        {(modelFilter || schoolFilter || dateFrom || dateTo) && (
          <button
            onClick={() => { setModelFilter(''); setSchoolFilter(''); setDateFrom(''); setDateTo(''); }}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Data</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Kit</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Modelo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Origem</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Destino</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Obs.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
            </tbody>
          </table>
        </div>
      ) : transfers.length === 0 ? (
        <EmptyState message="Nenhuma transferência encontrada" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Data</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Kit</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Modelo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Origem</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Destino</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Obs.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transfers.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {new Date(t.transferDate).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/monitoramento-kits/kits/${t.kitId}`} className="font-mono text-sm font-semibold text-blue-600 hover:underline">
                      {t.kit?.code ?? t.kitId.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {t.kit?.kitModel && (
                      <Badge label={t.kit.kitModel.name} variant={getModelColor(t.kit.kitModel.name)} size="sm" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{t.fromSchoolName}</td>
                  <td className="px-4 py-3 text-gray-700">{t.toSchoolName}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{t.notes ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de nova transferência (3 passos) */}
      <NewTransferModal
        open={newTransferOpen}
        onClose={() => setNewTransferOpen(false)}
        onSuccess={() => { setNewTransferOpen(false); load(); }}
      />
    </div>
  );
}
