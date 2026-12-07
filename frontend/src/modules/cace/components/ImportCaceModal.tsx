// JANELA "IMPORTAR CONSELHOS VIA PLANILHA" (só MASTER).
// Fluxo: escolhe o arquivo -> o site lê as linhas (../caceParse.ts), compara com os conselhos já cadastrados (pelo INEP)
// e mostra o que será criado, o que muda e os avisos de dado -> ao confirmar, envia ao servidor e mostra o relatório.
// Conselhos já cadastrados só são alterados se a opção "atualizar" estiver marcada.
//
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importConselhos } from '../api/conselhos';
import { parseCaceSheet, paraEnvio, CACE_AVISOS, CaceAvisoTipo, CaceLinhaPreview } from '../caceParse';
import { CaceConselho, CaceImportResult } from '../types';
import { formatIsoDate } from '../utils';

interface Props {
  open: boolean;
  conselhos: CaceConselho[];
  onClose: () => void;
  onSuccess: () => void;
}

// Campos comparados com o cadastro (e o nome mostrado no resumo das mudanças).
const CAMPOS: [keyof CaceConselho & keyof CaceLinhaPreview, string][] = [
  ['territorio', 'Território'], ['gre', 'GRE'], ['municipio', 'Município'], ['entidade', 'Entidade'], ['assinatura', 'Assinatura'],
  ['tesoureiro', 'Tesoureiro'], ['ata', 'Ata'], ['calendario', 'Calendário'], ['estudantes', 'Estudantes'], ['conselheiros', 'Conselheiros'],
  ['adequacao', 'Conselheiro/Estudante'], ['vigenciaFim', 'Vigência'], ['observacao', 'Observação'],
];
// Compara ignorando vazio x null, espaços repetidos e a hora das datas do servidor ("2027-03-26T00:00:00.000Z" = "2027-03-26").
const valor = (v: unknown) => {
  if (v === '' || v === undefined) return null;
  if (typeof v !== 'string') return v;
  return /^\d{4}-\d{2}-\d{2}T/.test(v) ? v.slice(0, 10) : v.replace(/\s+/g, ' ').trim();
};

