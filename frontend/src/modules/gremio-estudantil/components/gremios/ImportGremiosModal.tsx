// JANELA "IMPORTAR GRÊMIOS VIA PLANILHA" (só MASTER).
// Fluxo: escolhe o arquivo -> o site lê as linhas (../../gremioParse.ts) e mostra a prévia com avisos ->
// ao confirmar, envia ao servidor, que cria escolas/grêmios novos e devolve o relatório.
// Só cria: grêmios que já existem não são alterados (só recebem o técnico, se estiver em branco).
// As abas dos técnicos (EDNA, JÚLIO...) indicam o técnico responsável de cada escola.
//
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importGremios } from '../../api/gremios';
import { parseGremioSheet, lerTecnicos, GremioLinhaPreview } from '../../gremioParse';
import { Gremio, GremioImportResult } from '../../types';

interface Props {
  open: boolean;
  gremios: Gremio[];
  onClose: () => void;
  onSuccess: () => void;
}

const STATUS_TEXTO = { ATIVO: 'Ativo', EM_ATUALIZACAO: 'Em atualização', INATIVO: 'Inativo' };

export default function ImportGremiosModal({ open, gremios, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null);
  const [aba, setAba] = useState('');
  const [rows, setRows] = useState<GremioLinhaPreview[]>([]);
  const [usarTecnicos, setUsarTecnicos] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GremioImportResult | null>(null);

  // Escolas (por INEP) que já têm grêmio: serão ignoradas (menos o técnico, se faltar).
  const existentes = useMemo(() => new Map(gremios.map((g) => [g.school.inep, g])), [gremios]);
  const comGremio = useMemo(() => new Set(existentes.keys()), [existentes]);
  // Técnico de cada escola, vindo das abas dos técnicos (todas as abas, menos a escolhida).
  const tecnicos = useMemo(() => (wb && aba ? lerTecnicos(wb, aba) : null), [wb, aba]);
  const tecnicoDe = (inep: string) => (usarTecnicos ? tecnicos?.porInep.get(inep) ?? null : null);
  const invalida = (r: GremioLinhaPreview) => r.inep === '00000000';
  const validas = rows.filter((r) => !invalida(r));
  const novas = validas.filter((r) => !comGremio.has(r.inep));
  const completar = validas.filter((r) => comGremio.has(r.inep) && tecnicoDe(r.inep) && !existentes.get(r.inep)?.tecnico);
  const comAviso = rows.filter((r) => r.avisos.length > 0);

  const reset = () => {
    setWb(null); setAba(''); setRows([]); setError(''); setResult(null);
    setUsarTecnicos(true);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reset();
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const book = XLSX.read(new Uint8Array(ev.target!.result as ArrayBuffer), { type: 'array', cellDates: true });
        setWb(book);
        // Planilhas com várias abas: sugere a de "ensino médio" (ou a primeira).
        const sugerida = book.SheetNames.find((n) => /ensino\s*m[eé]dio/i.test(n)) ?? book.SheetNames[0];
        escolherAba(book, sugerida);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Lê a aba escolhida; se ela não tem o formato esperado, mostra o motivo.
  const escolherAba = (book: XLSX.WorkBook, nome: string) => {
    setAba(nome);
    setError('');
    try {
      setRows(parseGremioSheet(book.Sheets[nome]));
    } catch (err: unknown) {
      setRows([]);
      setError(err instanceof Error ? err.message : 'Erro ao ler a aba');
    }
  };

  const handleImport = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await importGremios(validas.map(({ linha: _l, avisos: _a, ...row }) => ({ ...row, tecnico: tecnicoDe(row.inep) })));
      setResult(res.data);
      onSuccess();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { error?: string } } };
      setError(typeof e2.response?.data?.error === 'string' ? e2.response.data.error : 'Erro ao conectar com o servidor. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <Modal open={open} onClose={handleClose} title="Importar grêmios via planilha" size="xl">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Planilha Excel (.xlsx ou .xls) com uma linha por grêmio.</p>
          <p className="text-xs text-blue-600">
            Colunas reconhecidas pelo nome: INEP, Escola, GRE, Município, Localização, Oferta, Estatuto, Ata, Data da posse,
            Vigência, Presidente, Contato, Situação e Observação. A importação <strong>só cria</strong>: escolas ainda não
            cadastradas são criadas (com localização a preencher) e escolas que já têm grêmio são ignoradas (só recebem o técnico, se estiver em branco).
          </p>
        </div>

        {!result && (
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFile}
            className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
          />
        )}

        {wb && wb.SheetNames.length > 1 && !result && (
          <label className="block text-sm text-gray-700">
            Aba da planilha
            <select
              className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={aba}
              onChange={(e) => escolherAba(wb, e.target.value)}
            >
              {wb.SheetNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}

        {tecnicos && tecnicos.abas.length > 0 && !result && rows.length > 0 && (
          <label className="flex items-start gap-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <input type="checkbox" className="mt-0.5" checked={usarTecnicos} onChange={(e) => setUsarTecnicos(e.target.checked)} />
            <span>
              Atribuir o técnico responsável pelas abas dos técnicos:{' '}
              <span className="font-medium">{tecnicos.abas.map((a) => `${a.nome} (${a.total})`).join(', ')}</span>
            </span>
          </label>
        )}

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

        {rows.length > 0 && !result && (
          <>
            <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="font-medium text-gray-800">{rows.length} linha(s) na planilha:</p>
              <p className="text-green-700">{novas.length} grêmio(s) novo(s) serão criados</p>
              {completar.length > 0 && <p className="text-blue-700">{completar.length} grêmio(s) já existentes receberão o técnico responsável</p>}
              {validas.length - novas.length - completar.length > 0 && <p className="text-gray-600">{validas.length - novas.length - completar.length} escola(s) já têm grêmio — serão ignoradas</p>}
              {rows.length - validas.length > 0 && <p className="text-yellow-700">{rows.length - validas.length} linha(s) sem INEP válido — serão ignoradas</p>}
            </div>

            {comAviso.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800 max-h-32 overflow-y-auto">
                <p className="font-medium mb-1">{comAviso.length} linha(s) com observações:</p>
                {comAviso.map((r) => <p key={r.linha}>Linha {r.linha} — {r.escola}: {r.avisos.join('; ')}</p>)}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>{['INEP', 'Escola', 'GRE', 'Município', 'Presidente', 'Vigência', 'Situação', 'Técnico', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-gray-500">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((r) => (
                    <tr key={r.linha}>
                      <td className="px-3 py-2">{r.inep}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.escola}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.gre || '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.municipio || '—'}</td>
                      <td className="px-3 py-2">{r.presidente ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {r.dataVigencia ? r.dataVigencia.split('-').reverse().join('/') : r.vigenciaTexto ?? '—'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{STATUS_TEXTO[r.status]}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{tecnicoDe(r.inep) ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-[11px]">
                        {invalida(r) ? <span className="text-yellow-700">sem INEP</span>
                          : comGremio.has(r.inep) ? <span className="text-gray-500">já tem grêmio</span>
                          : <span className="text-green-700">novo</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {result && (
          <div className="space-y-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
              <p className="font-medium text-green-800">Importação concluída!</p>
              <p className="text-green-700">{result.gremiosCriados} grêmio(s) criado(s) · {result.escolasCriadas} escola(s) nova(s)</p>
              {result.tecnicosCompletados > 0 && <p className="text-blue-700">{result.tecnicosCompletados} grêmio(s) existente(s) receberam o técnico responsável</p>}
              {result.ignorados.length > 0 && <p className="text-yellow-700">{result.ignorados.length} ignorado(s) — já tinham grêmio</p>}
            </div>
            {result.erros.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 max-h-32 overflow-y-auto">
                {result.erros.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {rows.length > 0 && !result && (
            <Button onClick={handleImport} loading={loading} disabled={novas.length === 0 && completar.length === 0}>
              {novas.length > 0 ? `Importar ${novas.length} grêmio(s)` : `Atribuir técnico a ${completar.length} grêmio(s)`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
