// DASHBOARD DO UAB / SUPRIMENTO: valores por trimestre, por território e por GRE, e situação da
// prestação de contas (prestada, vencida, vence em breve, no prazo, sem prazo) e a lista de quem precisa de atenção. Também é um slide do Modo Painel (TV).
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { UabProcesso } from '../types';
import { getProcessos } from '../api/processos';
import { SITUACAO_LABEL, SituacaoPrestacao, DIAS_ALERTA, diasParaPrazo, formatIsoDate, formatMoney, formatNumber, prazoTexto, repasseLabel, situacao } from '../utils';
import Modal from '@/core/components/ui/Modal';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

interface Detalhe {
  title: string;
  link: string;
  headers: string[];
  rows: string[][];
}

const SITUACOES = Object.keys(SITUACAO_LABEL) as SituacaoPrestacao[];
// Quantas linhas cada lista de atenção mostra antes de mandar para a página de processos.
const MAX_ATENCAO = 10;

// Cor do número de cada situação no cartão.
const COR_SITUACAO: Record<SituacaoPrestacao, string> = {
  prestada: 'text-blue-600', vencida: 'text-red-600', 'vence-breve': 'text-orange-600', 'no-prazo': 'text-blue-600', 'sem-prazo': 'text-blue-600',
};

