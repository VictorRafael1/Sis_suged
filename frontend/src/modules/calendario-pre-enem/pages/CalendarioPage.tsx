// CALENDÁRIO (/calendario-pre-enem/calendario): visão mensal em grade, com os eventos de cada dia.
// Clicar em um evento abre os detalhes; quem tem permissão cria e finaliza eventos.
//
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/hooks/useAuth';
import { Evento } from '../types';
import { getEventos } from '../api/eventos';
import { TIPOS_EVENTO, getTipo } from '../constants/tipos';
import { DIAS_SEMANA, MESES, emDia, hojeIso, rotuloCurto } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import EventoForm from '../components/EventoForm';
import FinalizarModal from '../components/FinalizarModal';

const pad = (n: number) => String(n).padStart(2, '0');

export default function CalendarioPage() {
  const { can, isMaster } = useAuth();
  const canManage = isMaster || can('canManageCalendarioPreEnem');
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  // Mês exibido, no formato "AAAA-MM".
  const [mes, setMes] = useState<string>(''); // 'YYYY-MM'
  // Evento aberto (ou data para novo evento) | finalizando = evento que será finalizado.
  const [editing, setEditing] = useState<Evento | { data: string } | undefined>();
  const [finalizando, setFinalizando] = useState<Evento | undefined>();

  const load = () => getEventos().then(setEventos);
  useEffect(() => { load(); }, []);

  // Meses que têm eventos (para os botões de mês).
  const meses = useMemo(() => [...new Set((eventos ?? []).map((e) => e.data.slice(0, 7)))].sort(), [eventos]);
  // Escolhe o mês inicial: o mês atual, se tiver eventos; senão o primeiro.
  useEffect(() => {
    if (!mes && meses.length) setMes(meses.includes(hojeIso().slice(0, 7)) ? hojeIso().slice(0, 7) : meses[0]);
  }, [meses, mes]);

  // Monta as células da grade do mês (dias em branco no início + um para cada dia).
  const grade = useMemo(() => {
    if (!mes) return [];
    const [ano, m] = mes.split('-').map(Number);
    const primeiro = new Date(Date.UTC(ano, m - 1, 1)).getUTCDay();
    const dias = new Date(Date.UTC(ano, m, 0)).getUTCDate();
    const celulas: (string | null)[] = [...Array(primeiro).fill(null), ...Array.from({ length: dias }, (_, i) => `${ano}-${pad(m)}-${pad(i + 1)}`)];
    while (celulas.length % 7) celulas.push(null);
    return celulas;
  }, [mes]);

  const hoje = hojeIso();
  const [ano, m] = (mes || '2026-01').split('-').map(Number);
  const abrir = (e: Evento) => setEditing(e);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendário</h1>
          <p className="text-gray-500 text-sm mt-1">Clique em um evento para editar ou finalizar{canManage ? '; clique em um dia vazio para criar um evento' : ''}.</p>
        </div>
        {canManage && <Button onClick={() => setEditing({ data: mes ? `${mes}-01` : hoje })}>+ Novo Evento</Button>}
      </div>

      {!canManage && <p className="text-xs text-gray-500 mb-3"><span className="inline-block px-2 py-0.5 rounded-full font-medium mr-2 bg-gray-100 text-gray-600">Somente visualização</span>Você não tem permissão para editar ou finalizar eventos.</p>}

      <div className="flex gap-2 mb-4 flex-wrap">
        {meses.map((x) => (
          <button
            key={x}
            onClick={() => setMes(x)}
            className={`px-4 py-1.5 rounded-full text-sm border transition ${x === mes ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
          >
            {MESES[Number(x.slice(5)) - 1]} {x.slice(0, 4)}
          </button>
        ))}
      </div>

      <div className="flex gap-x-4 gap-y-1 flex-wrap mb-3 text-xs text-gray-500">
        {TIPOS_EVENTO.filter((t) => (eventos ?? []).some((e) => e.tipo === t.id)).map((t) => (
          <span key={t.id} className="inline-flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${t.dot}`} />{t.label}</span>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-7 bg-gray-50 border-b text-xs font-medium text-gray-500 uppercase">
            {DIAS_SEMANA.map((d) => <div key={d} className="px-3 py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {grade.map((iso, i) => {
              const doDia = iso ? (eventos ?? []).filter((e) => emDia(e, iso)) : [];
              return (
                <div
                  key={i}
                  onClick={() => iso && canManage && doDia.length === 0 && setEditing({ data: iso })}
                  className={`min-h-[112px] border-b border-r border-gray-100 p-1.5 ${iso ? '' : 'bg-gray-50/60'} ${iso && canManage && doDia.length === 0 ? 'cursor-pointer hover:bg-blue-50/40' : ''}`}
                >
                  {iso && (
                    <>
                      <div className={`text-xs font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${iso === hoje ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>{Number(iso.slice(8))}</div>
                      <div className="flex flex-col gap-1">
                        {doDia.map((e) => (
                          <button
                            key={e.id}
                            onClick={(ev) => { ev.stopPropagation(); abrir(e); }}
                            title={`${e.titulo}${e.turno ? ` (${e.turno.toLowerCase()})` : ''}`}
                            className={`text-left text-[11px] leading-tight rounded border px-1.5 py-1 truncate ${getTipo(e.tipo).chip} ${e.status === 'CANCELADO' ? 'line-through opacity-60' : ''}`}
                          >
                            {e.status === 'REALIZADO' && '✓ '}
                            {rotuloCurto(e)}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-2">✓ realizado · riscado = cancelado · {MESES[m - 1]} de {ano}</p>

      {/* Janela de detalhe/cadastro de evento */}
      <Modal open={!!editing} onClose={() => setEditing(undefined)} title={editing && 'id' in editing ? 'Evento' : 'Novo evento'} size="lg">
        {editing && (
          <>
            {'id' in editing && canManage && editing.status === 'AGENDADO' && (
              <div className="mb-4 flex justify-end">
                <Button size="sm" onClick={() => { setFinalizando(editing); setEditing(undefined); }}>Finalizar este evento</Button>
              </div>
            )}
            <EventoForm
              key={'id' in editing ? editing.id : 'new'}
              evento={'id' in editing ? editing : undefined}
              dataInicial={'id' in editing ? undefined : editing.data}
              readOnly={!canManage}
              onSuccess={() => { setEditing(undefined); load(); }}
              onCancel={() => setEditing(undefined)}
            />
          </>
        )}
      </Modal>
      {/* Janela de finalização */}
      <FinalizarModal evento={finalizando} onClose={() => setFinalizando(undefined)} onDone={() => { setFinalizando(undefined); load(); }} />
    </div>
  );
}
