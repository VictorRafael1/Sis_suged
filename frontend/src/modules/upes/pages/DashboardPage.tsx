// DASHBOARD DO UPES: totais de polos, cursos e alunos, ofertas por IES/grau/programa/semestre,
// cursos com previsão de saída vencida e resumo das novas ofertas da UAPI.
// Também é um slide do Modo Painel (TV).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { UapiLocal, UpesOferta } from '../types';
import { getOfertas } from '../api/upes';
import { getLocais } from '../api/uapi';
import { compareSemesters, countBy, currentSemester, formatNumber } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';
import EmptyState from '@/core/components/ui/EmptyState';

// "2026.2" → "2º semestre de 2026"; qualquer outro rótulo passa como está
const formatSemester = (s: string) => {
  const m = /^(\d{4})\.([12])$/.exec(s);
  return m ? `${m[2]}º sem. de ${m[1]}` : s;
};

// Lista com barras proporcionais (título, dados e unidade).
function BarList({ title, data, unit, format = (l) => l }: { title: string; data: [string, number][]; unit: string; format?: (label: string) => string }) {
  // O maior valor, e não o primeiro: a lista pode estar ordenada por outro critério (ex.: semestre)
  const max = Math.max(1, ...data.map(([, v]) => v));
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-5 py-4 border-b">
        <h3 className="font-semibold text-gray-900">{title}</h3>
      </div>
      <div className="p-5 space-y-2">
        {data.map(([label, value]) => (
          <div key={label} className="flex items-center gap-3 text-sm">
            <span className="w-40 text-gray-600 shrink-0 truncate" title={format(label)}>{format(label)}</span>
            <div className="flex-1 bg-gray-100 rounded h-2.5">
              <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(value / max) * 100}%` }} />
            </div>
            <span className="w-16 text-right text-gray-700">{formatNumber(value)}</span>
          </div>
        ))}
      </div>
      <p className="px-5 pb-3 text-xs text-gray-400">{unit}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [ofertas, setOfertas] = useState<UpesOferta[] | null>(null);
  const [locais, setLocais] = useState<UapiLocal[] | null>(null);
  useEffect(() => { getOfertas().then(setOfertas); getLocais().then(setLocais); }, []);

  // Novas ofertas da UAPI (locais + ofertas previstas): separadas dos polos UAB em andamento
  const uapi = useMemo(() => {
    const ofertas = (locais ?? []).flatMap((l) => l.ofertas.map((o) => ({ ...o, local: l })));
    return {
      locais: locais?.length ?? 0,
      ofertas: ofertas.length,
      kitsPlanilha: ofertas.reduce((s, o) => s + (o.kitsInformados ?? 0), 0),
      kitsSistema: (locais ?? []).reduce((s, l) => s + (l.school?._count.kits ?? 0), 0),
      porCurso: countBy(ofertas, (o) => o.curso),
      porTerritorio: countBy(locais ?? [], (l) => l.territorio || 'Sem território'),
    };
  }, [locais]);

  // Calcula os totais a partir das ofertas.
  const stats = useMemo(() => {
    if (!ofertas) return null;
    const atual = currentSemester();
    return {
      total: ofertas.length,
      polos: new Set(ofertas.map((o) => o.poloId)).size,
      alunos: ofertas.reduce((s, o) => s + o.alunos, 0),
      cursos: new Set(ofertas.map((o) => o.curso)).size,
      porIes: countBy(ofertas, (o) => o.ies, (o) => o.alunos),
      porGrau: countBy(ofertas, (o) => o.grau, (o) => o.alunos),
      porPrograma: countBy(ofertas, (o) => o.programa),
      topPolos: countBy(ofertas, (o) => o.polo.nome, (o) => o.alunos).slice(0, 10),
      saidas: countBy(ofertas, (o) => o.previsaoSaida, (o) => o.alunos).sort((a, b) => compareSemesters(a[0], b[0])),
      atual,
      vencidas: ofertas.filter((o) => compareSemesters(o.previsaoSaida, atual) < 0).length,
    };
  }, [ofertas]);

  if (!stats || !locais) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (stats.total === 0 && uapi.locais === 0) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <EmptyState message="Nenhuma oferta cadastrada" description="Importe a planilha em Cursos ofertados para começar" />
        <div className="text-center">
          <Link to="/upes/ofertas" className="text-blue-600 hover:underline text-sm">Ir para Cursos ofertados →</Link>
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Polos com oferta', value: formatNumber(stats.polos) },
    { label: 'Ofertas de curso', value: formatNumber(stats.total) },
    { label: 'Cursos distintos', value: formatNumber(stats.cursos) },
    { label: 'Alunos cursantes', value: formatNumber(stats.alunos) },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral dos polos UAB do Piauí</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {uapi.locais > 0 && (
        <>
          <h2 className="font-semibold text-gray-900 mb-3">Novas ofertas UAPI <span className="text-sm font-normal text-gray-500">(previstas)</span></h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Polos UAPI', value: formatNumber(uapi.locais) },
              { label: 'Ofertas previstas', value: formatNumber(uapi.ofertas) },
              { label: 'Kits informados (planilha)', value: formatNumber(uapi.kitsPlanilha) },
              { label: 'Kits no sistema (escolas vinculadas)', value: formatNumber(uapi.kitsSistema) },
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-xl border border-teal-200 p-5 text-center">
                <p className="text-sm text-gray-500">{k.label}</p>
                <p className="text-2xl font-bold text-teal-700 mt-1">{k.value}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <BarList title="Alunos por IES" data={stats.porIes} unit="alunos cursantes" />
        <BarList title="Alunos por grau acadêmico" data={stats.porGrau} unit="alunos cursantes" />
        <BarList title="Ofertas por programa" data={stats.porPrograma} unit="ofertas de curso" />
        <BarList title="Polos com mais alunos (top 10)" data={stats.topPolos} unit="alunos cursantes" />
        <BarList title="Alunos por semestre de saída prevista" data={stats.saidas} unit="alunos cursantes" format={formatSemester} />
        {uapi.locais > 0 && <BarList title="UAPI — polos por curso previsto" data={uapi.porCurso} unit="ofertas previstas" />}
        {uapi.locais > 0 && <BarList title="UAPI — polos por território" data={uapi.porTerritorio} unit="polos UAPI" />}
      </div>

      {stats.vencidas > 0 && (
        <p className="text-xs text-gray-500 mt-4">
          {stats.vencidas} oferta(s) com previsão de saída anterior a {stats.atual} — confira se ainda estão em andamento em{' '}
          <Link to="/upes/ofertas" className="text-blue-600 hover:underline">Cursos ofertados</Link>.
        </p>
      )}
    </div>
  );
}
