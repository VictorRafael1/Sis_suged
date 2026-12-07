// LISTA DE KITS (/monitoramento-kits/kits): tabela com busca por código e filtros por modelo e escola.
// Permite cadastrar kit, importar planilha e excluir (MASTER pode excluir todos).
//
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Kit, KitModel } from '../types';
import { School } from '@/core/types';
import { getKits, getKitModels, deleteKit, deleteAllKits } from '../api/kits';
import { getSchools } from '@/core/api/schools';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import KitForm from '../components/kits/KitForm';
import ImportKitsModal from '../components/kits/ImportKitsModal';
import Badge, { getModelColor } from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';

export default function KitsPage() {
  const { isMaster } = useAuth();
  // kits = todos | filtered = o que aparece depois dos filtros | models/schools = opções dos filtros
  const [kits, setKits] = useState<Kit[]>([]);
  const [filtered, setFiltered] = useState<Kit[]>([]);
  const [models, setModels] = useState<KitModel[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  // Valores dos filtros e da busca.
  const [modelFilter, setModelFilter] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [search, setSearch] = useState('');
  // Controle das janelas (novo kit, importar, excluir um, excluir todos).
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deletingKit, setDeletingKit] = useState<Kit | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleteAllLoading, setDeleteAllLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => getKits().then((r) => setKits(r.data));

  // Ao abrir: carrega kits, modelos e escolas de uma vez.
  useEffect(() => {
    Promise.all([getKits(), getKitModels(), getSchools()]).then(([kitsRes, modelsRes, schoolsRes]) => {
      setKits(kitsRes.data);
      setModels(modelsRes.data);
      setSchools(schoolsRes.data);
      setLoading(false);
    });
  }, []);

  // Aplica busca e filtros sempre que algum deles muda.
  useEffect(() => {
    let result = kits;
    if (modelFilter) result = result.filter((k) => k.kitModelId === modelFilter);
    if (schoolFilter) result = result.filter((k) => k.schoolId === schoolFilter);
    if (search) result = result.filter((k) => (k.code ?? k.id).toLowerCase().includes(search.toLowerCase()));
    setFiltered(result);
  }, [kits, modelFilter, schoolFilter, search]);

  // Exclui TODOS os kits (somente MASTER).
  const handleDeleteAll = async () => {
    setDeleteAllLoading(true);
    try {
      await deleteAllKits();
      setDeleteAllOpen(false);
      load();
    } finally {
      setDeleteAllLoading(false);
    }
  };

  // Exclui um kit.
  const handleDelete = async () => {
    if (!deletingKit) return;
    setDeleteLoading(true);
    try {
      await deleteKit(deletingKit.id);
      setDeletingKit(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kits</h1>
          <p className="text-gray-500 text-sm mt-1">{kits.length} kit(s) cadastrado(s)</p>
        </div>
        <div className="flex gap-2">
          {isMaster && <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar Planilha</Button>}
          {isMaster && (
            <Button variant="secondary" className="text-red-600 hover:bg-red-50 border-red-200" onClick={() => setDeleteAllOpen(true)}>Excluir todos</Button>
          )}
          <Button onClick={() => setModalOpen(true)}>+ Novo Kit</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-52 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por código..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Código</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Modelo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Escola Atual</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Equipamentos</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Transf.</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
            </tbody>
          </table>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState message="Nenhum kit encontrado" description="Cadastre um kit para começar" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Código</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Modelo</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Escola Atual</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Equipamentos</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Transf.</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((kit) => (
                <tr key={kit.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link to={`/monitoramento-kits/kits/${kit.id}`} className="font-mono text-sm font-semibold text-blue-600 hover:underline">
                      {kit.code ?? kit.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={kit.kitModel.name} variant={getModelColor(kit.kitModel.name)} />
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    <Link to={`/escolas/${kit.schoolId}`} className="hover:underline">
                      {kit.school?.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{kit.equipment?.length ?? 0} itens</td>
                  <td className="px-4 py-3 text-center text-gray-500">{kit._count?.transfers ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Link to={`/monitoramento-kits/kits/${kit.id}`}>
                        <Button variant="ghost" size="sm">Ver</Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeletingKit(kit)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro de kit */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Novo Kit" size="lg">
        <KitForm onSuccess={() => { setModalOpen(false); load(); }} onCancel={() => setModalOpen(false)} />
      </Modal>

      {/* Janela de importação de planilha */}
      <ImportKitsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => { setImportOpen(false); load(); }}
      />

      {/* Confirmação de exclusão de um kit */}
      <ConfirmDialog
        open={!!deletingKit}
        onClose={() => setDeletingKit(undefined)}
        onConfirm={handleDelete}
        title="Excluir Kit"
        message={`Excluir o kit ${deletingKit?.code ?? deletingKit?.id.slice(0, 8)}? O histórico de transferências também será removido.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />

      {/* Confirmação de exclusão de todos os kits */}
      <ConfirmDialog
        open={deleteAllOpen}
        onClose={() => setDeleteAllOpen(false)}
        onConfirm={handleDeleteAll}
        title="Excluir todos os kits"
        message={`Isso removerá todos os ${kits.length} kit(s) e todo o histórico de transferências. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir todos"
        loading={deleteAllLoading}
      />
    </div>
  );
}
