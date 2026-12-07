// JANELA "IMPORTAR RELATÓRIO DA PLATAFORMA" (só MASTER).
// Fluxo: escolhe o arquivo -> o site lê as redações (../labParse.ts) -> SIMULA no servidor o que mudaria (sem gravar) ->
// ao confirmar, envia em lotes e mostra o relatório. A importação MESCLA: redações que já existem recebem as notas do relatório
// (corretor, município e escola ficam), as novas são criadas e nenhuma redação é apagada.
//
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importarLote } from '../api/redacoes';
import { LAB_AVISOS, LabAvisoTipo, LabLinhaPreview, lotes, paraEnvio, parseLabSheet } from '../labParse';
import { LabImportResult } from '../types';
import { formatNumber } from '../utils';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const VAZIO: LabImportResult = { criados: 0, atualizados: 0, iguais: 0, semMunicipio: 0, notaFinalCorrigida: 0, correcaoMudou: 0, erros: [] };
const somar = (a: LabImportResult, b: LabImportResult): LabImportResult => ({
  criados: a.criados + b.criados, atualizados: a.atualizados + b.atualizados, iguais: a.iguais + b.iguais, semMunicipio: a.semMunicipio + b.semMunicipio,
  notaFinalCorrigida: a.notaFinalCorrigida + b.notaFinalCorrigida, correcaoMudou: a.correcaoMudou + b.correcaoMudou, erros: [...a.erros, ...b.erros],
});

