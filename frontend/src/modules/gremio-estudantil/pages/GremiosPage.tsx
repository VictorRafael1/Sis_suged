// LISTA DE GRÊMIOS (/gremio-estudantil/gremios): tabela com filtros (situação, GRE, vigência, técnico, pendência, busca).
// Os filtros podem vir pela URL (ex.: ?status=ATIVO&gre=...&pendencia=ata), usados pelos cartões do dashboard.
//
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Gremio, GremioStatus, GREMIO_STATUS_OPTIONS } from '../types';
import { getGremios, deleteGremio } from '../api/gremios';
import { getMandatoAtual, isMandatoVigente, getPresidente, hasVigenciaData, formatDate, PENDENCIAS, PendenciaKey } from '../utils';
import { GRE_OPTIONS } from '@/core/types';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import Badge from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import GremioForm from '../components/gremios/GremioForm';
import ImportGremiosModal from '../components/gremios/ImportGremiosModal';

const STATUS_LABELS: Record<GremioStatus, string> = {
  ATIVO: 'Ativo',
  EM_ATUALIZACAO: 'Em atualização',
  INATIVO: 'Inativo',
};

const STATUS_BADGE: Record<GremioStatus, 'green' | 'orange' | 'gray'> = {
  ATIVO: 'green',
  EM_ATUALIZACAO: 'orange',
  INATIVO: 'gray',
};

