// DASHBOARD DO CALENDÁRIO PRÉ-ENEM: totais, eventos a finalizar, próximos eventos (7 dias) e eventos por tipo.
// Também é um slide do Modo Painel (TV).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Evento } from '../types';
import { getEventos } from '../api/eventos';
import { TIPOS_EVENTO } from '../constants/tipos';
import { dia, formatDateShort, gresLabel, hojeIso, precisaFinalizar } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';
import StatusBadge from '../components/StatusBadge';

const BASE = '/calendario-pre-enem/eventos';

export default function DashboardPage() {
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  useEffect(() => { getEventos().then(setEventos); }, []);

  // Calcula os números a partir dos eventos.
  const stats = useMemo(() => {
    if (!eventos) return null;
    const hoje = hojeIso();
    const em7 = hojeIso(new Date(Date.now() + 7 * 86_400_000));
    const proximos = eventos.filter((e) => e.status === 'AGENDADO' && dia(e.dataFim ?? e.data) >= hoje);
    return {
      total: eventos.length,
      agendados: eventos.filter((e) => e.status === 'AGENDADO').length,
      realizados: eventos.filter((e) => e.status === 'REALIZADO').length,
      cancelados: eventos.filter((e) => e.status === 'CANCELADO').length,
      aFinalizar: eventos.filter((e) => precisaFinalizar(e, hoje)).length,
      proximos7: proximos.filter((e) => dia(e.data) <= em7).length,
      proximos: proximos.slice(0, 8),
      porTipo: TIPOS_EVENTO.map((t) => ({ tipo: t, total: eventos.filter((e) => e.tipo === t.id).length, feitos: eventos.filter((e) => e.tipo === t.id && e.status === 'REALIZADO').length })).filter((x) => x.total > 0),
    };
  }, [eventos]);

  if (!stats) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      </div>
    );
  }

  const kpis = [
    { label: 'Eventos no Calendário', value: stats.total, to: BASE, color: 'text-gray-900' },
    { label: 'Agendados', value: stats.agendados, to: `${BASE}?status=AGENDADO`, color: 'text-blue-600' },
    { label: 'A Finalizar', value: stats.aFinalizar, to: `${BASE}?situacao=a-finalizar`, color: 'text-orange-500', note: 'data já passou' },
    { label: 'Realizados', value: stats.realizados, to: `${BASE}?status=REALIZADO`, color: 'text-green-600' },
    { label: 'Próximos 7 dias', value: stats.proximos7, to: `${BASE}?situacao=proximos`, color: 'text-indigo-600' },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Calendário do Pré-Enem — 2º semestre de 2026</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 mb-8">
        {kpis.map((k) => (
          <Link key={k.label} to={k.to} className="bg-white rounded-xl border border-gray-200 p-5 text-center hover:border-blue-400 hover:shadow-sm transition">
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className={`text-3xl font-bold mt-1 ${k.value ? k.color : 'text-gray-300'}`}>{k.value}</p>
            {k.note && <p className="text-xs text-gray-400 mt-1">{k.note}</p>}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Próximos eventos</h3></div>
          {stats.proximos.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">Nenhum evento agendado pela frente</p>
          ) : (
            <div className="divide-y">
              {stats.proximos.map((e) => (
                <Link key={e.id} to={`${BASE}?tipo=${e.tipo}`} className="px-5 py-3 flex items-center gap-3 text-sm hover:bg-gray-50">
                  <span className="w-12 font-semibold text-gray-700 shrink-0">{formatDateShort(e.data)}</span>
                  <span className="flex-1 min-w-0 truncate text-gray-800" title={e.titulo}>{e.titulo}</span>
                  <span className="text-xs text-gray-400 shrink-0 hidden md:block">{gresLabel(e.gres) || e.municipio}</span>
                  <StatusBadge evento={e} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Por tipo de evento</h3></div>
          <div className="p-5 flex flex-col gap-2">
            {stats.porTipo.map(({ tipo, total, feitos }) => (
              <Link key={tipo.id} to={`${BASE}?tipo=${tipo.id}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tipo.dot}`} />
                <span className="flex-1 text-gray-700 truncate">{tipo.label}</span>
                <span className="text-xs text-gray-400">{feitos} realizado(s)</span>
                <span className="w-8 text-right font-semibold text-gray-900">{total}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
