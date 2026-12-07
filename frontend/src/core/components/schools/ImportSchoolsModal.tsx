// JANELA "IMPORTAR ESCOLAS VIA PLANILHA".
// Fluxo: o usuário escolhe um arquivo Excel/CSV -> o site lê as linhas (biblioteca xlsx) e mostra uma
// prévia -> ao confirmar, envia ao servidor, que cria as escolas novas e informa o resultado.
// As colunas da planilha são reconhecidas por vários nomes possíveis (maiúsculas/minúsculas não importam).
//
import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importSchools } from '@/core/api/schools';
import { parseCoordPair } from '@/core/utils/coords';
import { normalizarGre } from '@/core/utils/gre';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// Formato de uma linha já interpretada.
interface Row {
  name: string;
  inep: string;
  gre: string;
  municipio: string;
  lat: number;
  lng: number;
  principalName: string;
  principalPhone: string;
}

export default function ImportSchoolsModal({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // rows = linhas lidas da planilha | parseError = erro ao ler | result = relatório devolvido pelo servidor
  const [rows, setRows] = useState<Row[]>([]);
  const [parseError, setParseError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ imported: number; skippedInvalid: number; skippedDuplicate: number; errors: string[] } | null>(null);

  // Chamado ao escolher o arquivo: lê a planilha e converte cada linha em uma escola.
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

        // Helper: find value case-insensitively by multiple possible key names
        const get = (r: Record<string, unknown>, ...keys: string[]) => {
          const rLower = Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase().trim(), v]));
          for (const key of keys) {
            const val = rLower[key.toLowerCase()];
            if (val !== undefined && val !== '' && val !== null) return String(val).trim();
          }
          return '';
        };

        // Parse coordinate: handles both "." and "," as decimal separator
        const parseCoord = (r: Record<string, unknown>, ...keys: string[]): number => {
          const raw = get(r, ...keys);
          if (!raw) return NaN;
          return parseFloat(raw.replace(',', '.'));
        };

        const parsed: Row[] = json.map((r, i) => {
          // Clean INEP: Excel may store as float (e.g. 22140123.1 → 22140123)
          const rawInep = get(r, 'inep', 'codigo inep', 'código inep', 'cod inep');
          const cleanInep = rawInep.split('.')[0].replace(/\D/g, '').padStart(8, '0').slice(-8);

          // Try single "Coordenadas" column first (accepts "-5.0892, -42.8019" or "-5,0892, -42,8019")
          const coordsRaw = get(r, 'coordenadas', 'coordenada', 'coords', 'coord');
          const coordPair = coordsRaw ? parseCoordPair(coordsRaw) : null;

          const row: Row = {
            name: get(r, 'nome', 'name', 'escola', 'school'),
            inep: cleanInep,
            gre: normalizarGre(get(r, 'gre', 'regional', 'cre')).gre,
            municipio: get(r, 'município', 'municipio', 'cidade', 'city'),
            lat: coordPair ? coordPair[0] : (() => {
              const v = parseCoord(r, 'latitude', 'lat', 'latitude (graus)', 'coord_lat');
              return isNaN(v) ? 0 : v;
            })(),
            lng: coordPair ? coordPair[1] : (() => {
              const v = parseCoord(r, 'longitude', 'lng', 'lon', 'longitude (graus)', 'coord_lon');
              return isNaN(v) ? 0 : v;
            })(),
            principalName: get(r, 'diretor', 'diretora', 'diretor(a)', 'principalname', 'principal'),
            principalPhone: get(r, 'telefone', 'fone', 'phone', 'tel', 'principalphone'),
          };
          if (!row.name || !row.inep) throw new Error(`Linha ${i + 2}: Nome e INEP são obrigatórios`);
          return row;
        });

        setRows(parsed);
      } catch (err: unknown) {
        setParseError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Envia as linhas ao servidor.
  const handleImport = async () => {
    setLoading(true);
    try {
      const res = await importSchools(rows);
      setResult(res.data);
      if (res.data.imported > 0) onSuccess();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setParseError(e.response?.data?.error ?? 'Erro ao conectar com o servidor. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Fecha a janela e limpa tudo.
  const handleClose = () => {
    setRows([]);
    setParseError('');
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Importar Escolas via Planilha" size="lg">
      <div className="space-y-4">
        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Formato esperado da planilha (.xlsx ou .csv):</p>
          <p className="font-mono text-xs">Nome | INEP | GRE | Município | Coordenadas | Diretor | Telefone</p>
          <p className="text-xs text-blue-600 mt-1">Coordenadas no formato: -5.0892, -42.8019 (também aceita colunas separadas Latitude e Longitude)</p>
          <p className="text-xs mt-1 text-blue-600">Escolas com INEP já cadastrado serão ignoradas automaticamente.</p>
          <p className="text-xs mt-1 text-blue-600">Apenas Nome e INEP são obrigatórios — os demais campos, se não preenchidos, ficarão em branco e poderão ser completados depois pela edição da escola.</p>
        </div>

        {/* File input */}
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

        {parseError && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{parseError}</p>
        )}

        {/* Preview */}
        {rows.length > 0 && !result && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">{rows.length} escola(s) encontrada(s) na planilha:</p>
            <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 text-gray-500">Nome</th>
                    <th className="text-left px-3 py-2 text-gray-500">INEP</th>
                    <th className="text-left px-3 py-2 text-gray-500">GRE</th>
                    <th className="text-left px-3 py-2 text-gray-500">Diretor(a)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2 font-mono">{r.inep}</td>
                      <td className="px-3 py-2">{r.gre}</td>
                      <td className="px-3 py-2">{r.principalName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="space-y-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
              <p className="font-medium text-green-800">Importação concluída!</p>
              <p className="text-green-700">{result.imported} escola(s) importada(s)</p>
              {result.skippedDuplicate > 0 && (
                <p className="text-yellow-700">{result.skippedDuplicate} escola(s) ignorada(s) — INEP já cadastrado</p>
              )}
              {result.skippedInvalid > 0 && (
                <p className="text-red-700">{result.skippedInvalid} escola(s) ignorada(s) — dados inválidos (veja detalhes abaixo)</p>
              )}
            </div>
            {result.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                {result.errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {rows.length > 0 && !result && (
            <Button onClick={handleImport} loading={loading}>
              Importar {rows.length} escola(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