export default function GremiosPage() {
  const { can, isMaster } = useAuth();
  // Lê os parâmetros da URL (?status=...).
  const [params] = useSearchParams();
  const [gremios, setGremios] = useState<Gremio[]>([]);
  const [filtered, setFiltered] = useState<Gremio[]>([]);
  // Valores dos filtros (iniciam com o que veio na URL).
  const [statusFilter, setStatusFilter] = useState(params.get('status') ?? '');
  const [greFilter, setGreFilter] = useState(params.get('gre') ?? '');
  const [vigenciaFilter, setVigenciaFilter] = useState(params.get('vigencia') ?? '');
  const [tecnicoFilter, setTecnicoFilter] = useState(params.get('tecnico') ?? '');
  const [pendenciaFilter, setPendenciaFilter] = useState(params.get('pendencia') ?? '');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deletingGremio, setDeletingGremio] = useState<Gremio | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => getGremios().then((r) => { setGremios(r.data); setLoading(false); });
  // Aplica os filtros e a busca sempre que algo muda.
  useEffect(() => { load(); }, []);

  useEffect(() => {
    let result = gremios;
    if (statusFilter) result = result.filter((g) => g.status === statusFilter);
    if (greFilter) result = result.filter((g) => g.school.gre === greFilter);
    if (vigenciaFilter) {
      result = result.filter((g) => {
        const m = getMandatoAtual(g.mandatos);
        if (vigenciaFilter === 'vigente') return isMandatoVigente(m);
        if (vigenciaFilter === 'vencido') return hasVigenciaData(m) && !isMandatoVigente(m);
        return !hasVigenciaData(m); // sem data
      });
    }
    if (tecnicoFilter) result = result.filter((g) => (tecnicoFilter === 'sem' ? !g.tecnico : g.tecnico === tecnicoFilter));
    if (pendenciaFilter && PENDENCIAS[pendenciaFilter as PendenciaKey]) result = result.filter(PENDENCIAS[pendenciaFilter as PendenciaKey].match);
    if (search) {
      const term = search.toLowerCase();
      result = result.filter(
        (g) => g.school.name.toLowerCase().includes(term) || g.school.municipio?.toLowerCase().includes(term) || g.school.inep.includes(term)
      );
    }
    setFiltered(result);
  }, [gremios, statusFilter, greFilter, vigenciaFilter, tecnicoFilter, pendenciaFilter, search]);

  // Técnicos que aparecem nos grêmios (para o filtro).
  const tecnicos = [...new Set(gremios.map((g) => g.tecnico).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b));

  const handleDelete = async () => {
    if (!deletingGremio) return;
    setDeleteLoading(true);
    try {
      await deleteGremio(deletingGremio.id);
      setDeletingGremio(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Grêmios Estudantis</h1>
          <p className="text-gray-500 text-sm mt-1">{gremios.length} grêmio(s) cadastrado(s)</p>
        </div>
        <div className="flex gap-2">
          {isMaster && <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar Planilha</Button>}
          {can('canManageGremios') && (
            <Button onClick={() => setModalOpen(true)}>+ Novo Grêmio</Button>
          )}
        </div>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por escola, município ou INEP..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Todas as situações</option>
          {GREMIO_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={greFilter}
          onChange={(e) => setGreFilter(e.target.value)}
        >
          <option value="">Todas as GREs</option>
          {GRE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={vigenciaFilter}
          onChange={(e) => setVigenciaFilter(e.target.value)}
        >
          <option value="">Todas as vigências</option>
          <option value="vigente">Vigente</option>
          <option value="vencido">Vencida</option>
          <option value="sem-data">Sem data de vigência</option>
        </select>
        {tecnicos.length > 0 && (
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={tecnicoFilter}
            onChange={(e) => setTecnicoFilter(e.target.value)}
          >
            <option value="">Todos os técnicos</option>
            {tecnicos.map((t) => <option key={t} value={t}>{t}</option>)}
            <option value="sem">Sem técnico</option>
          </select>
        )}
        <select
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={pendenciaFilter}
          onChange={(e) => setPendenciaFilter(e.target.value)}
        >
          <option value="">Sem filtro de pendência</option>
          {Object.entries(PENDENCIAS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
            </tbody>
          </table>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState message="Nenhum grêmio encontrado" description="Cadastre um grêmio para começar" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Escola</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">GRE</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Município</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Presidente Atual</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Vigência</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Situação</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Técnico</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((g) => {
                const mandato = getMandatoAtual(g.mandatos);
                const presidente = getPresidente(mandato);
                const vigente = isMandatoVigente(mandato);
                return (
                  <tr key={g.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link to={`/gremio-estudantil/gremios/${g.id}`} className="font-medium text-blue-600 hover:underline">
                        {g.school.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{g.school.gre}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{g.school.municipio || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{presidente?.nome ?? '—'}</td>
                    <td className="px-4 py-3">
                      {mandato && hasVigenciaData(mandato) ? (
                        <Badge
                          label={`${vigente ? 'Vigente até' : 'Vencido em'} ${formatDate(mandato.dataVigencia)}`}
                          variant={vigente ? 'green' : 'red'}
                          size="sm"
                        />
                      ) : mandato ? (
                        <span className="text-gray-400 text-xs" title="A vigência não tem data completa">
                          {mandato.vigenciaTexto ? `Informado: ${mandato.vigenciaTexto}` : 'Sem data de vigência'}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Sem mandato</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={STATUS_LABELS[g.status]} variant={STATUS_BADGE[g.status]} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-gray-500">{g.tecnico ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <Link to={`/gremio-estudantil/gremios/${g.id}`}>
                          <Button variant="ghost" size="sm">Ver</Button>
                        </Link>
                        {can('canManageGremios') && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setDeletingGremio(g)}
                          >
                            Excluir
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro de grêmio */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Novo Grêmio" size="md">
        <GremioForm onSuccess={() => { setModalOpen(false); load(); }} onCancel={() => setModalOpen(false)} />
      </Modal>

      {/* Importação de planilha (só MASTER) */}
      {isMaster && (
        <ImportGremiosModal open={importOpen} gremios={gremios} onClose={() => setImportOpen(false)} onSuccess={load} />
      )}

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={!!deletingGremio}
        onClose={() => setDeletingGremio(undefined)}
        onConfirm={handleDelete}
        title="Excluir Grêmio"
        message={`Excluir o grêmio de ${deletingGremio?.school.name}? Todo o histórico de mandatos e atividades também será removido.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
