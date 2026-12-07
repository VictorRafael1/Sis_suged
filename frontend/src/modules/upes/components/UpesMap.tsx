// MAPA DO UPES (Leaflet): um círculo por polo UAB (tamanho proporcional ao nº de alunos, cor pelo mantenedor)
// e anéis para os locais da UAPI. Usado na tela Mapa e no slide do Modo Painel.
//
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip, useMap } from 'react-leaflet';
import type { CircleMarker as LeafletCircleMarker } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PIAUI_MAP } from '@/modules/kit-monitoramento/constants/piauiMap';
import { UapiLocal, UpesOferta } from '../types';
import { formatNumber } from '../utils';

// Um ponto do mapa: polo com coordenadas, alunos e ofertas.
export interface PoloPoint {
  id: string;
  nome: string;
  mantenedor: string;
  lat: number;
  lng: number;
  alunos: number;
  ofertas: UpesOferta[];
}

export const UAPI_COLOR = '#0d9488';

// Cor de cada mantenedor. Para incluir um mantenedor novo, acrescente aqui.
export const MANTENEDOR_COLORS: Record<string, string> = {
  SEDUC: '#2563eb',
  PREFEITURA: '#16a34a',
  IFPI: '#f97316',
  UFPI: '#9333ea',
};
export const colorFor = (mantenedor: string) => MANTENEDOR_COLORS[mantenedor] ?? '#6b7280';

// Move o mapa até o polo escolhido.
function FlyTo({ target }: { target?: PoloPoint }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 9), { duration: 0.8 });
  }, [map, target]);
  return null;
}

interface Props {
  points: PoloPoint[];
  selected?: PoloPoint;
  onSelect: (id: string) => void;
  // Quantos polos (os com mais alunos) ganham o nome escrito no mapa — útil no painel, onde não há clique
  labelTop?: number;
  // Locais da UAPI (ofertas previstas): camada à parte, desenhada como anel vazado
  uapi?: UapiLocal[];
}

export default function UpesMap({ points, selected, onSelect, labelTop = 0, uapi = [] }: Props) {
  const refs = useRef(new Map<string, LeafletCircleMarker>());
  const maxAlunos = Math.max(1, ...points.map((p) => p.alunos));
  const labeled = new Set([...points].sort((a, b) => b.alunos - a.alunos).slice(0, labelTop).map((p) => p.id));

  // Abre o popup do polo escolhido na lista lateral
  useEffect(() => {
    if (selected) setTimeout(() => refs.current.get(selected.id)?.openPopup(), 850);
  }, [selected]);

  return (
    <MapContainer
      center={PIAUI_MAP.center}
      zoom={PIAUI_MAP.defaultZoom}
      minZoom={PIAUI_MAP.minZoom}
      maxZoom={PIAUI_MAP.maxZoom}
      maxBounds={PIAUI_MAP.bounds}
      maxBoundsViscosity={1.0}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer url={PIAUI_MAP.tileUrl} attribution={PIAUI_MAP.tileAttribution} />
      <FlyTo target={selected} />
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          ref={(m) => { if (m) refs.current.set(p.id, m); else refs.current.delete(p.id); }}
          center={[p.lat, p.lng]}
          radius={7 + 17 * Math.sqrt(p.alunos / maxAlunos)}
          pathOptions={{ color: '#ffffff', weight: 2, fillColor: colorFor(p.mantenedor), fillOpacity: 0.8 }}
          eventHandlers={{ click: () => onSelect(p.id) }}
        >
          {labeled.has(p.id) && (
            <Tooltip permanent direction="top" offset={[0, -6]}>
              {p.nome} · {formatNumber(p.alunos)}
            </Tooltip>
          )}
          <Popup maxWidth={340}>
            <div className="min-w-[260px]">
              <p className="font-bold text-gray-900 text-sm">{p.nome}</p>
              <p className="text-xs text-gray-500 mb-2">
                {p.mantenedor || 'Sem mantenedor'} · {p.ofertas.length} curso(s) · {formatNumber(p.alunos)} aluno(s)
              </p>
              <div className="max-h-48 overflow-y-auto border-t border-gray-100">
                {p.ofertas.map((o) => (
                  <div key={o.id} className="py-1.5 border-b border-gray-100 last:border-0">
                    <p className="text-xs font-medium text-gray-800 leading-snug">{o.curso}</p>
                    <p className="text-[11px] text-gray-500">
                      {o.ies} · {o.grau} · {o.programa}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {formatNumber(o.alunos)} aluno(s) · {o.anoEntrada} → {o.previsaoSaida}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Popup>
        </CircleMarker>
      ))}
      {uapi.filter((l) => l.lat != null && l.lng != null).map((l) => (
        <CircleMarker
          key={`uapi-${l.id}`}
          center={[l.lat as number, l.lng as number]}
          radius={6}
          pathOptions={{ color: UAPI_COLOR, weight: 3, fillColor: '#ffffff', fillOpacity: 0.9 }}
        >
          <Popup maxWidth={340}>
            <div className="min-w-[260px]">
              <p className="text-[11px] font-semibold uppercase" style={{ color: UAPI_COLOR }}>Polo UAPI · oferta prevista</p>
              <p className="font-bold text-gray-900 text-sm">{l.nome}</p>
              <p className="text-xs text-gray-500 mb-2">
                {[l.territorio, l.gre && `${l.gre} GRE`].filter(Boolean).join(' · ') || 'Sem território/GRE'}
              </p>
              {l.endereco && <p className="text-[11px] text-gray-500 mb-2 leading-snug">{l.endereco}</p>}
              <div className="max-h-40 overflow-y-auto border-t border-gray-100">
                {l.ofertas.map((o) => (
                  <div key={o.id} className="py-1.5 border-b border-gray-100 last:border-0">
                    <p className="text-xs font-medium text-gray-800">{o.curso}</p>
                    <p className="text-[11px] text-gray-500">
                      {o.grau} · {o.etapa}{o.vagas != null ? ` · ${o.vagas} vaga(s)` : ''}
                      {o.kitsInformados != null ? ` · ${o.kitsInformados} kit(s) na planilha` : ''}
                    </p>
                    {o.observacao && <p className="text-[11px] text-gray-400 italic">{o.observacao}</p>}
                  </div>
                ))}
              </div>
              {l.school && (
                <p className="text-[11px] text-gray-600 mt-2">
                  {l.school.name}: <strong>{l.school._count.kits} kit(s)</strong> no sistema
                </p>
              )}
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
