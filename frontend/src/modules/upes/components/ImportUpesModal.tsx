// JANELA "IMPORTAR PLANILHA DO UPES": lê a planilha de polos UAB e cursos ofertados, mostra prévia e
// envia ao servidor. Linhas com problema são ignoradas e listadas (a importação não é interrompida).
//
import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importUpes } from '../api/upes';
import { UpesImportResult, UpesImportRow } from '../types';
import { formatNumber } from '../utils';
import { parseUpesSheet } from '../upesParse';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportUpesModal({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // rows = ofertas lidas | skipped = linhas ignoradas | result = relatório do servidor
  const [rows, setRows] = useState<UpesImportRow[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [ajustadas, setAjustadas] = useState<string[]>([]);
  // Alunos que ficam de fora (linhas ignoradas) e o TOTAL escrito na planilha, para conferir com a soma importada.
  const [skippedAlunos, setSkippedAlunos] = useState(0);
  const [totalPlanilha, setTotalPlanilha] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UpesImportResult | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setRows([]);
    setSkipped([]);
    setAjustadas([]);
    setSkippedAlunos(0);
    setTotalPlanilha(null);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target!.result as ArrayBuffer), { type: 'array' });
        const parsed = parseUpesSheet(wb.Sheets[wb.SheetNames[0]]);
        setRows(parsed.rows);
        setSkipped(parsed.skipped);
        setAjustadas(parsed.ajustadas);
        setSkippedAlunos(parsed.skippedAlunos);
        setTotalPlanilha(parsed.totalPlanilha);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await importUpes(rows);
      setResult(res.data);
      onSuccess();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(typeof e.response?.data?.error === 'string' ? e.response.data.error : 'Erro ao conectar com o servidor. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRows([]);
    setSkipped([]);
    setAjustadas([]);
    setSkippedAlunos(0);
    setTotalPlanilha(null);
    setError('');
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
    onClose();
  };

  const polos = new Set(rows.map((r) => r.polo)).size;
  const alunos = rows.reduce((s, r) => s + r.alunos, 0);

  return (
    <Modal open={open} onClose={handleClose} title="Importar planilha do UPES" size="lg">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Formato esperado (.xlsx ou .csv):</p>
          <p className="font-mono text-xs">ORDEM | POLO (CIDADE) / MANTENEDOR | CURSOS | GRAU ACADÊMICO | IES OFERTANTE | PROGRAMA | QUANTITATIVO ALUNOS CURSANTES | ANO DE ENTRADA | PREVISÃO DE SAÍDA</p>
          <p className="text-xs mt-1 text-blue-600">O polo pode aparecer só na primeira linha de cada grupo. Ofertas já cadastradas (mesmo polo, curso, IES, programa e ano de entrada) são ignoradas, então reimportar a planilha não duplica nada.</p>
        </div>

        {!result && (
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFile}
            className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
          />
        )}

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

        {rows.length > 0 && !result && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              {formatNumber(rows.length)} oferta(s) em {polos} polo(s) · {formatNumber(alunos)} alunos:
            </p>
            <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    {['Polo', 'Curso', 'IES', 'Programa', 'Alunos'].map((h) => (
                      <th key={h} className="text-left px-3 py-2 text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.slice(0, 100).map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2">{r.polo}</td>
                      <td className="px-3 py-2">{r.curso}</td>
                      <td className="px-3 py-2">{r.ies}</td>
                      <td className="px-3 py-2">{r.programa}</td>
                      <td className="px-3 py-2">{r.alunos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPlanilha !== null && (
              alunos === totalPlanilha ? (
                <p className="mt-3 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">Conferido: a soma dos alunos importados ({formatNumber(alunos)}) bate com o TOTAL da planilha.</p>
              ) : (
                <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  Atenção: a soma dos alunos importados ({formatNumber(alunos)}) é diferente do TOTAL da planilha ({formatNumber(totalPlanilha)}) — diferença de {formatNumber(Math.abs(totalPlanilha - alunos))}.
                  {skippedAlunos > 0 && ` As linhas ignoradas abaixo somam ${formatNumber(skippedAlunos)} aluno(s)${alunos + skippedAlunos === totalPlanilha ? ', que explicam a diferença' : ''}.`}
                </p>
              )
            )}
            {ajustadas.length > 0 && (
              <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
                <p className="font-medium mb-1">{ajustadas.length} linha(s) serão importadas com um valor assumido — confira e corrija depois no sistema:</p>
                {ajustadas.map((m, i) => <p key={i}>{m}</p>)}
              </div>
            )}
            {skipped.length > 0 && (
              <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                <p className="font-medium mb-1">{skipped.length} linha(s) serão ignoradas — corrija na planilha ou cadastre depois manualmente:</p>
                {skipped.map((m, i) => <p key={i}>{m}</p>)}
              </div>
            )}
            {rows.length > 100 && <p className="text-xs text-gray-400 mt-1">Mostrando as 100 primeiras linhas.</p>}
          </div>
        )}

        {result && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
            <p className="font-medium text-green-800">Importação concluída!</p>
            <p className="text-green-700">{result.polosCreated} polo(s) novo(s) · {result.ofertasCreated} oferta(s) importada(s)</p>
            {result.ofertasSkipped > 0 && (
              <p className="text-yellow-700">{result.ofertasSkipped} oferta(s) ignorada(s) — já cadastradas</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {rows.length > 0 && !result && (
            <Button onClick={handleImport} loading={loading}>Importar {formatNumber(rows.length)} oferta(s)</Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
