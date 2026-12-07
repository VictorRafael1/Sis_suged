// TELA DE ESCOLAS (/escolas): lista com busca e filtro por GRE, cadastro, edição, exclusão,
// importação de planilha e ferramentas de manutenção (remover duplicadas, preencher municípios/localização).
// Botões de exclusão em massa aparecem só para o MASTER.
//
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { School, GRE_OPTIONS } from '@/core/types';
import { getSchools, deleteSchool, bulkDeleteSchools, deleteAllSchools, removeDuplicateSchools, fillMunicipios } from '@/core/api/schools';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import SchoolForm from '@/core/components/schools/SchoolForm';
import EmptyState from '@/core/components/ui/EmptyState';
import ImportSchoolsModal from '@/core/components/schools/ImportSchoolsModal';
import FillLocationModal from '@/core/components/schools/FillLocationModal';
import { SkeletonRow } from '@/core/components/ui/Skeleton';

export default function SchoolsPage() {
  const { isMaster } = useAuth();
  // ESTADOS (a "memória" da tela): lista completa, lista filtrada, texto de busca, filtro de GRE...
  const [schools, setSchools] = useState<School[]>([]);
  const [filtered, setFiltered] = useState<School[]>([]);
  const [search, setSearch] = useState('');
  const [greFilter, setGreFilter] = useState('');
  // Controle das janelas: cadastro/edição, exclusão, importação, preencher localização.
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | undefined>();
  const [deletingSchool, setDeletingSchool] = useState<School | undefined>();
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [fillLocationOpen, setFillLocationOpen] = useState(false);
  // Escolas marcadas nas caixinhas (para excluir várias de uma vez).
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkError, setBulkError] = useState('');
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [deleteAllLoading, setDeleteAllLoading] = useState(false);
  // Estados das ferramentas "Remover duplicadas" e "Preencher municípios" (com barra de progresso).
  const [dedupConfirm, setDedupConfirm] = useState(false);
  const [dedupLoading, setDedupLoading] = useState(false);
  const [dedupResult, setDedupResult] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [filling, setFilling] = useState(false);
  const [fillProgress, setFillProgress] = useState<{ processed: number; updated: number; skippedNoCoords: number; total: number; done: boolean } | null>(null);
  const fillCancelRef = useRef(false);

  // Busca as escolas no servidor e desmarca as seleções.
  const load = () => getSchools().then((r) => { setSchools(r.data); setSelected(new Set()); });

  const allFilteredSelected = filtered.length > 0 && filtered.every((s) => selected.has(s.id));

  // Marca/desmarca todas as escolas que estão na lista filtrada.
  const toggleAll = () => {
    if (allFilteredSelected) {
      setSelected((prev) => { const n = new Set(prev); filtered.forEach((s) => n.delete(s.id)); return n; });
    } else {
      setSelected((prev) => { const n = new Set(prev); filtered.forEach((s) => n.add(s.id)); return n; });
    }
  };

  // Marca/desmarca uma escola.
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  // Remove escolas duplicadas (mantém a que tem mais kits).
  const handleDedup = async () => {
    setDedupLoading(true);
    try {
      const res = await removeDuplicateSchools();
      setDedupConfirm(false);
      setDedupResult(res.data.removed);
      load();
    } finally {
      setDedupLoading(false);
    }
  };

  // Exclui TODAS as escolas (MASTER).
  const handleDeleteAll = async () => {
    setDeleteAllLoading(true);
    try {
      await deleteAllSchools();
      setDeleteAllConfirm(false);
      load();
    } finally {
      setDeleteAllLoading(false);
    }
  };

  // Exclui as escolas selecionadas (MASTER). Se algumas tiverem kits/grêmio, mostra o erro.
  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    setBulkDeleting(true);
    setBulkError('');
    try {
      await bulkDeleteSchools(Array.from(selected));
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setBulkError(e.response?.data?.error ?? 'Erro ao excluir escolas');
    } finally {
      setBulkDeleting(false);
    }
  };

  // Preenche o município de todas as escolas em lotes de 5; pode ser cancelado (fillCancelRef).
  const handleFillMunicipios = async () => {
    setFilling(true);
    fillCancelRef.current = false;
    setFillProgress(null);
    let offset = 0;
    while (!fillCancelRef.current) {
      try {
        const res = await fillMunicipios(offset);
        setFillProgress(res.data);
        if (res.data.done) {
          load();
          break;
        }
        offset = res.data.processed;
      } catch {
        break;
      }
    }
    setFilling(false);
  };

  // Ao abrir a página: carrega as escolas.
  useEffect(() => { load().then(() => setLoading(false)); }, []);

  // Sempre que a busca ou o filtro mudam, recalcula a lista exibida (por nome/INEP e por GRE).
  useEffect(() => {
    let result = schools;
    if (search) result = result.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()) || s.inep.includes(search));
    if (greFilter) result = result.filter((s) => s.gre === greFilter);
    setFiltered(result);
  }, [schools, search, greFilter]);

  // Exclui uma escola; se o servidor recusar (ela tem kits ou grêmio), mostra o motivo.
  const handleDelete = async () => {
    if (!deletingSchool) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteSchool(deletingSchool.id);
      setDeletingSchool(undefined);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setDeleteError(e.response?.data?.error ?? 'Erro ao excluir');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Escolas</h1>
          <p className="text-gray-500 text-sm mt-1">{schools.length} escola(s) cadastrada(s)</p>
        </div>
        {/* Botões do topo (alguns só aparecem para MASTER) */}
        <div className="flex gap-2 items-center">
          {isMaster && selected.size > 0 && (
            <Button
              variant="ghost"
              className="text-red-600 hover:bg-red-50 border border-red-200"
              onClick={handleBulkDelete}
              loading={bulkDeleting}
            >
              Excluir {selected.size} selecionada(s)
            </Button>
          )}
          <Button
            variant="ghost"
            className="text-orange-600 hover:bg-orange-50 border border-orange-200"
            onClick={() => setDedupConfirm(true)}
          >
            Remover duplicadas
          </Button>
          <Button
            variant="ghost"
            className="text-blue-600 hover:bg-blue-50 border border-blue-200"
            onClick={handleFillMunicipios}
            disabled={filling}
            title="Descobre o município das escolas sem esse dado, a partir das coordenadas salvas"
          >
            {filling ? 'Preenchendo...' : 'Preencher municípios'}
          </Button>
          {isMaster && (
            <Button
              variant="ghost"
              className="text-blue-600 hover:bg-blue-50 border border-blue-200"
              onClick={() => setFillLocationOpen(true)}
              title="Preenche Município e Coordenadas de escolas já cadastradas a partir de uma planilha, casando pelo nome"
            >
              Preencher localização por planilha
            </Button>
          )}
          {isMaster && (
            <Button
              variant="ghost"
              className="text-red-600 hover:bg-red-50 border border-red-200"
              onClick={() => setDeleteAllConfirm(true)}
            >
              Excluir todas
            </Button>
          )}
          {isMaster && (
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              Importar Planilha
            </Button>
          )}
          <Button onClick={() => { setEditingSchool(undefined); setModalOpen(true); }}>
            + Nova Escola
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 max-w-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por nome ou INEP..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={greFilter}
          onChange={(e) => setGreFilter(e.target.value)}
        >
          <option value="">Todas as GREs</option>
          {GRE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {bulkError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
          {bulkError}
          <button className="ml-2 underline" onClick={() => setBulkError('')}>Fechar</button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 w-8"></th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Escola</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">INEP</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">GRE</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Diretor(a)</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Kits</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
            </tbody>
          </table>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState message="Nenhuma escola encontrada" description="Cadastre uma escola para começar" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 w-8">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    className="rounded border-gray-300 text-blue-600 cursor-pointer"
                  />
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Escola</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">INEP</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">GRE</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Diretor(a)</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Kits</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((school) => (
                <tr key={school.id} className={`hover:bg-gray-50 ${selected.has(school.id) ? 'bg-blue-50' : ''}`}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(school.id)}
                      onChange={() => toggleOne(school.id)}
                      className="rounded border-gray-300 text-blue-600 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/escolas/${school.id}`} className="font-medium text-blue-600 hover:underline">
                      {school.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-600">{school.inep}</td>
                  <td className="px-4 py-3 text-gray-600">{school.gre}</td>
                  <td className="px-4 py-3 text-gray-600">
                    <div>{school.principalName}</div>
                    <div className="text-xs text-gray-400">{school.principalPhone}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      {school._count?.kits ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditingSchool(school); setModalOpen(true); }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => { setDeletingSchool(school); setDeleteError(''); }}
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

      {/* Janela de cadastro/edição de escola */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSchool ? 'Editar Escola' : 'Nova Escola'}
        size="lg"
      >
        <SchoolForm
          school={editingSchool}
          onSuccess={() => { setModalOpen(false); load(); }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Janela de importação de planilha */}
      <ImportSchoolsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => { setImportOpen(false); load(); }}
      />

      {/* Janela de "preencher localização por planilha" */}
      <FillLocationModal
        open={fillLocationOpen}
        onClose={() => setFillLocationOpen(false)}
        onSuccess={() => load()}
      />

      {/* Confirmação de "remover duplicadas" */}
      <ConfirmDialog
        open={dedupConfirm}
        onClose={() => setDedupConfirm(false)}
        onConfirm={handleDedup}
        title="Remover escolas duplicadas"
        message="Escolas com o mesmo nome serão identificadas. Será mantida a que tiver mais kits; as demais (e seus kits) serão apagadas permanentemente."
        confirmLabel="Remover duplicadas"
        loading={dedupLoading}
      />

      {/* Resultado da remoção de duplicadas */}
      {dedupResult !== null && (
        <ConfirmDialog
          open
          onClose={() => setDedupResult(null)}
          onConfirm={() => setDedupResult(null)}
          title="Concluído"
          message={dedupResult === 0 ? 'Nenhuma escola duplicada encontrada.' : `${dedupResult} escola(s) duplicada(s) removida(s) com sucesso.`}
          confirmLabel="OK"
        />
      )}

      <ConfirmDialog
        open={deleteAllConfirm}
        onClose={() => setDeleteAllConfirm(false)}
        onConfirm={handleDeleteAll}
        title="Excluir todas as escolas"
        message="Isso irá remover TODAS as escolas, kits e transferências do sistema. Esta ação não pode ser desfeita."
        confirmLabel="Excluir tudo"
        loading={deleteAllLoading}
      />

      {/* Confirmação de exclusão de uma escola (ou aviso de erro) */}
      {deletingSchool && (
        deleteError ? (
          <Modal open onClose={() => setDeletingSchool(undefined)} title="Não é possível excluir" size="sm">
            <p className="text-sm text-red-600 mb-4">{deleteError}</p>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setDeletingSchool(undefined)}>Fechar</Button>
            </div>
          </Modal>
        ) : (
          <ConfirmDialog
            open
            onClose={() => setDeletingSchool(undefined)}
            onConfirm={handleDelete}
            title="Excluir Escola"
            message={`Tem certeza que deseja excluir "${deletingSchool.name}"?`}
            confirmLabel="Excluir"
            loading={deleteLoading}
          />
        )
      )}

      {/* Janela de progresso do "Preencher municípios" */}
      {(filling || fillProgress) && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[2000]">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80 space-y-4">
            <h3 className="font-semibold text-gray-900">Preenchendo municípios</h3>
            <p className="text-sm text-gray-500">
              Descobrindo o município pelas coordenadas de cada escola via Nominatim (1 escola/seg).
            </p>
            {fillProgress && (
              <>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${Math.round((fillProgress.processed / fillProgress.total) * 100)}%` }}
                  />
                </div>
                <p className="text-sm text-gray-700">
                  {fillProgress.processed} / {fillProgress.total} escolas
                  {' — '}<span className="text-green-600 font-medium">{fillProgress.updated} preenchidas</span>
                  {fillProgress.skippedNoCoords > 0 && (
                    <> — <span className="text-gray-400">{fillProgress.skippedNoCoords} sem coordenada</span></>
                  )}
                </p>
                {fillProgress.done && (
                  <p className="text-sm font-medium text-green-700">Concluído!</p>
                )}
              </>
            )}
            {!fillProgress?.done && (
              <button
                onClick={() => { fillCancelRef.current = true; }}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Cancelar
              </button>
            )}
            {fillProgress?.done && (
              <button
                onClick={() => setFillProgress(null)}
                className="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700"
              >
                Fechar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
