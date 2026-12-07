// JANELA "PREENCHER LOCALIZAÇÃO VIA PLANILHA".
// Lê uma planilha com nome (e INEP) da escola + município/coordenadas e atualiza as escolas JÁ cadastradas.
// Por padrão só preenche o que estiver vazio; a opção "sobrescrever" troca também o que já existe.
//
import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { fillLocation } from '@/core/api/schools';
import { parseCoordPair } from '@/core/utils/coords';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Row {
  name: string;
  inep: string;
  municipio: string;
  lat?: number;
  lng?: number;
}

export default function FillLocationModal({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // rows = linhas da planilha | overwrite = sobrescrever dados existentes | result = relatório do servidor
  const [rows, setRows] = useState<Row[]>([]);
  const [parseError, setParseError] = useState('');
  const [loading, setLoading] = useState(false);
  const [overwrite, setOverwrite] = useState(false);
  const [result, setResult] = useState<{ updated: number; alreadyFilled: number; notFound: number; ambiguous: number; errors: string[] } | null>(null);

  // Chamado ao escolher o arquivo: lê e interpreta a planilha.
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError('');
    setRows([]);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        const get = (r: Record<string, unknown>, ...keys: string[]) => {
          const rLower = Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase().trim(), v]));
          for (const key of keys) {
            const val = rLower[key.toLowerCase()];
            if (val !== undefined && val !== '' && val !== null) return String(val).trim();
          }
          return '';
        };

        const parseCoord = (r: Record<string, unknown>, ...keys: string[]): number => {
          const raw = get(r, ...keys);
          if (!raw) return NaN;
          return parseFloat(raw.replace(',', '.'));
        };

        const parsed: Row[] = json.map((r, i) => {
          const rawInep = get(r, 'inep', 'codigo inep', 'código inep', 'cod inep');
          const cleanInep = rawInep ? rawInep.split('.')[0].replace(/\D/g, '').padStart(8, '0').slice(-8) : '';

          const coordsRaw = get(r, 'coordenadas', 'coordenada', 'coords', 'coord');
          const coordPair = coordsRaw ? parseCoordPair(coordsRaw) : null;

          const lat = coordPair ? coordPair[0] : (() => {
            const v = parseCoord(r, 'latitude', 'lat', 'latitude (graus)', 'coord_lat');
            return isNaN(v) ? undefined : v;
          })();
          const lng = coordPair ? coordPair[1] : (() => {
            const v = parseCoord(r, 'longitude', 'lng', 'lon', 'longitude (graus)', 'coord_lon');
            return isNaN(v) ? undefined : v;
          })();

          const row: Row = {
            name: get(r, 'nome', 'name', 'escola', 'school'),
            inep: cleanInep,
            municipio: get(r, 'município', 'municipio', 'cidade', 'city'),
            lat,
            lng,
          };
          if (!row.name) throw new Error(`Linha ${i + 2}: Nome é obrigatório`);
          return row;
        });

        setRows(parsed);
      } catch (err: unknown) {
        setParseError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Envia as linhas ao servidor para atualizar as escolas.
  const handleFill = async () => {
    setLoading(true);
    try {
      const res = await fillLocation(rows, overwrite);
      setResult(res.data);
      if (res.data.updated > 0) onSuccess();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setParseError(e.response?.data?.error ?? 'Erro ao conectar com o servidor. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRows([]);
    setParseError('');
    setResult(null);
    setOverwrite(false);
    if (inputRef.current) inputRef.current.value = '';
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Preencher Localização via Planilha" size="lg">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Formato esperado da planilha (.xlsx ou .csv):</p>
          <p className="font-mono text-xs">Nome | INEP | Município | Coordenadas</p>
          <p className="text-xs text-blue-600 mt-1">Coordenadas no formato: -5.0892, -42.8019 (também aceita colunas separadas Latitude e Longitude)</p>
          <p className="text-xs mt-1 text-blue-600">
            Não cria escolas novas. Cada linha é casada com uma escola já cadastrada — pelo INEP quando informado, senão pelo Nome —
            e por padrão só preenche Município e Coordenadas se estiverem em branco no cadastro.
          </p>
        </div>

        {!result && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Selecionar arquivo</label>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFile}
              className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
        )}

        {!result && (
          <label className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
              className="mt-0.5"
            />
            <span className="text-sm text-amber-800">
              <span className="font-medium">Sobrescrever município e coordenadas já preenchidos.</span>{' '}
              Use para revalidar escolas que já têm dado, substituindo pelo valor da planilha (ex: corrigir coordenadas salvas erradas).
              Deixe desmarcado para só preencher o que está em branco.
            </span>
          </label>
        )}

        {parseError && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{parseError}</p>
        )}

        {rows.length > 0 && !result && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">{rows.length} linha(s) encontrada(s) na planilha:</p>
            <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 text-gray-500">Nome</th>
                    <th className="text-left px-3 py-2 text-gray-500">INEP</th>
                    <th className="text-left px-3 py-2 text-gray-500">Município</th>
                    <th className="text-left px-3 py-2 text-gray-500">Coordenadas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2 font-mono">{r.inep || '—'}</td>
                      <td className="px-3 py-2">{r.municipio || '—'}</td>
                      <td className="px-3 py-2 font-mono">{r.lat !== undefined && r.lng !== undefined ? `${r.lat}, ${r.lng}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
              <p className="font-medium text-green-800">Preenchimento concluído!</p>
              <p className="text-green-700">{result.updated} escola(s) atualizada(s)</p>
              {result.alreadyFilled > 0 && (
                <p className="text-gray-600">{result.alreadyFilled} escola(s) já estavam com esses dados preenchidos</p>
              )}
              {result.notFound > 0 && (
                <p className="text-yellow-700">{result.notFound} linha(s) sem escola correspondente no sistema</p>
              )}
              {result.ambiguous > 0 && (
                <p className="text-orange-700">{result.ambiguous} linha(s) ignorada(s) — nome ambíguo (mais de uma escola com o mesmo nome)</p>
              )}
            </div>
            {result.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 max-h-40 overflow-y-auto space-y-0.5">
                {result.errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {rows.length > 0 && !result && (
            <Button onClick={handleFill} loading={loading}>
              Preencher {rows.length} escola(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
