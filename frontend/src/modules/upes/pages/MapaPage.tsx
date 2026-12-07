// MAPA DO UPES (/upes/mapa): mapa dos polos UAB e locais UAPI, com painel lateral de filtros
// (busca, IES, grau, programa, mantenedor, curso UAPI) e lista de polos. Clicar em um polo o destaca.
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { UapiLocal, UpesOferta } from '../types';
import { getOfertas } from '../api/upes';
import { getLocais } from '../api/uapi';
import { GRAUS, formatNumber } from '../utils';
import UpesMap, { MANTENEDOR_COLORS, PoloPoint, UAPI_COLOR, colorFor } from '../components/UpesMap';

const selectClass = 'border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function MapaPage() {
  const [ofertas, setOfertas] = useState<UpesOferta[] | null>(null);
  const [search, setSearch] = useState('');
  const [ies, setIes] = useState('');
  const [grau, setGrau] = useState('');
  const [programa, setPrograma] = useState('');
  const [mantenedor, setMantenedor] = useState('');
  const [locais, setLocais] = useState<UapiLocal[]>([]);
  // Mostrar ou ocultar cada camada do mapa (polos UAB / locais UAPI).
  const [showUab, setShowUab] = useState(true);
  const [showUapi, setShowUapi] = useState(true);
  const [cursoUapi, setCursoUapi] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => { getOfertas().then(setOfertas); getLocais().then(setLocais); }, []);

  // Opções das caixas de filtro.
  const options = useMemo(() => ({
    ies: [...new Set(ofertas?.map((o) => o.ies))].sort(),
    programas: [...new Set(ofertas?.map((o) => o.programa))].sort(),
    mantenedores: [...new Set(ofertas?.map((o) => o.polo.mantenedor).filter(Boolean))].sort(),
  }), [ofertas]);

  // Os filtros valem para as ofertas; cada polo é reagregado só com o que sobra
  // Aplica os filtros e agrupa as ofertas por polo; "semLocal" = polos sem coordenadas (não aparecem no mapa).
  const { points, semLocal } = useMemo(() => {
    const term = search.toLowerCase();
    const map = new Map<string, PoloPoint>();
    const noCoords = new Set<string>();
    (ofertas ?? [])
      .filter((o) => !ies || o.ies === ies)
      .filter((o) => !grau || o.grau === grau)
      .filter((o) => !programa || o.programa === programa)
      .filter((o) => !mantenedor || o.polo.mantenedor === mantenedor)
      .filter((o) => !term || o.polo.nome.toLowerCase().includes(term))
      .forEach((o) => {
        if (o.polo.lat == null || o.polo.lng == null) { noCoords.add(o.polo.nome); return; }
        const p = map.get(o.poloId) ?? {
          id: o.poloId, nome: o.polo.nome, mantenedor: o.polo.mantenedor,
          lat: o.polo.lat, lng: o.polo.lng, alunos: 0, ofertas: [],
        };
        p.alunos += o.alunos;
        p.ofertas.push(o);
        map.set(o.poloId, p);
      });
    return { points: [...map.values()].sort((a, b) => b.alunos - a.alunos), semLocal: [...noCoords] };
  }, [ofertas, search, ies, grau, programa, mantenedor]);

  const cursosUapi = useMemo(() => [...new Set(locais.flatMap((l) => l.ofertas.map((o) => o.curso)))].sort(), [locais]);
  // Só os locais que têm o curso escolhido (a lista de ofertas do popup também fica só com ele)
  const uapiVisiveis = useMemo(() => {
    if (!showUapi) return [];
    return locais
      .map((l) => (cursoUapi ? { ...l, ofertas: l.ofertas.filter((o) => o.curso === cursoUapi) } : l))
      .filter((l) => !cursoUapi || l.ofertas.length > 0);
  }, [locais, showUapi, cursoUapi]);
  const uapiSemLocal = uapiVisiveis.filter((l) => l.lat == null || l.lng == null).length;

  const selected = points.find((p) => p.id === selectedId);
  const totalAlunos = points.reduce((s, p) => s + p.alunos, 0);

  return (
    <div className="flex h-[calc(100vh-6.5rem)] overflow-hidden">
      {panelOpen && (
        <div className="w-80 bg-white border-r flex flex-col h-full flex-shrink-0">
          <div className="px-4 py-4 border-b">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Polos no mapa</h2>
              <button onClick={() => setPanelOpen(false)} className="text-gray-400 hover:text-gray-600" title="Ocultar painel">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-2">
              <input className={selectClass} placeholder="Buscar polo..." value={search} onChange={(e) => setSearch(e.target.value)} />
              <select className={selectClass} value={mantenedor} onChange={(e) => setMantenedor(e.target.value)}>
                <option value="">Todos os mantenedores</option>
                {options.mantenedores.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <select className={selectClass} value={ies} onChange={(e) => setIes(e.target.value)}>
                <option value="">Todas as IES</option>
                {options.ies.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <select className={selectClass} value={grau} onChange={(e) => setGrau(e.target.value)}>
                <option value="">Todos os graus</option>
                {GRAUS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <select className={selectClass} value={programa} onChange={(e) => setPrograma(e.target.value)}>
                <option value="">Todos os programas</option>
                {options.programas.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="px-4 py-3 border-b space-y-2">
            <p className="text-xs font-medium text-gray-500">CAMADAS</p>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={showUab} onChange={(e) => setShowUab(e.target.checked)} />
              Polos UAB — cursos em andamento
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={showUapi} onChange={(e) => setShowUapi(e.target.checked)} />
              <span className="w-3 h-3 rounded-full border-2 bg-white" style={{ borderColor: UAPI_COLOR }} />
              Polos UAPI — ofertas previstas
            </label>
            {showUapi && (
              <>
                <select className={selectClass} value={cursoUapi} onChange={(e) => setCursoUapi(e.target.value)}>
                  <option value="">Todos os cursos UAPI</option>
                  {cursosUapi.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                <p className="text-xs text-gray-500">
                  {uapiVisiveis.length - uapiSemLocal} local(is) UAPI no mapa{uapiSemLocal > 0 ? ` · ${uapiSemLocal} sem coordenadas` : ''}
                </p>
              </>
            )}
          </div>

          <div className="px-4 py-3 border-b bg-gray-50">
            <p className="text-xs font-medium text-gray-500 mb-2">LEGENDA — cor: mantenedor · tamanho: alunos</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {Object.entries(MANTENEDOR_COLORS).map(([label, color]) => (
                <div key={label} className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-xs text-gray-600">{label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {points.length} polo(s) · {formatNumber(totalAlunos)} aluno(s)
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!ofertas ? (
              <p className="text-center text-gray-400 text-sm py-8">Carregando...</p>
            ) : points.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8 px-4">
                Nenhum polo com localização para esses filtros.{' '}
                {ofertas.length === 0 && <Link to="/upes/ofertas" className="text-blue-600 hover:underline">Importe a planilha</Link>}
              </p>
            ) : (
              points.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 border-b text-left transition-colors ${
                    p.id === selectedId ? 'bg-blue-50' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: colorFor(p.mantenedor) }} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{p.nome}</p>
                      <p className="text-xs text-gray-400 truncate">{p.mantenedor || '—'} · {p.ofertas.length} curso(s)</p>
                    </div>
                  </div>
                  <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                    {formatNumber(p.alunos)}
                  </span>
                </button>
              ))
            )}
            {semLocal.length > 0 && (
              <p className="text-xs text-yellow-700 bg-yellow-50 px-4 py-3">
                {semLocal.length} polo(s) sem localização, fora do mapa: {semLocal.join(', ')}. Informe latitude e longitude em{' '}
                <Link to="/upes/polos" className="underline">Polos</Link>.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 relative">
        {!panelOpen && (
          <button
            onClick={() => setPanelOpen(true)}
            className="absolute top-4 left-4 z-[1000] bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm shadow hover:bg-gray-50"
          >
            Filtros e lista
          </button>
        )}
        <UpesMap points={showUab ? points : []} selected={selected} onSelect={setSelectedId} uapi={uapiVisiveis} />
      </div>
    </div>
  );
}
