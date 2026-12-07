// GEOLOCALIZAÇÃO (/monitoramento-kits/mapa): mapa do Piauí com as escolas, painel lateral com busca e
// lista, legenda de cores e a opção "refinar localizações" (recalcula coordenadas pelo município).
// Exige a permissão "canViewMap".
//
import { useEffect, useRef, useState } from 'react';
import { School, GRE_OPTIONS } from '@/core/types';
import { getSchools, refineLocations } from '@/core/api/schools';
import PiauiMap from '../components/map/PiauiMap';
import { Link } from 'react-router-dom';

// Legenda das cores do mapa (deve combinar com getMarkerColor em components/map/PiauiMap.tsx).
const markerLegend = [
  { color: '#3b82f6', label: '1–2 kits' },
  { color: '#22c55e', label: '3–5 kits' },
  { color: '#f97316', label: '6+ kits' },
];

export default function MapPage() {
  // Escolas, filtros e controle do painel lateral e da janela de progresso.
  const [schools, setSchools] = useState<School[]>([]);
  const [filtered, setFiltered] = useState<School[]>([]);
  const [search, setSearch] = useState('');
  const [greFilter, setGreFilter] = useState('');
  const [panelOpen, setPanelOpen] = useState(true);
  const [refining, setRefining] = useState(false);
  const [refineProgress, setRefineProgress] = useState<{ processed: number; updated: number; total: number; done: boolean } | null>(null);
  const cancelRef = useRef(false);

  // Ao abrir: carrega as escolas.
  useEffect(() => {
    getSchools().then((r) => setSchools(r.data));
  }, []);

  // Aplica busca e filtro de GRE.
  useEffect(() => {
    let result = schools;
    if (search) result = result.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));
    if (greFilter) result = result.filter((s) => s.gre === greFilter);
    setFiltered(result);
  }, [schools, search, greFilter]);

  // Refina as coordenadas em lotes de 5 escolas (com barra de progresso e opção de cancelar).
  const handleRefine = async () => {
    setRefining(true);
    cancelRef.current = false;
    setRefineProgress(null);
    let offset = 0;
    while (!cancelRef.current) {
      try {
        const res = await refineLocations(offset);
        setRefineProgress(res.data);
        if (res.data.done) {
          getSchools().then((r) => setSchools(r.data));
          break;
        }
        offset = res.data.processed;
      } catch {
        break;
      }
    }
    setRefining(false);
  };

  return (
    <div className="flex h-[calc(100vh-6.5rem)] overflow-hidden" style={{ marginLeft: 0 }}>
      {/* Side panel */}
      {panelOpen && (
        <div className="w-72 bg-white border-r flex flex-col h-full flex-shrink-0">
          <div className="px-4 py-4 border-b">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900">Escolas</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefine}
                  disabled={refining}
                  title="Refinar localizações pelo nome da escola"
                  className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-40 font-medium"
                >
                  {refining ? 'Refinando...' : 'Refinar locais'}
                </button>
                <button onClick={() => setPanelOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <input
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
              placeholder="Buscar escola..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={greFilter}
              onChange={(e) => setGreFilter(e.target.value)}
            >
              <option value="">Todas as GREs</option>
              {GRE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          {/* Legend */}
          <div className="px-4 py-3 border-b bg-gray-50">
            <p className="text-xs font-medium text-gray-500 mb-2">LEGENDA</p>
            <div className="space-y-1.5">
              {markerLegend.map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs text-gray-600">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* School list */}
          <div className="flex-1 overflow-y-auto">
            {filtered.filter((s) => (s._count?.kits ?? 0) > 0).map((school) => (
              <Link
                key={school.id}
                to={`/escolas/${school.id}`}
                className="flex items-center justify-between px-4 py-3 border-b hover:bg-blue-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{school.name}</p>
                  <p className="text-xs text-gray-400 truncate">{school.gre}</p>
                </div>
                <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                  {school._count?.kits ?? 0}
                </span>
              </Link>
            ))}
            {filtered.filter((s) => (s._count?.kits ?? 0) > 0).length === 0 && (
              <p className="text-center text-gray-400 text-sm py-8">Nenhuma escola</p>
            )}
          </div>
        </div>
      )}

      {/* Map */}
      <div className="flex-1 relative">
        {!panelOpen && (
          <button
            onClick={() => setPanelOpen(true)}
            className="absolute top-4 left-4 z-[1000] bg-white shadow-md rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
            Escolas
          </button>
        )}
        <PiauiMap schools={filtered} />
      </div>

      {/* Refine locations modal */}
      {(refining || refineProgress) && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[2000]">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80 space-y-4">
            <h3 className="font-semibold text-gray-900">Refinando localizações</h3>
            <p className="text-sm text-gray-500">
              Buscando coordenadas pelo nome de cada escola via Nominatim (1 escola/seg).
            </p>
            {refineProgress && (
              <>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${Math.round((refineProgress.processed / refineProgress.total) * 100)}%` }}
                  />
                </div>
                <p className="text-sm text-gray-700">
                  {refineProgress.processed} / {refineProgress.total} escolas
                  {' — '}<span className="text-green-600 font-medium">{refineProgress.updated} atualizadas</span>
                </p>
                {refineProgress.done && (
                  <p className="text-sm font-medium text-green-700">Concluído!</p>
                )}
              </>
            )}
            {!refineProgress?.done && (
              <button
                onClick={() => { cancelRef.current = true; }}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Cancelar
              </button>
            )}
            {refineProgress?.done && (
              <button
                onClick={() => setRefineProgress(null)}
                className="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700"
              >
                Fechar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
