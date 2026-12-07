// DETALHE DE UM GRÊMIO (/gremio-estudantil/gremios/:id): dados do grêmio, estatuto, MANDATO ATUAL com a
// diretoria, histórico de mandatos anteriores e atividades. Quem tem a permissão "canManageGremios"
// vê os botões de editar/excluir/adicionar.
//
import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Gremio, Mandato, Membro, Atividade, GremioStatus, CargoDiretoria, CARGO_OPTIONS } from '../types';
import {
  getGremio, deleteGremio, deleteMandato, createMembro, updateMembro, deleteMembro, deleteAtividade, uploadAta,
} from '../api/gremios';
import { isMandatoVigente, isUploadedDocument, sortMandatos, hasVigenciaData, formatDate } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import Badge from '@/core/components/ui/Badge';
import EmptyState from '@/core/components/ui/EmptyState';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import GremioForm from '../components/gremios/GremioForm';
import MandatoForm from '../components/gremios/MandatoForm';
import AtividadeForm from '../components/gremios/AtividadeForm';

const STATUS_LABELS: Record<GremioStatus, string> = {
  ATIVO: 'Ativo',
  EM_ATUALIZACAO: 'Em atualização',
  INATIVO: 'Inativo',
};

// Cor da etiqueta de cada situação.
const STATUS_BADGE: Record<GremioStatus, 'green' | 'orange' | 'gray'> = {
  ATIVO: 'green',
  EM_ATUALIZACAO: 'orange',
  INATIVO: 'gray',
};

const CARGO_LABELS: Record<CargoDiretoria, string> = {
  PRESIDENTE: 'Presidente',
  VICE_PRESIDENTE: 'Vice-presidente',
  SECRETARIO: 'Secretário(a)',
  TESOUREIRO: 'Tesoureiro(a)',
  OUTRO: 'Outro',
};

const CARGO_SELECT_OPTIONS = CARGO_OPTIONS.map((c) => ({ value: c, label: CARGO_LABELS[c] }));

interface MembroModalState {
  mandatoId: string;
  membro?: Membro;
}

// Formulário pequeno para adicionar/editar um membro da diretoria.
function MembroModalForm({ state, onSuccess, onCancel }: { state: MembroModalState; onSuccess: () => void; onCancel: () => void }) {
  const [nome, setNome] = useState(state.membro?.nome ?? '');
  const [cargo, setCargo] = useState<CargoDiretoria>(state.membro?.cargo ?? 'OUTRO');
  const [contato, setContato] = useState(state.membro?.contato ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setError('Informe o nome'); return; }
    setLoading(true);
    try {
      if (state.membro) await updateMembro(state.membro.id, { nome, cargo, contato: contato || undefined });
      else await createMembro(state.mandatoId, { nome, cargo, contato: contato || undefined });
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error ?? 'Erro ao salvar membro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}
      <Input label="Nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
      <Select label="Cargo" required value={cargo} onChange={(e) => setCargo(e.target.value as CargoDiretoria)} options={CARGO_SELECT_OPTIONS} />
      <Input label="Contato" value={contato} onChange={(e) => setContato(e.target.value)} placeholder="(86) 99999-9999" />
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>{state.membro ? 'Salvar' : 'Adicionar'}</Button>
      </div>
    </form>
  );
}

