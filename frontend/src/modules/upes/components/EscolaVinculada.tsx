// CAMPO "ESCOLA VINCULADA" do polo UAPI: liga o polo a uma escola cadastrada no sistema para mostrar
// quantos kits ela tem (dado real do módulo Monitoramento de Kits) e compará-lo com o número da planilha.
// Sugere escolas do mesmo município e permite buscar por nome.
//
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Input from '@/core/components/ui/Input';
import { getSchools } from '@/core/api/schools';
import { School } from '@/core/types';
import { UapiLocal } from '../types';
import { stripAccents } from '../utils';

interface Props {
  schoolId: string | null;
  onChange: (id: string | null) => void;
  // Escola já vinculada ao local no servidor (usada enquanto a lista de escolas carrega)
  atual: UapiLocal['school'];
  // Município do local: as escolas dele são sugeridas sem precisar digitar
  municipio?: string;
  // Kits informados na planilha, para comparar com o número real do monitoramento
  kitsPlanilha?: number | null;
  readOnly?: boolean;
}

// Compara textos ignorando acentos e maiúsculas.
const fold = (s: string) => stripAccents(s).toLowerCase().trim();

// Escola vinculada ao polo UAPI. Os kits vêm do módulo de monitoramento de kits (contagem real por escola).
export default function EscolaVinculada({ schoolId, onChange, atual, municipio, kitsPlanilha, readOnly }: Props) {
  const [schools, setSchools] = useState<School[]>([]);
  const [busca, setBusca] = useState('');
  useEffect(() => { getSchools().then((r) => setSchools(r.data)); }, []);

  const escola = schools.find((s) => s.id === schoolId) ?? (atual && atual.id === schoolId ? atual : null);
  const kits = escola ? escola._count?.kits ?? 0 : 0;

  // Escolas sugeridas: as que combinam com a busca ou, sem busca, as do mesmo município.
  const sugestoes = useMemo(() => {
    const term = fold(busca);
    if (term.length >= 2) {
      return schools.filter((s) => fold(`${s.name} ${s.municipio} ${s.inep}`).includes(term)).slice(0, 6);
    }
    return municipio ? schools.filter((s) => fold(s.municipio || '') === fold(municipio)).slice(0, 6) : [];
  }, [busca, schools, municipio]);

  return (
    <div className="border-t pt-4">
      <p className="text-sm font-medium text-gray-700 mb-1">Escola vinculada (monitoramento de kits)</p>

      {escola ? (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-3 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-blue-900 truncate" title={escola.name}>{escola.name}</p>
              <p className="text-xs text-blue-700">INEP {escola.inep}{escola.municipio ? ` · ${escola.municipio}` : ''}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-blue-900 leading-none">{kits}</p>
              <p className="text-[11px] text-blue-700">kit(s) no sistema</p>
            </div>
          </div>
          {kitsPlanilha != null && (
            <p className={`text-xs mt-2 ${kitsPlanilha === kits ? 'text-green-700' : 'text-yellow-700'}`}>
              Planilha informava {kitsPlanilha} kit(s) — {kitsPlanilha === kits ? 'confere com o sistema.' : 'diferente do número real cadastrado.'}
            </p>
          )}
          <div className="flex items-center justify-between mt-2">
            <Link to={`/escolas/${escola.id}`} className="text-xs text-blue-700 hover:underline">Ver escola e kits →</Link>
            {!readOnly && <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => onChange(null)}>Desvincular</button>}
          </div>
        </div>
      ) : readOnly ? (
        <p className="text-sm text-gray-400">Nenhuma escola vinculada.</p>
      ) : (
        <div>
          <Input placeholder="Buscar escola por nome, município ou INEP..." value={busca} onChange={(e) => setBusca(e.target.value)} />
          {sugestoes.length > 0 && (
            <>
              {busca.trim().length < 2 && <p className="text-[11px] text-gray-500 mt-1">Escolas em {municipio}:</p>}
              <ul className="mt-1 border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-44 overflow-y-auto">
                {sugestoes.map((s) => (
                  <li key={s.id}>
                    <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50" onClick={() => { onChange(s.id); setBusca(''); }}>
                      {s.name} <span className="text-xs text-gray-400">· {s.municipio || 'sem município'} · {s._count?.kits ?? 0} kit(s)</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {busca.trim().length >= 2 && sugestoes.length === 0 && <p className="text-xs text-gray-400 mt-1">Nenhuma escola encontrada.</p>}
          <p className="text-[11px] text-gray-400 mt-1">Nenhuma escola vinculada — o número de kits do sistema aparece depois de vincular.</p>
        </div>
      )}
    </div>
  );
}
