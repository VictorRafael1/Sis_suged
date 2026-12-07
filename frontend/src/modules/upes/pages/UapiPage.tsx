// UAPI (/upes/uapi): locais onde a Universidade Aberta do Piauí oferta (ou vai ofertar) cursos, com as
// ofertas previstas de cada um. Filtros (busca, curso, território, GRE), importação de planilha (MASTER),
// histórico de importações e cadastro/edição conforme o nível de acesso (Master / Editor / Visualização).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { ACCESS_LABEL, UpesAccess } from '../access';
import { UapiLocal, UapiOferta } from '../types';
import { getLocais, deleteOfertaPrevista, deleteLocal } from '../api/uapi';
import { formatNumber } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import UapiLocalForm from '../components/UapiLocalForm';
import UapiOfertaForm from '../components/UapiOfertaForm';
import ImportUapiModal from '../components/ImportUapiModal';
import UapiHistoricoModal from '../components/UapiHistoricoModal';

const selectClass = 'border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

interface Row { local: UapiLocal; oferta: UapiOferta | null }

export default function UapiPage() {
  const { can, isMaster } = useAuth();
  // Nível de acesso do usuário (veja access.ts).
  const mode: UpesAccess = isMaster ? 'master' : can('canManageUpes') ? 'editor' : 'viewer';
  const canManage = mode !== 'viewer';

  const [locais, setLocais] = useState<UapiLocal[] | null>(null);
  const [search, setSearch] = useState('');
  const [curso, setCurso] = useState('');
  const [territorio, setTerritorio] = useState('');
  const [gre, setGre] = useState('');
  const [editingLocal, setEditingLocal] = useState<UapiLocal | 'new' | undefined>();
  const [editingOferta, setEditingOferta] = useState<{ oferta?: UapiOferta; localId?: string } | undefined>();
  const [deletingOferta, setDeletingOferta] = useState<Row | undefined>();
  const [deletingLocal, setDeletingLocal] = useState<UapiLocal | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [historico, setHistorico] = useState(false);

  const load = () => getLocais().then(setLocais);
  useEffect(() => { load(); }, []);

  // Opções dos filtros, sem repetições e em ordem alfabética.
  const options = useMemo(() => {
    const l = locais ?? [];
    const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    return {
      cursos: uniq(l.flatMap((x) => x.ofertas.map((o) => o.curso))),
      etapas: uniq(l.flatMap((x) => x.ofertas.map((o) => o.etapa))),
      territorios: uniq(l.map((x) => x.territorio)),
      gres: uniq(l.map((x) => x.gre)),
    };
  }, [locais]);

  // Uma linha por oferta (ou por local sem ofertas), já filtrada.
  const rows = useMemo<Row[]>(() => {
    const term = search.toLowerCase();
    return (locais ?? [])
      .filter((l) => !territorio || l.territorio === territorio)
      .filter((l) => !gre || l.gre === gre)
      .filter((l) => !term || `${l.nome} ${l.municipio} ${l.endereco}`.toLowerCase().includes(term))
      .flatMap<Row>((l) => {
        const ofertas = curso ? l.ofertas.filter((o) => o.curso === curso) : l.ofertas;
        if (curso && ofertas.length === 0) return [];
        return ofertas.length ? ofertas.map((o) => ({ local: l, oferta: o })) : [{ local: l, oferta: null }];
      });
  }, [locais, search, curso, territorio, gre]);

  const totals = useMemo(() => {
    const ofertas = rows.filter((r) => r.oferta);
    return {
      locais: new Set(rows.map((r) => r.local.id)).size,
      ofertas: ofertas.length,
      kits: ofertas.reduce((s, r) => s + (r.oferta!.kitsInformados ?? 0), 0),
    };
  }, [rows]);

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      if (deletingOferta?.oferta) await deleteOfertaPrevista(deletingOferta.oferta.id);
      if (deletingLocal) await deleteLocal(deletingLocal.id);
      setDeletingOferta(undefined);
      setDeletingLocal(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Novas ofertas UAPI</h1>
          <p className="text-gray-500 text-sm mt-1">
            {totals.locais} local(is) · {totals.ofertas} oferta(s) prevista(s) · {formatNumber(totals.kits)} kit(s) informado(s) na planilha
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" onClick={() => setHistorico(true)}>Histórico</Button>
          {canManage && (
            <>
              {mode === 'master' && <Button variant="secondary" onClick={() => setImporting(true)}>Importar planilha</Button>}
              <Button variant="secondary" onClick={() => setEditingLocal('new')}>+ Novo Local</Button>
              <Button onClick={() => setEditingOferta({})} disabled={!locais?.length}>+ Nova Oferta</Button>
            </>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-3" title={ACCESS_LABEL[mode].hint}>
        <span className={`inline-block px-2 py-0.5 rounded-full font-medium mr-2 ${mode === 'master' ? 'bg-amber-100 text-amber-800' : mode === 'editor' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
          {ACCESS_LABEL[mode].text}
        </span>
        {ACCESS_LABEL[mode].hint}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar local, município ou endereço..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className={selectClass} value={curso} onChange={(e) => setCurso(e.target.value)}>
          <option value="">Todos os cursos</option>
          {options.cursos.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={selectClass} value={territorio} onChange={(e) => setTerritorio(e.target.value)}>
          <option value="">Todos os territórios</option>
          {options.territorios.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={selectClass} value={gre} onChange={(e) => setGre(e.target.value)}>
          <option value="">Todas as GREs</option>
          {options.gres.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      {!locais ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm"><tbody className="divide-y divide-gray-100">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={8} />)}
          </tbody></table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          message="Nenhuma oferta encontrada"
          description={locais.length === 0 ? 'Importe as planilhas de novas ofertas da UAPI para começar' : 'Ajuste os filtros da busca'}
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Local', 'Território', 'GRE', 'Curso', 'Etapa', 'Vagas', 'Kits (planilha)', 'Kits no sistema', 'Observação', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(({ local, oferta }) => (
                <tr key={`${local.id}-${oferta?.id ?? 'sem'}`} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900 whitespace-nowrap">
                    <button className="hover:underline text-left" title={local.endereco} onClick={() => setEditingLocal(local)}>{local.nome}</button>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{local.territorio || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{local.gre || '—'}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{oferta ? `${oferta.curso}` : <span className="text-gray-400">sem oferta</span>}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{oferta?.etapa ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{oferta?.vagas ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{oferta?.kitsInformados ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    {local.school ? (
                      <Link to={`/escolas/${local.school.id}`} className="text-blue-600 hover:underline" title={local.school.name}>
                        {local.school._count.kits} kit(s)
                      </Link>
                    ) : <span className="text-gray-400" title="Vincule uma escola ao local para ver os kits cadastrados">não vinculado</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={oferta?.observacao ?? ''}>{oferta?.observacao || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      {oferta && <Button variant="ghost" size="sm" onClick={() => setEditingOferta({ oferta, localId: local.id })}>{canManage ? 'Editar' : 'Ver'}</Button>}
                      {canManage && (
                        oferta
                          ? <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeletingOferta({ local, oferta })}>Excluir</Button>
                          : <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeletingLocal(local)}>Excluir local</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro/edição de local */}
      <Modal
        open={!!editingLocal}
        onClose={() => setEditingLocal(undefined)}
        title={editingLocal === 'new' ? 'Novo local' : canManage ? 'Editar local' : 'Local'}
        size="lg"
      >
        {editingLocal && (
          <UapiLocalForm
            local={editingLocal === 'new' ? undefined : editingLocal}
            mode={mode}
            territorios={options.territorios}
            gres={options.gres}
            onSuccess={() => { setEditingLocal(undefined); load(); }}
            onCancel={() => setEditingLocal(undefined)}
          />
        )}
      </Modal>

      {/* Janela de cadastro/edição de oferta */}
      <Modal
        open={!!editingOferta}
        onClose={() => setEditingOferta(undefined)}
        title={!editingOferta?.oferta ? 'Nova oferta prevista' : canManage ? 'Editar oferta prevista' : 'Oferta prevista'}
        size="lg"
      >
        {editingOferta && (
          <UapiOfertaForm
            oferta={editingOferta.oferta}
            localId={editingOferta.localId}
            locais={locais ?? []}
            cursos={options.cursos}
            etapas={options.etapas}
            mode={mode}
            onSuccess={() => { setEditingOferta(undefined); load(); }}
            onCancel={() => setEditingOferta(undefined)}
          />
        )}
      </Modal>

      {/* Janela de importação, histórico e confirmações */}
      <ImportUapiModal open={importing} locais={locais ?? []} onClose={() => setImporting(false)} onSuccess={load} />
      <UapiHistoricoModal open={historico} canManage={mode === 'master'} onClose={() => setHistorico(false)} onChanged={load} />

      <ConfirmDialog
        open={!!deletingOferta || !!deletingLocal}
        onClose={() => { setDeletingOferta(undefined); setDeletingLocal(undefined); }}
        onConfirm={handleDelete}
        title={deletingLocal ? 'Excluir local' : 'Excluir oferta'}
        message={deletingLocal
          ? `Excluir o local "${deletingLocal.nome}"? Essa ação não pode ser desfeita.`
          : `Excluir "${deletingOferta?.oferta?.curso}" em ${deletingOferta?.local.nome}? O local é mantido. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
