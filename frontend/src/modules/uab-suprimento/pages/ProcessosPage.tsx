// LISTA DE PROCESSOS (/uab-suprimento/processos): tabela com busca e filtros (trimestre, território, GRE,
// situação), exportação CSV, importação de planilha (só Master), cadastro, edição e exclusão. O nível de acesso (Master / Editor / Somente
// visualização) é mostrado na tela e controla o que cada usuário pode fazer.
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { UabProcesso } from '../types';
import { getProcessos, deleteProcesso } from '../api/processos';
import { SITUACAO_LABEL, SituacaoPrestacao, compareNum, downloadCsv, formatIsoDate, formatMoney, prazoTexto, repasseLabel, situacao } from '../utils';
import Button from '@/core/components/ui/Button';
import Badge from '@/core/components/ui/Badge';
import Modal from '@/core/components/ui/Modal';
import Select from '@/core/components/ui/Select';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import ProcessoForm, { PoloInfo } from '../components/ProcessoForm';
import ImportProcessosModal from '../components/ImportProcessosModal';

// Textos que explicam o nível de acesso do usuário.
const ACCESS = {
  master: { text: 'Master — edição livre', hint: 'Você pode cadastrar polos e territórios novos.' },
  editor: { text: 'Editor — escolhe nas listas', hint: 'Você edita escolhendo polos e territórios que já existem. Valores novos só o Master cadastra.' },
  viewer: { text: 'Somente visualização', hint: 'Você não tem permissão para editar.' },
};

// Cor da etiqueta de cada situação da prestação de contas.
const SITUACAO_VARIANT: Record<SituacaoPrestacao, 'green' | 'red' | 'orange' | 'blue' | 'gray'> = {
  prestada: 'green',
  vencida: 'red',
  'vence-breve': 'orange',
  'no-prazo': 'blue',
  'sem-prazo': 'gray',
};