export default function ImportCaceModal({ open, conselhos, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<CaceLinhaPreview[]>([]);
  const [atualizar, setAtualizar] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CaceImportResult | null>(null);

  const porInep = useMemo(() => new Map(conselhos.map((c) => [c.inep, c])), [conselhos]);

  // Cada linha: nova, alterada (com a lista de campos que mudam), igual ou bloqueada.
  const analise = useMemo(() => rows.map((r) => {
    if (r.bloqueada) return { r, estado: 'bloqueada' as const, mudancas: [] as string[] };
    const atual = porInep.get(r.inep);
    if (!atual) return { r, estado: 'nova' as const, mudancas: [] as string[] };
    const mudancas = CAMPOS.filter(([k]) => valor(r[k]) !== valor(atual[k])).map(([, nome]) => nome);
    return { r, estado: mudancas.length ? ('alterada' as const) : ('igual' as const), mudancas };
  }), [rows, porInep]);

  const novas = analise.filter((a) => a.estado === 'nova');
  const alteradas = analise.filter((a) => a.estado === 'alterada');
  const iguais = analise.filter((a) => a.estado === 'igual').length;
  const bloqueadas = analise.filter((a) => a.estado === 'bloqueada').length;
  const aEnviar = [...novas, ...(atualizar ? alteradas : [])];

  // Quantas linhas mudam em cada campo (resumo das mudanças).
  const porCampo = useMemo(() => {
    const m = new Map<string, number>();
    alteradas.forEach((a) => a.mudancas.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1)));
    return [...m];
  }, [alteradas]);

  // Avisos de dado agrupados por tipo.
  const avisos = useMemo(() => {
    const m = new Map<CaceAvisoTipo, { r: CaceLinhaPreview; detalhe: string }[]>();
    rows.forEach((r) => r.avisos.forEach((a) => m.set(a.tipo, [...(m.get(a.tipo) ?? []), { r, detalhe: a.detalhe }])));
    return [...m];
  }, [rows]);

  const reset = () => {
    setRows([]); setError(''); setResult(null); setAtualizar(true);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reset();
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target!.result as ArrayBuffer), { type: 'array', cellDates: true });
        setRows(parseCaceSheet(wb.Sheets[wb.SheetNames[0]]));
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
      const res = await importConselhos(aEnviar.map(({ r }) => paraEnvio(r)), atualizar);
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
  const ESTADO = { nova: ['novo', 'text-green-700'], alterada: ['muda', 'text-blue-700'], igual: ['igual', 'text-gray-500'], bloqueada: ['bloqueada', 'text-red-600'] } as const;

  return (
    <Modal open={open} onClose={handleClose} title="Importar conselhos escolares via planilha" size="xl">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Planilha Excel (.xlsx ou .xls) "BANCO DE DADOS - CONSELHOS ESCOLARES".</p>
          <p className="text-xs text-blue-600">
            Colunas reconhecidas pelo nome: INEP, Território, GRE, Município, Entidade, Assinatura, Tesoureiro, Ata, Calendário,
            Estudantes, Conselheiros, Conselheiro/Estudante, Término da vigência e Observação. Os conselhos são identificados pelo
            INEP. "Dias em atraso" é ignorado (o sistema calcula sozinho).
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

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

        {rows.length > 0 && !result && (
          <>
            <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="font-medium text-gray-800">{rows.length} conselho(s) na planilha:</p>
              <p className="text-green-700">{novas.length} novo(s) serão criados</p>
              <p className="text-blue-700">{alteradas.length} já cadastrado(s) com dados diferentes{porCampo.length > 0 && ` (${porCampo.map(([c, n]) => `${c}: ${n}`).join(', ')})`}</p>
              <p className="text-gray-600">{iguais} já cadastrado(s) sem nenhuma mudança</p>
              {bloqueadas > 0 && <p className="text-red-600">{bloqueadas} linha(s) com problema grave — não serão importadas</p>}
            </div>

            {alteradas.length > 0 && (
              <label className="flex items-start gap-2 text-sm text-gray-700 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <input type="checkbox" className="mt-0.5" checked={atualizar} onChange={(e) => setAtualizar(e.target.checked)} />
                <span>
                  Atualizar os {alteradas.length} conselho(s) já cadastrado(s) com os dados da planilha.{' '}
                  <span className="text-xs text-yellow-800">Isso sobrescreve o que foi digitado na tela para esses conselhos. Desmarcado, só os novos são criados.</span>
                </span>
              </label>
            )}

            {avisos.length > 0 && (
              <div className="border border-gray-200 rounded-lg text-xs">
                <p className="px-3 py-2 bg-gray-50 font-medium text-gray-700 border-b">Avisos sobre os dados (não impedem a importação, exceto os marcados)</p>
                {avisos.map(([tipo, lista]) => (
                  <details key={tipo} className="border-b last:border-b-0">
                    <summary className="px-3 py-2 cursor-pointer flex justify-between gap-3">
                      <span className={CACE_AVISOS[tipo].bloqueia ? 'text-red-600' : 'text-gray-700'}>{CACE_AVISOS[tipo].texto}{CACE_AVISOS[tipo].bloqueia && ' — linha não importada'}</span>
                      <span className="font-medium text-gray-900">{lista.length}</span>
                    </summary>
                    <div className="px-3 pb-2 max-h-40 overflow-y-auto text-gray-600">
                      {lista.map(({ r, detalhe }, i) => <p key={i}>Linha {r.linha} · INEP {r.inep || '—'} · {r.entidade || '—'}{detalhe && ` · ${detalhe}`}</p>)}
                    </div>
                  </details>
                ))}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>{['INEP', 'Entidade', 'GRE', 'Município', 'Vigência', 'Ata', 'Situação'].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-gray-500">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {analise.map(({ r, estado, mudancas }) => (
                    <tr key={r.linha}>
                      <td className="px-3 py-2">{r.inep}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.entidade}</td>
                      <td className="px-3 py-2">{r.gre ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.municipio ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatIsoDate(r.vigenciaFim)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.ata ?? '—'}</td>
                      <td className={`px-3 py-2 whitespace-nowrap ${ESTADO[estado][1]}`} title={mudancas.join(', ')}>
                        {ESTADO[estado][0]}{mudancas.length > 0 && `: ${mudancas.join(', ')}`}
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
              <p className="text-green-700">{result.criados} conselho(s) criado(s) · {result.atualizados} atualizado(s)</p>
              {result.ignorados > 0 && <p className="text-yellow-700">{result.ignorados} ignorado(s) — já cadastrados</p>}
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
            <Button onClick={handleImport} loading={loading} disabled={aEnviar.length === 0}>
              Importar {aEnviar.length} conselho(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
