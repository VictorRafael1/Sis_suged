// LISTA DE EVENTOS (/calendario-pre-enem/eventos): tabela com busca e filtros (tipo, situação, GRE,
// "a finalizar", "próximos"), exportação CSV, cadastro, edição e finalização.
//
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/core/hooks/useAuth';
import { Evento } from '../types';
import { getEventos } from '../api/eventos';
import { STATUS_EVENTO, TIPOS_EVENTO, getTipo } from '../constants/tipos';
import { dia, downloadCsv, formatDate, gresLabel, hojeIso, periodo, precisaFinalizar } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import Select from '@/core/components/ui/Select';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import EventoForm from '../components/EventoForm';
import FinalizarModal from '../components/FinalizarModal';
import StatusBadge from '../components/StatusBadge';

export default function EventosPage() {
  const { can, isMaster } = useAuth();
  const canManage = isMaster || can('canManageCalendarioPreEnem');
  const [params] = useSearchParams();

  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const [search, setSearch] = useState('');
  // Valores dos filtros (podem vir da URL).
  const [tipo, setTipo] = useState(params.get('tipo') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [situacao, setSituacao] = useState(params.get('situacao') ?? ''); // a-finalizar | proximos
  const [gre, setGre] = useState('');
  const [editing, setEditing] = useState<Evento | 'new' | undefined>();
  const [finalizando, setFinalizando] = useState<Evento | undefined>();

  const load = () => getEventos().then(setEventos);
  useEffect(() => { load(); }, []);

  // GREs existentes nos eventos (para o filtro).
  const gres = useMemo(() => [...new Set((eventos ?? []).flatMap((e) => e.gres))].sort((a, b) => Number(a) - Number(b)), [eventos]);

  // Eventos que passam pelos filtros.
  const rows = useMemo(() => {
    const hoje = hojeIso();
    const em7 = hojeIso(new Date(Date.now() + 7 * 86_400_000));
    const term = search.trim().toLowerCase();
    return (eventos ?? []).filter((e) => {
      if (tipo && e.tipo !== tipo) return false;
      if (status && e.status !== status) return false;
      if (gre && !e.gres.includes(gre)) return false;
      if (situacao === 'a-finalizar' && !precisaFinalizar(e, hoje)) return false;
      if (situacao === 'proximos' && !(e.status === 'AGENDADO' && dia(e.dataFim ?? e.data) >= hoje && dia(e.data) <= em7)) return false;
      return !term || [e.titulo, e.municipio, e.local, e.observacao].some((x) => x?.toLowerCase().includes(term));
    });
  }, [eventos, search, tipo, status, gre, situacao]);

  const exportCsv = () =>
    downloadCsv(
      'calendario-pre-enem.csv',
      ['Data', 'Tipo', 'Título', 'GREs', 'Município', 'Local', 'Turno', 'Situação', 'Observação'],
      rows.map((e) => [periodo(e), getTipo(e.tipo).label, e.titulo, gresLabel(e.gres), e.municipio, e.local, e.turno, e.status, e.observacao]),
    );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Eventos</h1>
          <p className="text-gray-500 text-sm mt-1">{rows.length} de {eventos?.length ?? 0} evento(s)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>Exportar CSV</Button>
          {canManage && <Button onClick={() => setEditing('new')}>+ Novo Evento</Button>}
        </div>
      </div>

      {!canManage && <p className="text-xs text-gray-500 mb-3"><span className="inline-block px-2 py-0.5 rounded-full font-medium mr-2 bg-gray-100 text-gray-600">Somente visualização</span>Você não tem permissão para editar ou finalizar eventos.</p>}

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar por título, município, local..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select placeholder="Todos os tipos" options={TIPOS_EVENTO.filter((t) => (eventos ?? []).some((e) => e.tipo === t.id)).map((t) => ({ value: t.id, label: t.label }))} value={tipo} onChange={(e) => setTipo(e.target.value)} />
        <Select placeholder="Todas as situações" options={STATUS_EVENTO.map((s) => ({ value: s.id, label: s.label }))} value={status} onChange={(e) => setStatus(e.target.value)} />
        <Select placeholder="Todas as GREs" options={gres.map((g) => ({ value: g, label: `${g}ª GRE` }))} value={gre} onChange={(e) => setGre(e.target.value)} />
        <Select
          placeholder="Qualquer data"
          options={[{ value: 'a-finalizar', label: 'A finalizar (data já passou)' }, { value: 'proximos', label: 'Próximos 7 dias' }]}
          value={situacao}
          onChange={(e) => setSituacao(e.target.value)}
        />
      </div>

      {!eventos ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm"><tbody className="divide-y divide-gray-100">{Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}</tbody></table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState message="Nenhum evento encontrado" description="Ajuste os filtros ou crie um novo evento" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Data', 'Tipo', 'Título', 'GRE / Município', 'Situação'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
                <th className="px-4 py-3 sticky right-0 bg-gray-50 text-xs font-medium text-gray-500 uppercase shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((e) => (
                <tr key={e.id} className="group hover:bg-gray-50 cursor-pointer" onDoubleClick={() => setEditing(e)}>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{periodo(e)}{e.turno && <span className="text-xs text-gray-400"> · {e.turno.toLowerCase()}</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-gray-600"><span className={`w-2.5 h-2.5 rounded-full ${getTipo(e.tipo).dot}`} />{getTipo(e.tipo).label}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-900 max-w-md truncate" title={e.observacao ? `${e.titulo} — ${e.observacao}` : e.titulo}>{e.titulo}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{[gresLabel(e.gres), e.municipio].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge evento={e} /></td>
                  <td className="px-4 py-3 sticky right-0 bg-white group-hover:bg-gray-50 shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">
                    <div className="flex gap-2 justify-end">
                      {canManage && e.status === 'AGENDADO' && <Button variant="ghost" size="sm" className="text-green-700 hover:bg-green-50" onClick={() => setFinalizando(e)}>Finalizar</Button>}
                      <Button variant="ghost" size="sm" onClick={() => setEditing(e)}>{canManage ? 'Editar' : 'Ver'}</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-gray-400 mt-2">Data do último cálculo de "A finalizar": hoje, {formatDate(hojeIso())}.</p>

      {/* Janela de cadastro/edição */}
      <Modal open={!!editing} onClose={() => setEditing(undefined)} title={editing === 'new' ? 'Novo evento' : 'Evento'} size="lg">
        {editing && (
          <EventoForm
            key={editing === 'new' ? 'new' : editing.id}
            evento={editing === 'new' ? undefined : editing}
            readOnly={!canManage}
            onSuccess={() => { setEditing(undefined); load(); }}
            onCancel={() => setEditing(undefined)}
          />
        )}
      </Modal>
      {/* Janela de finalização */}
      <FinalizarModal evento={finalizando} onClose={() => setFinalizando(undefined)} onDone={() => { setFinalizando(undefined); load(); }} />
    </div>
  );
}