export default function ProcessosPage() {
  const { can, isMaster } = useAuth();
  const canManage = isMaster || can('canManageUabSuprimento');
  const mode = isMaster ? 'master' : canManage ? 'editor' : 'viewer';
  const [params] = useSearchParams();

  const [processos, setProcessos] = useState<UabProcesso[] | null>(null);
  const [repasse, setRepasse] = useState(params.get('repasse') ?? '');
  const [territorio, setTerritorio] = useState(params.get('territorio') ?? '');
  const [gre, setGre] = useState(params.get('gre') ?? '');
  const [status, setStatus] = useState(params.get('situacao') ?? '');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<UabProcesso | 'new' | undefined>();
  const [deleting, setDeleting] = useState<UabProcesso | undefined>();
  const [importOpen, setImportOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = () => getProcessos().then(setProcessos);
  useEffect(() => { load(); }, []);

  const repasses = useMemo(() => [...new Set((processos ?? []).map((p) => p.repasse))].sort((a, b) => a - b), [processos]);
  const gres = useMemo(() => [...new Set((processos ?? []).map((p) => p.gre).filter((g): g is number => g !== null))].sort((a, b) => a - b), [processos]);
  const territorios = useMemo(
    () => [...new Set((processos ?? []).map((p) => p.territorio).filter(Boolean) as string[])].sort(),
    [processos],
  );

  // um registro por polo (usa o processo mais recente) para preencher o formulário
  // Um registro por polo (o mais recente) para preencher o formulário.
  const polos = useMemo<PoloInfo[]>(() => {
    const map = new Map<string, UabProcesso>();
    for (const p of [...(processos ?? [])].sort((a, b) => a.repasse - b.repasse)) map.set(p.polo, p);
    return [...map.values()]
      .map(({ polo, gre, territorio, coordenador }) => ({ polo, gre, territorio, coordenador }))
      .sort((a, b) => a.polo.localeCompare(b.polo));
  }, [processos]);

  // Processos que passam pelos filtros e pela busca.
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (processos ?? [])
      .filter((p) => !repasse || p.repasse === Number(repasse))
      .filter((p) => !territorio || p.territorio === territorio)
      .filter((p) => !gre || String(p.gre) === gre)
      .filter((p) => !status || situacao(p) === status)
      .filter((p) => !term || [p.polo, p.coordenador, p.processo, p.observacao].some((x) => x?.toLowerCase().includes(term)))
      .sort((a, b) => a.repasse - b.repasse || compareNum(a.gre, b.gre) || a.polo.localeCompare(b.polo));
  }, [processos, repasse, territorio, gre, status, search]);

  const totalRows = rows.reduce((s, p) => s + p.total, 0);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteProcesso(deleting.id);
      setDeleting(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  const exportCsv = () =>
    downloadCsv(
      'suprimento-fundos-uab.csv',
      ['Trimestre', 'GRE', 'Polo', 'Território', 'Coordenador', 'Processo', 'Link SEI', 'Data abertura', 'Data pagamento', 'Consumo', 'Serviço', 'Total', 'Data limite', 'Prestação de contas', 'Situação', 'Observação'],
      rows.map((p) => [p.repasse, p.gre, p.polo, p.territorio, p.coordenador, p.processo, p.linkSei, formatIsoDate(p.dataAbertura), formatIsoDate(p.dataPagamento), p.consumo, p.servico, p.total, formatIsoDate(p.dataLimite), formatIsoDate(p.prestacaoContas), SITUACAO_LABEL[situacao(p)], p.observacao]),
    );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Processos de Suprimento de Fundos</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {processos?.length ?? 0} processo(s) · {formatMoney(totalRows)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>Exportar CSV</Button>
          {isMaster && <Button variant="secondary" onClick={() => setImportOpen(true)}>Importar Planilha</Button>}
          {canManage && <Button onClick={() => setEditing('new')}>+ Novo Processo</Button>}
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-3">
        <span className={`inline-block px-2 py-0.5 rounded-full font-medium mr-2 ${mode === 'master' ? 'bg-amber-100 text-amber-800' : mode === 'editor' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
          {ACCESS[mode].text}
        </span>
        {ACCESS[mode].hint}
      </p>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por polo, coordenador, processo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select placeholder="Todos os trimestres" options={repasses.map((r) => ({ value: String(r), label: repasseLabel(r) }))} value={repasse} onChange={(e) => setRepasse(e.target.value)} />
        <Select placeholder="Todos os territórios" options={territorios.map((t) => ({ value: t, label: t }))} value={territorio} onChange={(e) => setTerritorio(e.target.value)} />
        <Select placeholder="Todas as GREs" options={gres.map((g) => ({ value: String(g), label: `${g}ª GRE` }))} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select
          placeholder="Todas as situações"
          options={(Object.keys(SITUACAO_LABEL) as SituacaoPrestacao[]).map((k) => ({ value: k, label: SITUACAO_LABEL[k] }))}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
      </div>

      {!processos ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhum processo encontrado" description="Ajuste os filtros ou cadastre um novo processo" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Trimestre', 'GRE', 'Polo', 'Coordenador', 'Processo', 'Consumo', 'Serviço', 'Total', 'Data limite', 'Prestação', 'Situação', 'Docs'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
                <th className="px-4 py-3 sticky right-0 bg-gray-50 text-xs font-medium text-gray-500 uppercase shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((p) => {
                const sit = situacao(p);
                return (
                  <tr key={p.id} className="group hover:bg-gray-50 cursor-pointer" onDoubleClick={() => setEditing(p)}>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.repasse}º</td>
                    <td className="px-4 py-3 text-gray-600">{p.gre ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-900 whitespace-nowrap">{p.polo}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[14rem] truncate" title={p.coordenador ?? ''}>{p.coordenador ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {p.processo && p.linkSei ? (
                        <a href={p.linkSei} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline" title="Abrir no SEI">{p.processo}</a>
                      ) : (p.processo ?? '—')}
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{formatMoney(p.consumo)}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{formatMoney(p.servico)}</td>
                    <td className="px-4 py-3 text-gray-900 font-medium whitespace-nowrap">{formatMoney(p.total)}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {formatIsoDate(p.dataLimite)}
                      {prazoTexto(p) && <span className={`block text-xs ${sit === 'vencida' ? 'text-red-600' : 'text-orange-600'}`}>{prazoTexto(p)}</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatIsoDate(p.prestacaoContas)}</td>
                    <td className="px-4 py-3"><Badge size="sm" label={SITUACAO_LABEL[sit]} variant={SITUACAO_VARIANT[sit]} /></td>
                    <td className="px-4 py-3 text-gray-600">{p.documentos.length || '—'}</td>
                    <td className="px-4 py-3 sticky right-0 bg-white group-hover:bg-gray-50 shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">
                      <div className="flex gap-2 justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>{canManage ? 'Editar' : 'Ver'}</Button>
                        {canManage && (
                          <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(p)}>Excluir</Button>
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

      {/* Janela de cadastro/edição */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing === 'new' ? 'Novo processo' : editing ? `${editing.polo} — ${repasseLabel(editing.repasse)}` : ''}
        size="lg"
      >
        {editing && (
          <ProcessoForm
            key={editing === 'new' ? 'new' : editing.id}
            processo={editing === 'new' ? undefined : editing}
            defaultRepasse={Number(repasse) || Math.max(1, ...repasses)}
            polos={polos}
            territorios={territorios}
            readOnly={!canManage}
            isMaster={isMaster}
            onSuccess={() => { setEditing(undefined); load(); }}
            onCancel={() => { setEditing(undefined); load(); }}
          />
        )}
      </Modal>

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={handleDelete}
        title="Excluir Processo"
        message={`Excluir o processo de "${deleting?.polo}" (${deleting ? repasseLabel(deleting.repasse) : ''}) e seus documentos? Esta operação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />

      {/* Importação de planilha (só MASTER) */}
      {isMaster && (
        <ImportProcessosModal open={importOpen} processos={processos ?? []} onClose={() => setImportOpen(false)} onSuccess={load} />
      )}
    </div>
  );
}
