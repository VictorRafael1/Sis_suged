// JANELA "IMPORTAR KITS VIA PLANILHA".
// A planilha precisa trazer GRE, município, INEP, nome da escola e quantidade de kits.
// O servidor cria as escolas que não existem e SUBSTITUI os kits de mediação de cada escola citada
// pela quantidade da planilha. Mostra prévia, avisos e um relatório final.
//
import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importKits } from '../../api/kits';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Row {
  gre: string;
  municipio: string;
  inep: string;
  schoolName: string;
  quantity: number;
}

export default function ImportKitsModal({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // rows = linhas lidas | parseWarnings = avisos da leitura | result = relatório do servidor
  const [rows, setRows] = useState<Row[]>([]);
  const [parseError, setParseError] = useState('');
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ schoolsCreated: number; schoolsFound: number; kitsCreated: number; kitsReplaced: number; errors: string[]; geocodingFailed: { municipio: string; schoolCount: number; kitCount: number }[] } | null>(null);

  // Lê a planilha escolhida e converte cada linha.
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

        const validRows: Row[] = [];
        const warnings: string[] = [];
        let noInepCount = 0;

        json.forEach((r, i) => {
          const inepRaw = get(r, 'inep', 'código inep', 'codigo inep', 'cod inep');
          // Excel stores large numbers as floats (e.g. 22140123.0) — strip decimal part
          const inep = inepRaw.split('.')[0].replace(/\D/g, '').padStart(8, '0').slice(-8);
          const schoolName = get(r, 'escola', 'nome da escola', 'school', 'name');
          const gre = get(r, 'gre', 'regional', 'gerência', 'gerencia');
          const municipio = get(r, 'município', 'municipio', 'cidade', 'city');
          const qtyRaw = get(r, 'quantidade de kit', 'quantidade', 'qtd', 'qtt', 'kits', 'quantity');
          const quantity = parseInt(qtyRaw, 10);

          if (!schoolName) { warnings.push(`Linha ${i + 2}: Nome da escola ausente — ignorado`); return; }
          if (qtyRaw === '' || isNaN(quantity) || quantity < 0) { warnings.push(`Linha ${i + 2}: Quantidade inválida — ignorado`); return; }

          const hasValidInep = inep && inep.replace(/^0+/, '').length > 0 && inep.length >= 7;
          const finalInep = hasValidInep ? inep : `NOINEP${(++noInepCount).toString().padStart(2, '0')}`;

          validRows.push({ gre, municipio, inep: finalInep, schoolName, quantity });
        });

        setRows(validRows);
        setParseWarnings(warnings);
      } catch (err: unknown) {
        setParseError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Envia as linhas ao servidor (pode demorar alguns minutos).
  const handleImport = async () => {
    setLoading(true);
    try {
      const res = await importKits(rows);
      setResult(res.data);
      if (res.data.kitsCreated > 0) onSuccess();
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
    setParseWarnings([]);
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
    onClose();
  };

  // Soma dos kits da planilha, exibida na prévia.
  const totalKits = rows.reduce((s, r) => s + r.quantity, 0);

  return (
    <Modal open={open} onClose={handleClose} title="Importar Kits via Planilha" size="lg">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Formato esperado da planilha (.xlsx ou .csv):</p>
          <p className="font-mono text-xs">GRE | MUNICÍPIO | INEP | ESCOLA | QUANTIDADE DE KIT</p>
          <p className="text-xs text-blue-600 mt-1">
            Todos os kits serão criados como <strong>Kit de Mediação Tecnológica</strong>.<br />
            Se a escola (INEP) não existir no sistema, ela será cadastrada automaticamente.<br />
            Escolas com quantidade 0 serão cadastradas mas não aparecerão no mapa.<br />
            A geolocalização é definida pelo nome do município (todas as escolas do município ficam no mesmo ponto).<br />
            Se a escola já tiver kits de Mediação Tecnológica cadastrados, eles serão <strong>substituídos</strong> pela quantidade desta planilha (não somados).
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

        {parseError && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{parseError}</p>
        )}

        {parseWarnings.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800 max-h-28 overflow-y-auto space-y-0.5">
            <p className="font-medium mb-1">{parseWarnings.length} linha(s) ignorada(s) ou mesclada(s):</p>
            {parseWarnings.map((w, i) => <p key={i}>{w}</p>)}
          </div>
        )}

        {rows.length > 0 && !result && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              {rows.length} escola(s) encontrada(s) — <span className="text-blue-700">{totalKits} kit(s) a importar</span>
            </p>
            <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 text-gray-500">INEP</th>
                    <th className="text-left px-3 py-2 text-gray-500">Escola</th>
                    <th className="text-left px-3 py-2 text-gray-500">Município</th>
                    <th className="text-left px-3 py-2 text-gray-500">GRE</th>
                    <th className="text-center px-3 py-2 text-gray-500">Kits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono text-gray-500">
                        {r.inep.startsWith('NOINEP') ? <span className="text-orange-500 font-sans text-xs">SEM INEP</span> : r.inep}
                      </td>
                      <td className="px-3 py-2 font-medium">{r.schoolName}</td>
                      <td className="px-3 py-2 text-gray-500">{r.municipio}</td>
                      <td className="px-3 py-2 text-gray-500">{r.gre}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${r.quantity === 0 ? 'bg-gray-100 text-gray-500' : 'bg-blue-100 text-blue-700'}`}>
                          {r.quantity === 0 ? 'sem kit' : r.quantity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm space-y-1">
              <p className="font-medium text-green-800">Importação concluída!</p>
              <p className="text-green-700">{result.kitsCreated} kit(s) criado(s)</p>
              {result.kitsReplaced > 0 && (
                <p className="text-orange-700">{result.kitsReplaced} kit(s) antigo(s) substituído(s) (escolas reimportadas)</p>
              )}
              {result.schoolsCreated > 0 && (
                <p className="text-blue-700">{result.schoolsCreated} escola(s) cadastrada(s) automaticamente</p>
              )}
              {result.schoolsFound > 0 && (
                <p className="text-gray-600">{result.schoolsFound} escola(s) já existia(m) no sistema</p>
              )}
            </div>
            {result.geocodingFailed?.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-xs text-orange-800 max-h-40 overflow-y-auto">
                <p className="font-medium mb-2">{result.geocodingFailed.length} município(s) sem geolocalização — escolas posicionadas no centro do Piauí:</p>
                <table className="w-full">
                  <thead>
                    <tr className="text-orange-600">
                      <th className="text-left pb-1">Município</th>
                      <th className="text-center pb-1">Escolas</th>
                      <th className="text-center pb-1">Kits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-orange-100">
                    {result.geocodingFailed.map((m, i) => (
                      <tr key={i}>
                        <td className="py-0.5">{m.municipio}</td>
                        <td className="text-center py-0.5">{m.schoolCount}</td>
                        <td className="text-center py-0.5">{m.kitCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {result.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 space-y-1 max-h-32 overflow-y-auto">
                {result.errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {rows.length > 0 && !result && (
            <Button onClick={handleImport} loading={loading}>
              Importar {rows.length} escola(s) — {totalKits} kit(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