export default function DashboardPage() {
  const [processos, setProcessos] = useState<UabProcesso[] | null>(null);
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  useEffect(() => { getProcessos().then(setProcessos); }, []);

  // Soma os valores agrupando por trimestre, território, GRE e situação.
  const stats = useMemo(() => {
    if (!processos) return null;
    const porRepasse = new Map<number, { n: number; total: number; consumo: number; servico: number }>();
    const porTerritorio = new Map<string, { n: number; total: number }>();
    const grafias = new Map<string, string>();
    const porGre = new Map<number | null, { n: number; total: number }>();
    const porSituacao = Object.fromEntries(SITUACOES.map((s) => [s, 0])) as Record<SituacaoPrestacao, number>;
    for (const p of processos) {
      const r = porRepasse.get(p.repasse) ?? { n: 0, total: 0, consumo: 0, servico: 0 };
      r.n += 1; r.total += p.total; r.consumo += p.consumo; r.servico += p.servico;
      porRepasse.set(p.repasse, r);
      // agrupa sem diferenciar maiúsculas/acentos (a planilha traz "Cocais" e "cocais"); mostra a grafia mais comum
      const raw = p.territorio?.trim() || 'Sem território';
      const key = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const k = grafias.get(key) ?? raw;
      if (!grafias.has(key)) grafias.set(key, raw);
      const t = porTerritorio.get(k) ?? { n: 0, total: 0 };
      t.n += 1; t.total += p.total;
      porTerritorio.set(k, t);
      const g = porGre.get(p.gre) ?? { n: 0, total: 0 };
      g.n += 1; g.total += p.total;
      porGre.set(p.gre, g);
      porSituacao[situacao(p)] += 1;
    }
    // Prestações vencidas (as mais atrasadas primeiro) e as que vencem em breve (as mais próximas primeiro).
    const comDias = (sit: SituacaoPrestacao) => processos.filter((p) => situacao(p) === sit).map((p) => ({ p, dias: diasParaPrazo(p) ?? 0 }));
    const vencidas = comDias('vencida').sort((a, b) => a.dias - b.dias || a.p.polo.localeCompare(b.p.polo));
    const venceBreve = comDias('vence-breve').sort((a, b) => a.dias - b.dias || a.p.polo.localeCompare(b.p.polo));
    return {
      vencidas,
      venceBreve,
      n: processos.length,
      total: processos.reduce((s, p) => s + p.total, 0),
      consumo: processos.reduce((s, p) => s + p.consumo, 0),
      servico: processos.reduce((s, p) => s + p.servico, 0),
      polos: new Set(processos.map((p) => p.polo.trim().toUpperCase())).size,
      porRepasse: [...porRepasse.entries()].sort((a, b) => a[0] - b[0]),
      porTerritorio: [...porTerritorio.entries()].sort((a, b) => b[1].total - a[1].total),
      porGre: [...porGre.entries()].sort((a, b) => b[1].total - a[1].total),
      porSituacao,
    };
  }, [processos]);

  if (!stats || !processos) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const repasseRows = (pick: (r: { n: number; total: number; consumo: number; servico: number }) => string[]) =>
    stats.porRepasse.map(([k, r]) => [repasseLabel(k), ...pick(r)]);

  const kpis: { label: string; value: string; detalhe: Detalhe }[] = [
    {
      label: 'Total Repassado',
      value: formatMoney(stats.total),
      detalhe: { title: 'Total por trimestre', link: '/uab-suprimento/processos', headers: ['Trimestre', 'Processos', 'Total'], rows: repasseRows((r) => [formatNumber(r.n), formatMoney(r.total)]) },
    },
    {
      label: 'Consumo',
      value: formatMoney(stats.consumo),
      detalhe: { title: 'Consumo por trimestre', link: '/uab-suprimento/processos', headers: ['Trimestre', 'Consumo'], rows: repasseRows((r) => [formatMoney(r.consumo)]) },
    },
    {
      label: 'Serviço',
      value: formatMoney(stats.servico),
      detalhe: { title: 'Serviço por trimestre', link: '/uab-suprimento/processos', headers: ['Trimestre', 'Serviço'], rows: repasseRows((r) => [formatMoney(r.servico)]) },
    },
    {
      label: 'Processos',
      value: formatNumber(stats.n),
      detalhe: { title: 'Processos por território', link: '/uab-suprimento/processos', headers: ['Território', 'Processos', 'Total'], rows: stats.porTerritorio.map(([k, v]) => [k, formatNumber(v.n), formatMoney(v.total)]) },
    },
    {
      label: 'Polos Atendidos',
      value: formatNumber(stats.polos),
      detalhe: {
        title: 'Polos atendidos',
        link: '/uab-suprimento/processos',
        headers: ['Polo', 'Território', 'Total'],
        rows: [...processos.reduce((m, p) => {
          const k = p.polo.trim();
          const cur = m.get(k) ?? { t: p.territorio ?? '—', total: 0 };
          cur.total += p.total;
          return m.set(k, cur);
        }, new Map<string, { t: string; total: number }>())]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([k, v]) => [k, v.t, formatMoney(v.total)]),
      },
    },
  ];

  const maxTerr = Math.max(1, ...stats.porTerritorio.map(([, v]) => v.total));
  const maxGre = Math.max(1, ...stats.porGre.map(([, v]) => v.total));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral do suprimento de fundos dos polos UAB</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 mb-8">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setDetalhe(k.detalhe)}
            className="bg-white rounded-xl border border-gray-200 p-5 min-w-0 text-center hover:border-blue-400 hover:shadow-sm transition cursor-pointer"
          >
            <p className="text-sm text-gray-500">{k.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1 truncate" title={k.value}>{k.value}</p>
          </button>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Por trimestre</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {stats.porRepasse.map(([k, r]) => (
          <Link
            key={k}
            to={`/uab-suprimento/processos?repasse=${k}`}
            className="bg-white rounded-xl border border-gray-200 p-5 text-center hover:border-blue-400 hover:shadow-sm transition"
          >
            <p className="font-medium text-gray-900">{repasseLabel(k)}</p>
            <p className="text-2xl font-bold mt-1 text-blue-600">{formatMoney(r.total)}</p>
            <p className="text-xs text-gray-500 mt-1">{r.n} processos · consumo {formatMoney(r.consumo)} · serviço {formatMoney(r.servico)}</p>
          </Link>
        ))}
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Prestação de contas</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {SITUACOES.map((s) => (
          <Link
            key={s}
            to={`/uab-suprimento/processos?situacao=${s}`}
            className="bg-white rounded-xl border border-gray-200 p-5 text-center hover:border-blue-400 hover:shadow-sm transition"
          >
            <p className="font-medium text-gray-900">{SITUACAO_LABEL[s]}</p>
            <p className={`text-2xl font-bold mt-1 ${stats.porSituacao[s] ? COR_SITUACAO[s] : 'text-gray-300'}`}>
              {formatNumber(stats.porSituacao[s])}
            </p>
          </Link>
        ))}
      </div>

      {(stats.vencidas.length > 0 || stats.venceBreve.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-8">
          <ListaAtencao titulo="Prestações vencidas" situacao="vencida" lista={stats.vencidas} cor="text-red-600" />
          <ListaAtencao titulo={`Vencem em até ${DIAS_ALERTA} dias`} situacao="vence-breve" lista={stats.venceBreve} cor="text-orange-600" />
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Valor por território</h3></div>
        <div className="p-5 flex flex-col gap-2">
          {stats.porTerritorio.map(([k, v]) => (
            <Link key={k} to={`/uab-suprimento/processos?territorio=${encodeURIComponent(k)}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
              <span className="w-52 text-gray-600 shrink-0 truncate" title={k}>{k}</span>
              <div className="flex-1 bg-gray-100 rounded h-2.5 overflow-hidden">
                <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(v.total / maxTerr) * 100}%` }} />
              </div>
              <span className="w-28 text-right text-gray-700">{formatMoney(v.total)}</span>
            </Link>
          ))}
        </div>
      </div>


      <div className="bg-white rounded-xl border border-gray-200 mt-8">
        <div className="px-5 py-4 border-b"><h3 className="font-semibold text-gray-900">Valor por GRE</h3></div>
        <div className="p-5 flex flex-col gap-2">
          {stats.porGre.map(([k, v]) => (
            <Link key={k ?? 'sem-gre'} to={k === null ? '/uab-suprimento/processos' : `/uab-suprimento/processos?gre=${k}`} className="flex items-center gap-3 text-sm hover:bg-gray-50 rounded">
              <span className="w-52 text-gray-600 shrink-0 truncate">{k === null ? 'Sem GRE' : `${k}ª GRE`}</span><span className="w-20 text-xs text-gray-400 shrink-0">{v.n} proc.</span>
              <div className="flex-1 bg-gray-100 rounded h-2.5 overflow-hidden">
                <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(v.total / maxGre) * 100}%` }} />
              </div>
              <span className="w-28 text-right text-gray-700">{formatMoney(v.total)}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Janela de detalhamento do cartão clicado */}
      <Modal open={!!detalhe} onClose={() => setDetalhe(null)} title={detalhe?.title ?? ''} size="lg">
        {detalhe && (
          <div className="flex flex-col gap-4">
            <div className="max-h-[60vh] overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    {detalhe.headers.map((h, i) => (
                      <th key={h} className={`px-4 py-2.5 text-xs font-medium text-gray-500 uppercase ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {detalhe.rows.map((r) => (
                    <tr key={r[0]}>
                      {r.map((cell, i) => (
                        <td key={i} className={`px-4 py-2 text-gray-700 ${i === 0 ? '' : 'text-right'}`}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <Link to={detalhe.link} className="text-sm font-medium text-blue-700 hover:underline">Ver lista de processos →</Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// Lista de processos que pedem atenção (prazo vencido ou perto de vencer), com dias de atraso e coordenador.
function ListaAtencao({ titulo, situacao: sit, lista, cor }: { titulo: string; situacao: SituacaoPrestacao; lista: { p: UabProcesso; dias: number }[]; cor: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 min-w-0">
      <div className="px-5 py-4 border-b flex items-center justify-between gap-3">
        <h3 className="font-semibold text-gray-900">{titulo} <span className={`ml-1 ${lista.length ? cor : 'text-gray-300'}`}>{lista.length}</span></h3>
        {lista.length > MAX_ATENCAO && (
          <Link to={`/uab-suprimento/processos?situacao=${sit}`} className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap">Ver todos →</Link>
        )}
      </div>
      {lista.length === 0 ? (
        <p className="px-5 py-6 text-sm text-gray-400 text-center">Nenhum processo.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>{['Polo', 'Trimestre', 'Coordenador', 'Prazo'].map((h) => (
                <th key={h} className="text-left px-4 py-2 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lista.slice(0, MAX_ATENCAO).map(({ p }) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 text-gray-900 whitespace-nowrap">{p.polo}</td>
                  <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{p.repasse}º</td>
                  <td className="px-4 py-2 text-gray-600">{p.coordenador ?? '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span className="text-gray-600">{formatIsoDate(p.dataLimite)}</span>
                    <span className={`block text-xs font-medium ${cor}`}>{prazoTexto(p)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