export default function ImportLabModal({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<LabLinhaPreview[]>([]);
  const [error, setError] = useState('');
  // etapa: 'simulando' (calculando o que muda) | 'pronto' (simulação feita) | 'importando' | 'concluido'
  const [etapa, setEtapa] = useState<'' | 'simulando' | 'pronto' | 'importando' | 'concluido'>('');
  const [pct, setPct] = useState(0);
  const [plano, setPlano] = useState<LabImportResult | null>(null);
  const [result, setResult] = useState<LabImportResult | null>(null);

  const validas = useMemo(() => rows.filter((r) => !r.bloqueada), [rows]);
  const bloqueadas = rows.length - validas.length;
  const resumo = useMemo(() => {
    const datas = validas.map((r) => r.envio.slice(0, 10)).sort();
    return {
      ia: validas.filter((r) => r.correcao === 'IA').length,
      professor: validas.filter((r) => r.correcao === 'PROFESSOR').length,
      temas: new Set(validas.map((r) => r.titulo)).size,
      de: datas[0], ate: datas[datas.length - 1],
    };
  }, [validas]);

  const avisos = useMemo(() => {
    const m = new Map<LabAvisoTipo, { r: LabLinhaPreview; detalhe: string }[]>();
    rows.forEach((r) => r.avisos.forEach((a) => m.set(a.tipo, [...(m.get(a.tipo) ?? []), { r, detalhe: a.detalhe }])));
    return [...m];
  }, [rows]);

  const reset = () => {
    setRows([]); setError(''); setEtapa(''); setPct(0); setPlano(null); setResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  // Envia todos os lotes (simular ou gravar) e soma os resultados.
  const processar = async (lista: LabLinhaPreview[], simular: boolean) => {
    const partes = lotes(lista.filter((r) => !r.bloqueada).map(paraEnvio));
    let total = VAZIO;
    for (let i = 0; i < partes.length; i++) {
      total = somar(total, await importarLote(partes[i], simular));
      setPct(Math.round(((i + 1) / partes.length) * 100));
    }
    return total;
  };

  const erroDe = (err: unknown) => {
    const e = err as { response?: { data?: { error?: string } } };
    return typeof e.response?.data?.error === 'string' ? e.response.data.error : 'Erro ao conectar com o servidor. Tente novamente.';
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reset();
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target!.result as ArrayBuffer), { type: 'array', cellDates: true });
        const lidas = parseLabSheet(wb.Sheets[wb.SheetNames[0]]);
        setRows(lidas);
        setEtapa('simulando');
        setPlano(await processar(lidas, true));
        setEtapa('pronto');
      } catch (err: unknown) {
        setEtapa('');
        setError(err instanceof Error && !(err as { response?: unknown }).response ? err.message : erroDe(err));
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    setError('');
    setEtapa('importando');
    setPct(0);
    try {
      setResult(await processar(rows, false));
      setEtapa('concluido');
      onSuccess();
    } catch (err: unknown) {
      setEtapa('pronto');
      setError(`${erroDe(err)} Se algum lote já foi gravado, é seguro tentar de novo: nada é duplicado.`);
    }
  };

  const handleClose = () => { reset(); onClose(); };
  const ocupado = etapa === 'simulando' || etapa === 'importando';

  return (
    <Modal open={open} onClose={ocupado ? () => undefined : handleClose} title="Importar relatório da plataforma" size="xl">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Relatório Excel (.xlsx) exportado da plataforma do Laboratório de Redação.</p>
          <p className="text-xs text-blue-600">
            A importação <strong>mescla</strong>: a redação que já existe (mesmo aluno e dia) recebe as notas e textos do relatório e mantém corretor,
            município e escola; a que não existe é criada; nenhuma redação é apagada. Redação corrigida só pela IA fica com a nota final = nota da IA ÷ 2 (o professor não corrigiu, então conta zero na média). O e-mail do aluno não é enviado. O município das novas é
            deduzido pelo nome da escola. Antes de gravar, o sistema mostra o que vai mudar.
          </p>
        </div>

        {etapa !== 'concluido' && (
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            disabled={ocupado}
            onChange={handleFile}
            className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
          />
        )}

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

        {ocupado && (
          <div>
            <p className="text-sm text-gray-700 mb-1">{etapa === 'simulando' ? 'Conferindo o que vai mudar (nada é gravado)…' : 'Gravando as redações…'} {pct}%</p>
            <div className="h-2 bg-gray-100 rounded overflow-hidden"><div className="h-full bg-blue-500 transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
        )}

        {rows.length > 0 && etapa !== 'concluido' && (
          <>
            <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="font-medium text-gray-800">{formatNumber(rows.length)} redação(ões) no relatório
                {resumo.de && ` · de ${resumo.de.split('-').reverse().join('/')} a ${resumo.ate.split('-').reverse().join('/')}`}:</p>
              <p className="text-gray-700">{formatNumber(resumo.ia)} corrigidas por IA · {formatNumber(resumo.professor)} por professor · {resumo.temas} tema(s)</p>
              {bloqueadas > 0 && <p className="text-red-600">{formatNumber(bloqueadas)} linha(s) com problema grave — não serão importadas</p>}
            </div>

            {plano && (
              <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="font-medium text-gray-800">O que vai acontecer ao importar:</p>
                <p className="text-green-700">{formatNumber(plano.criados)} redação(ões) nova(s) serão criadas{plano.criados > 0 && ` (${formatNumber(plano.semMunicipio)} sem município identificado)`}</p>
                <p className="text-blue-700">{formatNumber(plano.atualizados)} já cadastrada(s) serão atualizadas
                  {plano.atualizados > 0 && ` (${formatNumber(plano.notaFinalCorrigida)} com a nota final diferente${plano.correcaoMudou ? `, ${formatNumber(plano.correcaoMudou)} com o tipo de correção diferente` : ''})`}</p>
                <p className="text-gray-600">{formatNumber(plano.iguais)} já cadastrada(s) sem nenhuma mudança</p>
              </div>
            )}

            {avisos.length > 0 && (
              <div className="border border-gray-200 rounded-lg text-xs">
                <p className="px-3 py-2 bg-gray-50 font-medium text-gray-700 border-b">Avisos sobre os dados (não impedem a importação, exceto os marcados)</p>
                {avisos.map(([tipo, lista]) => (
                  <details key={tipo} className="border-b last:border-b-0">
                    <summary className="px-3 py-2 cursor-pointer flex justify-between gap-3">
                      <span className={LAB_AVISOS[tipo].bloqueia ? 'text-red-600' : 'text-gray-700'}>{LAB_AVISOS[tipo].texto}{LAB_AVISOS[tipo].bloqueia && ' — linha não importada'}</span>
                      <span className="font-medium text-gray-900">{formatNumber(lista.length)}</span>
                    </summary>
                    <div className="px-3 pb-2 max-h-40 overflow-y-auto text-gray-600">
                      {lista.slice(0, 200).map(({ r, detalhe }, i) => <p key={i}>Linha {r.linha} · {r.aluno || '—'}{detalhe && ` · ${detalhe}`}</p>)}
                      {lista.length > 200 && <p className="text-gray-400">… e mais {formatNumber(lista.length - 200)}.</p>}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </>
        )}

        {result && (
          <div className="space-y-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
              <p className="font-medium text-green-800">Importação concluída!</p>
              <p className="text-green-700">{formatNumber(result.criados)} criada(s) · {formatNumber(result.atualizados)} atualizada(s) · {formatNumber(result.iguais)} sem mudança</p>
            </div>
            {result.erros.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 max-h-32 overflow-y-auto">
                {result.erros.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={ocupado}>Fechar</Button>
          {etapa === 'pronto' && plano && (
            <Button onClick={handleImport} disabled={plano.criados + plano.atualizados === 0}>
              Importar ({formatNumber(plano.criados)} novas + {formatNumber(plano.atualizados)} atualizadas)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
