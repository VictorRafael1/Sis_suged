// MAPA DO PIAUÍ (biblioteca Leaflet): um marcador colorido por escola, mostrando a quantidade de kits.
// Cores: cinza = nenhum kit | azul = 1 a 2 | verde = 3 a 5 | laranja = 6 ou mais.
// A configuração do mapa (centro, zoom, limites) está em constants/piauiMap.ts.
//
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { School } from '@/core/types';
import { PIAUI_MAP } from '../../constants/piauiMap';
import { Link } from 'react-router-dom';

// Fix Leaflet default icons in Vite
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Define a cor do marcador conforme a quantidade de kits. Para mudar as faixas, edite aqui.
const getMarkerColor = (kitCount: number): string => {
  if (kitCount === 0) return '#9ca3af';
  if (kitCount <= 2) return '#3b82f6';
  if (kitCount <= 5) return '#22c55e';
  return '#f97316';
};

// Desenha o marcador (círculo colorido com o número de kits dentro).
const createColoredIcon = (color: string, total: number) =>
  L.divIcon({
    className: '',
    html: `<div style="
      position: relative;
      width: 32px; height: 32px;
    ">
      <div style="
        width: 32px; height: 32px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>
      <span style="
        position: absolute;
        top: 3px; left: 0; width: 26px;
        text-align: center;
        font-size: 10px;
        font-weight: 700;
        color: white;
        line-height: 1;
        text-shadow: 0 1px 2px rgba(0,0,0,0.5);
      ">${total}</span>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -34],
  });

// Mantém o mapa enquadrado nos limites do Piauí.
function BoundsController() {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(PIAUI_MAP.bounds);
  }, [map]);
  return null;
}

interface PiauiMapProps {
  schools: School[];
}

export default function PiauiMap({ schools }: PiauiMapProps) {
  // Um marcador por escola, na sua própria coordenada. Escolas sem kit ou sem
  // coordenada cadastrada (lat/lng = 0,0) não têm onde/o que mostrar no mapa.
  const visibleSchools = schools.filter(
    (s) => (s._count?.kits ?? 0) > 0 && !(s.lat === 0 && s.lng === 0)
  );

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
      <BoundsController />
      <TileLayer url={PIAUI_MAP.tileUrl} attribution={PIAUI_MAP.tileAttribution} />
      {visibleSchools.map((school) => {
        const kitCount = school._count?.kits ?? 0;
        const color = getMarkerColor(kitCount);
        return (
          <Marker
            key={school.id}
            position={[school.lat, school.lng]}
            icon={createColoredIcon(color, kitCount)}
          >
            <Popup maxWidth={280}>
              <div className="min-w-[200px]">
                <p className="font-bold text-gray-900 text-sm mb-1">{school.name}</p>
                <p className="text-xs text-gray-500 mb-2">{school.municipio || 'Sem município'} — {school.gre}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">
                    {kitCount} kit(s)
                  </span>
                  <Link to={`/escolas/${school.id}`} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                    Ver →
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
