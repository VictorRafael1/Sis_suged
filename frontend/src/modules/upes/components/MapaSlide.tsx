import { useEffect, useMemo, useState } from 'react';
import { UapiLocal, UpesOferta } from '../types';
import { getOfertas } from '../api/upes';
import { getLocais } from '../api/uapi';
import { formatNumber } from '../utils';
import UpesMap, { MANTENEDOR_COLORS, PoloPoint, UAPI_COLOR } from './UpesMap';

// Versão do mapa do UPES para o Modo Painel: tela cheia, sem filtros nem lista lateral.
export default function MapaSlide() {
  const [ofertas, setOfertas] = useState<UpesOferta[] | null>(null);
  const [locais, setLocais] = useState<UapiLocal[]>([]);
  useEffect(() => { getOfertas().then(setOfertas); getLocais().then(setLocais); }, []);

  // Agrupa as ofertas por polo (um ponto no mapa por polo, somando alunos).
  const points = useMemo(() => {
    const map = new Map<string, PoloPoint>();
    (ofertas ?? []).forEach((o) => {
      if (o.polo.lat == null || o.polo.lng == null) return;
      const p = map.get(o.poloId) ?? {
        id: o.poloId, nome: o.polo.nome, mantenedor: o.polo.mantenedor,
        lat: o.polo.lat, lng: o.polo.lng, alunos: 0, ofertas: [],
      };
      p.alunos += o.alunos;
      p.ofertas.push(o);
      map.set(o.poloId, p);
    });
    return [...map.values()];
  }, [ofertas]);

  const alunos = points.reduce((s, p) => s + p.alunos, 0);

  return (
    <div className="relative h-full w-full">
      <UpesMap points={points} onSelect={() => {}} labelTop={10} uapi={locais} />
      <div className="absolute top-4 left-4 z-[1000] bg-white/95 rounded-xl shadow-lg border border-gray-200 px-5 py-4">
        <p className="text-sm text-gray-500">Polos UAB no Piauí</p>
        <p className="text-3xl font-bold text-gray-900 leading-tight">{formatNumber(points.length)} polos</p>
        <p className="text-lg text-gray-700">{formatNumber(alunos)} alunos · {formatNumber(ofertas?.length ?? 0)} ofertas</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 border-t border-gray-100 pt-3">
          {Object.entries(MANTENEDOR_COLORS).map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-xs text-gray-600">{label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1.5 mt-2">
          <span className="w-3 h-3 rounded-full border-2 bg-white" style={{ borderColor: UAPI_COLOR }} />
          <span className="text-xs text-gray-600">Polos UAPI — {formatNumber(locais.filter((l) => l.lat != null).length)} locais com oferta prevista</span>
        </div>
        <p className="text-[11px] text-gray-400 mt-2">tamanho do círculo = alunos</p>
      </div>
    </div>
  );
}