export default function GremioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { can } = useAuth();
  const [gremio, setGremio] = useState<Gremio | null>(null);
  // Controle de todas as janelas e confirmações desta página.
  const [editGremioOpen, setEditGremioOpen] = useState(false);
  const [newMandatoOpen, setNewMandatoOpen] = useState(false);
  const [deletingMandato, setDeletingMandato] = useState<Mandato | undefined>();
  const [membroModal, setMembroModal] = useState<MembroModalState | null>(null);
  const [deletingMembro, setDeletingMembro] = useState<Membro | undefined>();
  const [atividadeModal, setAtividadeModal] = useState<{ open: boolean; atividade?: Atividade }>({ open: false });
  const [deletingAtividade, setDeletingAtividade] = useState<Atividade | undefined>();
  const [deleteGremioOpen, setDeleteGremioOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [ataUploading, setAtaUploading] = useState(false);

  const load = () => { if (id) getGremio(id).then((r) => setGremio(r.data)); };
  useEffect(() => { load(); }, [id]);

  if (!gremio) return <div className="p-8 text-gray-500">Carregando...</div>;

  // Tem permissão para alterar? (controla a exibição dos botões)
  const canManage = can('canManageGremios');
  // mandatoAtual = o mais recente | mandatosAnteriores = os demais.
  const mandatos = sortMandatos(gremio.mandatos ?? []);
  const mandatoAtual = mandatos[0];
  const mandatosAnteriores = mandatos.slice(1);

  // Executa uma ação (excluir etc.) mostrando "carregando" e recarregando a tela depois.
  const runAction = async (fn: () => Promise<unknown>, after: () => void) => {
    setActionLoading(true);
    try {
      await fn();
      after();
    } finally {
      setActionLoading(false);
    }
  };

  // Envia o arquivo da ata de posse de um mandato.
  const handleUploadAta = async (mandatoId: string, file: File) => {
    setAtaUploading(true);
    try {
      await uploadAta(mandatoId, file);
      load();
    } finally {
      setAtaUploading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-2">
        <Link to="/gremio-estudantil/gremios" className="text-sm text-gray-400 hover:text-gray-600">← Grêmios</Link>
      </div>

      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-gray-900">{gremio.school.name}</h1>
            <Badge label={STATUS_LABELS[gremio.status]} variant={STATUS_BADGE[gremio.status]} />
          </div>
          <p className="text-sm text-gray-500">
            <Link to={`/escolas/${gremio.schoolId}`} className="hover:underline">{gremio.school.gre}</Link>
            {gremio.school.municipio && ` · ${gremio.school.municipio}`}
            {gremio.localizacao && ` · ${gremio.localizacao === 'RURAL' ? 'Rural' : 'Urbana'}`}
            {gremio.oferta && ` · ${gremio.oferta}`}
            {gremio.tecnico && ` · Técnico: ${gremio.tecnico}`}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditGremioOpen(true)}>Editar</Button>
            <Button variant="secondary" className="text-red-600 hover:bg-red-50 border-red-200" onClick={() => setDeleteGremioOpen(true)}>
              Excluir Grêmio
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Estatuto</h3>
          {gremio.estatutoUrl ? (
            <a href={gremio.estatutoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline break-all">
              {isUploadedDocument(gremio.estatutoUrl) ? 'Ver arquivo enviado' : gremio.estatutoUrl}
            </a>
          ) : (
            <p className="text-sm text-gray-400">Nenhum documento cadastrado</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Observação</h3>
          <p className="text-sm text-gray-600">{gremio.observacao || <span className="text-gray-400">Nenhuma observação</span>}</p>
        </div>
      </div>

      {/* Mandato atual */}
      <div className="bg-white rounded-xl border border-gray-200 mb-8">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Diretoria Atual</h3>
          {canManage && (
            <Button size="sm" onClick={() => setNewMandatoOpen(true)}>+ Novo Mandato</Button>
          )}
        </div>
        {!mandatoAtual ? (
          <EmptyState message="Nenhum mandato registrado" description="Registre a posse da diretoria para começar" />
        ) : (
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-gray-600">
                {mandatoAtual.dataPosse ? (
                  <>Posse em <strong>{formatDate(mandatoAtual.dataPosse)}</strong>{' · '}</>
                ) : null}
                {hasVigenciaData(mandatoAtual) ? (
                  <Badge
                    label={isMandatoVigente(mandatoAtual) ? `Vigente até ${formatDate(mandatoAtual.dataVigencia)}` : `Vencido em ${formatDate(mandatoAtual.dataVigencia)}`}
                    variant={isMandatoVigente(mandatoAtual) ? 'green' : 'red'}
                    size="sm"
                  />
                ) : (
                  <Badge label="Vigência sem data completa" variant="gray" size="sm" />
                )}
                {mandatoAtual.vigenciaTexto && (
                  <span className="ml-2 text-xs text-gray-400">Informado na planilha: “{mandatoAtual.vigenciaTexto}”</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {mandatoAtual.ataPosseUrl && (
                  <a href={mandatoAtual.ataPosseUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">
                    {isUploadedDocument(mandatoAtual.ataPosseUrl) ? 'Ver arquivo da ata' : 'Ver ata de posse'}
                  </a>
                )}
                {canManage && (
                  <label className="text-xs text-blue-600 hover:underline cursor-pointer">
                    {ataUploading ? 'Enviando...' : mandatoAtual.ataPosseUrl ? 'Trocar ata' : 'Enviar ata'}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      className="hidden"
                      disabled={ataUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) handleUploadAta(mandatoAtual.id, file);
                      }}
                    />
                  </label>
                )}
                {canManage && (
                  <button
                    className="text-xs text-red-500 hover:underline"
                    onClick={() => setDeletingMandato(mandatoAtual)}
                  >
                    Excluir mandato
                  </button>
                )}
              </div>
            </div>

            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 uppercase">Nome</th>
                  <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 uppercase">Cargo</th>
                  <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 uppercase">Contato</th>
                  {canManage && <th className="px-3 py-2"></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mandatoAtual.membros.map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2 font-medium text-gray-800">{m.nome}</td>
                    <td className="px-3 py-2 text-gray-600">{CARGO_LABELS[m.cargo]}</td>
                    <td className="px-3 py-2 text-gray-500">{m.contato || '—'}</td>
                    {canManage && (
                      <td className="px-3 py-2">
                        <div className="flex gap-2 justify-end">
                          <button className="text-xs text-gray-500 hover:text-blue-600" onClick={() => setMembroModal({ mandatoId: mandatoAtual.id, membro: m })}>
                            Editar
                          </button>
                          <button className="text-xs text-gray-500 hover:text-red-600" onClick={() => setDeletingMembro(m)}>
                            Remover
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {canManage && (
              <button
                className="mt-3 text-xs text-blue-600 hover:underline"
                onClick={() => setMembroModal({ mandatoId: mandatoAtual.id })}
              >
                + Adicionar membro à diretoria
              </button>
            )}
          </div>
        )}
      </div>

      {/* Histórico de mandatos */}
      {mandatosAnteriores.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 mb-8">
          <div className="px-5 py-4 border-b">
            <h3 className="font-semibold text-gray-900">Mandatos Anteriores</h3>
          </div>
          <div className="divide-y">
            {mandatosAnteriores.map((m) => (
              <div key={m.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {formatDate(m.dataPosse)} — {formatDate(m.dataVigencia)}
                </span>
                <span className="text-gray-400">{m.membros.length} membro(s)</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Atividades */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Atividades</h3>
          {canManage && (
            <Button size="sm" onClick={() => setAtividadeModal({ open: true })}>+ Atividade</Button>
          )}
        </div>
        {!gremio.atividades || gremio.atividades.length === 0 ? (
          <EmptyState message="Nenhuma atividade registrada" />
        ) : (
          <div className="divide-y">
            {gremio.atividades.map((a) => (
              <div key={a.id} className="px-5 py-4 flex items-start justify-between">
                <div>
                  <p className="font-medium text-gray-800 text-sm">{a.titulo}</p>
                  {a.descricao && <p className="text-sm text-gray-500 mt-0.5">{a.descricao}</p>}
                  <p className="text-xs text-gray-400 mt-1">{new Date(a.data).toLocaleDateString('pt-BR')}</p>
                </div>
                {canManage && (
                  <div className="flex gap-2 flex-shrink-0">
                    <button className="text-xs text-gray-500 hover:text-blue-600" onClick={() => setAtividadeModal({ open: true, atividade: a })}>
                      Editar
                    </button>
                    <button className="text-xs text-gray-500 hover:text-red-600" onClick={() => setDeletingAtividade(a)}>
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Janelas e confirmações da página (editar grêmio, novo mandato, membro, atividade, exclusões) */}
      <Modal open={editGremioOpen} onClose={() => setEditGremioOpen(false)} title="Editar Grêmio" size="md">
        <GremioForm gremio={gremio} onSuccess={() => { setEditGremioOpen(false); load(); }} onCancel={() => setEditGremioOpen(false)} />
      </Modal>

      <Modal open={newMandatoOpen} onClose={() => setNewMandatoOpen(false)} title="Novo Mandato" size="lg">
        <MandatoForm gremioId={gremio.id} onSuccess={() => { setNewMandatoOpen(false); load(); }} onCancel={() => setNewMandatoOpen(false)} />
      </Modal>

      <Modal open={!!membroModal} onClose={() => setMembroModal(null)} title={membroModal?.membro ? 'Editar Membro' : 'Adicionar Membro'} size="sm">
        {membroModal && (
          <MembroModalForm state={membroModal} onSuccess={() => { setMembroModal(null); load(); }} onCancel={() => setMembroModal(null)} />
        )}
      </Modal>

      <Modal
        open={atividadeModal.open}
        onClose={() => setAtividadeModal({ open: false })}
        title={atividadeModal.atividade ? 'Editar Atividade' : 'Nova Atividade'}
        size="md"
      >
        <AtividadeForm
          gremioId={gremio.id}
          atividade={atividadeModal.atividade}
          onSuccess={() => { setAtividadeModal({ open: false }); load(); }}
          onCancel={() => setAtividadeModal({ open: false })}
        />
      </Modal>

      <ConfirmDialog
        open={!!deletingMandato}
        onClose={() => setDeletingMandato(undefined)}
        onConfirm={() => runAction(() => deleteMandato(deletingMandato!.id), () => { setDeletingMandato(undefined); load(); })}
        title="Excluir Mandato"
        message="Excluir este mandato e todos os membros da diretoria registrados nele? Essa ação não pode ser desfeita."
        confirmLabel="Excluir"
        loading={actionLoading}
      />

      <ConfirmDialog
        open={!!deletingMembro}
        onClose={() => setDeletingMembro(undefined)}
        onConfirm={() => runAction(() => deleteMembro(deletingMembro!.id), () => { setDeletingMembro(undefined); load(); })}
        title="Remover Membro"
        message={`Remover ${deletingMembro?.nome} da diretoria?`}
        confirmLabel="Remover"
        loading={actionLoading}
      />

      <ConfirmDialog
        open={!!deletingAtividade}
        onClose={() => setDeletingAtividade(undefined)}
        onConfirm={() => runAction(() => deleteAtividade(deletingAtividade!.id), () => { setDeletingAtividade(undefined); load(); })}
        title="Excluir Atividade"
        message={`Excluir a atividade "${deletingAtividade?.titulo}"?`}
        confirmLabel="Excluir"
        loading={actionLoading}
      />

      <ConfirmDialog
        open={deleteGremioOpen}
        onClose={() => setDeleteGremioOpen(false)}
        onConfirm={() => runAction(() => deleteGremio(gremio.id), () => navigate('/gremio-estudantil/gremios'))}
        title="Excluir Grêmio"
        message={`Excluir o grêmio de ${gremio.school.name}? Todo o histórico de mandatos e atividades também será removido.`}
        confirmLabel="Excluir"
        loading={actionLoading}
      />
    </div>
  );
}
