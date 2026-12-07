// DASHBOARD DO MÓDULO GRÊMIO ESTUDANTIL: totais por situação, inconsistências (situação x vigência), pendências
// de documentos e contatos, mandatos vencendo (30/60/90 dias), ranking por GRE e por técnico.
// Clicar em um cartão abre o detalhamento por GRE.
// Também é um slide do Modo Painel (TV).
//
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gremio } from '../types';
import Modal from '@/core/components/ui/Modal';
import { getGremios } from '../api/gremios';
import { getMandatoAtual, isMandatoVigente, hasVigenciaData, formatDate, PENDENCIAS, PendenciaKey } from '../utils';
import { SkeletonCard } from '@/core/components/ui/Skeleton';

// Um cartão do dashboard: texto, quantidade, cor, link e a regra que seleciona os grêmios que contam nele.
interface Card {
  label: string;
  count: number;
  color: string;
  note?: string;
  to: string;
  match: (g: Gremio) => boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const JANELAS = [30, 60, 90];

export default function DashboardPage() {
  const [gremios, setGremios] = useState<Gremio[] | null>(null);
  const [detalhe, setDetalhe] = useState<Card | null>(null);
  // Janela (em dias) da lista de mandatos vencendo.
  const [janela, setJanela] = useState(30);

  // Ao abrir: carrega os grêmios.
  useEffect(() => { getGremios().then((r) => setGremios(r.data)); }, []);

  if (!gremios) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  // CONTAGENS que alimentam os cartões:
  const total = gremios.length;
  const ativos = gremios.filter((g) => g.status === 'ATIVO').length;
  const emAtualizacao = gremios.filter((g) => g.status === 'EM_ATUALIZACAO').length;

  const now = Date.now();
  const mandatosVencendo = gremios
    .map((g) => ({ gremio: g, mandato: getMandatoAtual(g.mandatos) }))
    .filter(({ mandato }) => mandato && isMandatoVigente(mandato) && new Date(mandato.dataVigencia!).getTime() - now <= janela * DAY_MS)
    .sort((a, b) => new Date(a.mandato!.dataVigencia!).getTime() - new Date(b.mandato!.dataVigencia!).getTime());

  const semMandato = gremios.filter((g) => !getMandatoAtual(g.mandatos)).length;
  const mandatoAtual = (g: Gremio) => getMandatoAtual(g.mandatos);
  const vencidos = gremios.filter((g) => hasVigenciaData(mandatoAtual(g)) && !isMandatoVigente(mandatoAtual(g))).length;
  const semDataVigencia = gremios.filter((g) => !hasVigenciaData(mandatoAtual(g))).length;

  // Lista dos cartões exibidos (para mudar um cartão, edite aqui).
  const cards: Card[] = [
    { label: 'Grêmios Cadastrados', count: total, color: 'text-gray-900', to: '/gremio-estudantil/gremios', match: () => true },
    { label: 'Ativos', count: ativos, color: 'text-green-600', to: '/gremio-estudantil/gremios?status=ATIVO', match: (g) => g.status === 'ATIVO' },
    { label: 'Em Atualização', count: emAtualizacao, color: 'text-orange-500', to: '/gremio-estudantil/gremios?status=EM_ATUALIZACAO', match: (g) => g.status === 'EM_ATUALIZACAO' },
    { label: 'Vigência Vencida', count: vencidos, color: 'text-red-600', to: '/gremio-estudantil/gremios?vigencia=vencido', match: (g) => hasVigenciaData(mandatoAtual(g)) && !isMandatoVigente(mandatoAtual(g)) },
    { label: 'Vigência sem Data', count: semDataVigencia, color: 'text-gray-500', note: semMandato > 0 ? `${semMandato} sem mandato` : undefined, to: '/gremio-estudantil/gremios?vigencia=sem-data', match: (g) => !hasVigenciaData(mandatoAtual(g)) },
  ];

  // Inconsistências: a situação informada não combina com a vigência do mandato.
  const vencido = (g: Gremio) => hasVigenciaData(mandatoAtual(g)) && !isMandatoVigente(mandatoAtual(g));
  const inconsistencias: Card[] = [
    { label: 'Ativos com Vigência Vencida', count: gremios.filter((g) => g.status === 'ATIVO' && vencido(g)).length, color: 'text-red-600', note: 'conferir a situação', to: '/gremio-estudantil/gremios?status=ATIVO&vigencia=vencido', match: (g) => g.status === 'ATIVO' && vencido(g) },
    { label: 'Em Atualização com Vigência Vigente', count: gremios.filter((g) => g.status === 'EM_ATUALIZACAO' && isMandatoVigente(mandatoAtual(g))).length, color: 'text-orange-500', note: 'conferir a situação', to: '/gremio-estudantil/gremios?status=EM_ATUALIZACAO&vigencia=vigente', match: (g) => g.status === 'EM_ATUALIZACAO' && isMandatoVigente(mandatoAtual(g)) },
  ];

  // Pendências de documentos e contatos (regras em ../utils.ts).
  const pendencias: Card[] = (Object.keys(PENDENCIAS) as PendenciaKey[]).map((k) => ({
    label: PENDENCIAS[k].label,
    count: gremios.filter(PENDENCIAS[k].match).length,
    color: 'text-yellow-600',
    to: `/gremio-estudantil/gremios?pendencia=${k}`,
    match: PENDENCIAS[k].match,
  }));

  // Ranking por GRE: quem tem menos grêmios ativos aparece primeiro.
  const resumo = (lista: Gremio[]) => ({
    total: lista.length,
    ativos: lista.filter((g) => g.status === 'ATIVO').length,
    emAtualizacao: lista.filter((g) => g.status === 'EM_ATUALIZACAO').length,
    vencidos: lista.filter(vencido).length,
    semDocumento: lista.filter((g) => PENDENCIAS.estatuto.match(g) || PENDENCIAS.ata.match(g)).length,
  });
  const agrupar = (chave: (g: Gremio) => string | null | undefined) => {
    const m = new Map<string, Gremio[]>();
    gremios.forEach((g) => { const k = chave(g); if (k) m.set(k, [...(m.get(k) ?? []), g]); });
    return [...m].map(([nome, lista]) => ({ nome, ...resumo(lista) }));
  };
  const rankingGre = agrupar((g) => g.school.gre || 'Sem GRE').sort((a, b) => a.ativos / a.total - b.ativos / b.total || b.total - a.total);
  const porTecnico = agrupar((g) => g.tecnico).sort((a, b) => a.nome.localeCompare(b.nome));
  const pct = (n: number, t: number) => (t ? Math.round((100 * n) / t) : 0);

  // Detalhamento do card clicado: quantos grêmios por GRE
  const porGre = detalhe
    ? [...gremios.reduce((m, g) => {
        const k = g.school.gre || 'Sem GRE';
        const cur = m.get(k) ?? { n: 0, total: 0 };
        cur.total += 1;
        if (detalhe.match(g)) cur.n += 1;
        return m.set(k, cur);
      }, new Map<string, { n: number; total: number }>())]
        .filter(([, v]) => v.n > 0)
        .sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
    : [];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">Visão geral dos grêmios estudantis</p>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setDetalhe(c)}
            className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-blue-400 hover:shadow-sm transition cursor-pointer"
          >
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.count}</p>
            {c.note && <p className="text-xs text-gray-400 mt-1">{c.note}</p>}
          </button>
        ))}
      </div>

      <h2 className="text-sm font-semibold text-gray-700 mb-3">Pendências de cadastro</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {[...pendencias, ...inconsistencias].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setDetalhe(c)}
            className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-blue-400 hover:shadow-sm transition cursor-pointer"
          >
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.count}</p>
            {c.note && <p className="text-xs text-gray-400 mt-1">{c.note}</p>}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 mb-8">
        <div className="px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-900">Ranking por GRE</h3>
          <p className="text-xs text-gray-500 mt-0.5">Das menos para as mais atualizadas (% de grêmios ativos)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['GRE', 'Total', 'Ativos', 'Em atualização', '% ativos', 'Vigência vencida', 'Sem estatuto/ata'].map((h, i) => (
                  <th key={h} className={`px-4 py-2.5 text-xs font-medium text-gray-500 uppercase ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rankingGre.map((g) => (
                <tr key={g.nome} className="hover:bg-gray-50">
                  <td className="px-4 py-2"><Link to={`/gremio-estudantil/gremios?gre=${encodeURIComponent(g.nome)}`} className="text-blue-700 hover:underline">{g.nome}</Link></td>
                  <td className="px-4 py-2 text-right text-gray-700">{g.total}</td>
                  <td className="px-4 py-2 text-right text-green-700">{g.ativos}</td>
                  <td className="px-4 py-2 text-right text-orange-600">{g.emAtualizacao}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-20 h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-green-500" style={{ width: `${pct(g.ativos, g.total)}%` }} /></div>
                      <span className="w-9 text-gray-700">{pct(g.ativos, g.total)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right text-red-600">{g.vencidos}</td>
                  <td className="px-4 py-2 text-right text-yellow-700">{g.semDocumento}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {porTecnico.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 mb-8">
          <div className="px-5 py-4 border-b">
            <h3 className="font-semibold text-gray-900">Por técnico responsável</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Técnico', 'Total', 'Ativos', 'Em atualização', 'Vigência vencida', 'Sem estatuto/ata'].map((h, i) => (
                    <th key={h} className={`px-4 py-2.5 text-xs font-medium text-gray-500 uppercase ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {porTecnico.map((t) => (
                  <tr key={t.nome} className="hover:bg-gray-50">
                    <td className="px-4 py-2"><Link to={`/gremio-estudantil/gremios?tecnico=${encodeURIComponent(t.nome)}`} className="text-blue-700 hover:underline">{t.nome}</Link></td>
                    <td className="px-4 py-2 text-right text-gray-700">{t.total}</td>
                    <td className="px-4 py-2 text-right text-green-700">{t.ativos}</td>
                    <td className="px-4 py-2 text-right text-orange-600">{t.emAtualizacao}</td>
                    <td className="px-4 py-2 text-right text-red-600">{t.vencidos}</td>
                    <td className="px-4 py-2 text-right text-yellow-700">{t.semDocumento}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b flex items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-900">Mandatos Vencendo nos Próximos {janela} Dias ({mandatosVencendo.length})</h3>
          <div className="flex gap-1">
            {JANELAS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setJanela(d)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${janela === d ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
              >
                {d} dias
              </button>
            ))}
          </div>
        </div>
        {mandatosVencendo.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">Nenhum mandato vencendo em breve</p>
        ) : (
          <div className="divide-y">
            {mandatosVencendo.map(({ gremio, mandato }) => (
              <Link
                key={gremio.id}
                to={`/gremio-estudantil/gremios/${gremio.id}`}
                className="px-5 py-3 flex items-center justify-between text-sm hover:bg-gray-50"
              >
                <span className="font-medium text-gray-800">{gremio.school.name}</span>
                <span className="text-orange-600">
                  Vence em {formatDate(mandato!.dataVigencia)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Janela com o detalhamento por GRE do cartão clicado */}
      <Modal open={!!detalhe} onClose={() => setDetalhe(null)} title={detalhe ? `${detalhe.label}: ${detalhe.count}` : ''} size="md">
        {detalhe && (
          <div className="flex flex-col gap-4">
            <div className="max-h-[60vh] overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 text-xs font-medium text-gray-500 uppercase text-left">GRE</th>
                    <th className="px-4 py-2.5 text-xs font-medium text-gray-500 uppercase text-right">Grêmios</th>
                    <th className="px-4 py-2.5 text-xs font-medium text-gray-500 uppercase text-right">Total da GRE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {porGre.map(([gre, v]) => (
                    <tr key={gre}>
                      <td className="px-4 py-2 text-gray-700">{gre}</td>
                      <td className="px-4 py-2 text-right font-medium text-gray-900">{v.n}</td>
                      <td className="px-4 py-2 text-right text-gray-500">{v.total}</td>
                    </tr>
                  ))}
                  {porGre.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-400">Nenhum grêmio nesta situação</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <Link to={detalhe.to} className="text-sm font-medium text-blue-700 hover:underline">Ver lista de grêmios →</Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
