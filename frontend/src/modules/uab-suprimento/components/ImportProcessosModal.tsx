// JANELA "IMPORTAR PROCESSOS VIA PLANILHA" (só MASTER).
// Fluxo: escolhe o arquivo -> o site lê as abas (../uabParse.ts), compara com os processos já cadastrados (trimestre + polo)
// e mostra o que será criado, o que muda e os avisos de dado -> ao confirmar, envia ao servidor e mostra o relatório.
// Processos já cadastrados só são alterados se "atualizar" estiver marcado, e célula em branco na planilha não apaga dado do site.
//
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import { importProcessos } from '../api/processos';
import { parseUabWorkbook, paraEnvio, UAB_AVISOS, UabAvisoTipo, UabLinhaPreview } from '../uabParse';
import { UabImportResult, UabProcesso } from '../types';
import { formatIsoDate, formatMoney, repasseLabel } from '../utils';

interface Props {
  open: boolean;
  processos: UabProcesso[];
  onClose: () => void;
  onSuccess: () => void;
}

// Campos comparados com o cadastro (e o nome mostrado no resumo das mudanças).
type Campo = keyof UabLinhaPreview & keyof UabProcesso;
const CAMPOS: [Campo, string][] = [
  ['gre', 'GRE'], ['territorio', 'Território'], ['coordenador', 'Coordenador'], ['processo', 'Processo'], ['dataAbertura', 'Abertura'],
  ['dataPagamento', 'Pagamento'], ['consumo', 'Consumo'], ['servico', 'Serviço'], ['dataLimite', 'Data limite'], ['prestacaoContas', 'Prestação'],
];
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const chave = (repasse: number, polo: string) => `${repasse}|${norm(polo)}`;
// Valor para comparar: ignora a hora das datas do servidor, espaços repetidos e maiúsculas/acentos dos textos.
const valor = (v: unknown) => (typeof v === 'string' ? (/^\d{4}-\d{2}-\d{2}T/.test(v) ? v.slice(0, 10) : norm(v)) : v) ?? null;
// Célula em branco na planilha não conta como mudança (o servidor também não a grava). Consumo e serviço são sempre comparados.
const mudou = (campo: Campo, nova: UabLinhaPreview, atual: UabProcesso) =>
  (nova[campo] === null || nova[campo] === '' ? campo === 'consumo' || campo === 'servico' : true) && valor(nova[campo]) !== valor(atual[campo]);

export default function ImportProcessosModal({ open, processos, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<UabLinhaPreview[]>([]);
  const [atualizar, setAtualizar] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UabImportResult | null>(null);

  const porChave = useMemo(() => new Map(processos.map((p) => [chave(p.repasse, p.polo), p])), [processos]);

  // Cada linha: nova, alterada (com a lista de campos que mudam), igual ou bloqueada.
  const analise = useMemo(() => rows.map((r) => {
    if (r.bloqueada) return { r, estado: 'bloqueada' as const, mudancas: [] as string[] };
    const atual = porChave.get(chave(r.repasse, r.polo));
    if (!atual) return { r, estado: 'nova' as const, mudancas: [] as string[] };
    const mudancas = CAMPOS.filter(([k]) => mudou(k, r, atual)).map(([, nome]) => nome);
    return { r, estado: mudancas.length ? ('alterada' as const) : ('igual' as const), mudancas };
  }), [rows, porChave]);

  const novas = analise.filter((a) => a.estado === 'nova');
  const alteradas = analise.filter((a) => a.estado === 'alterada');
  const iguais = analise.filter((a) => a.estado === 'igual').length;
  const bloqueadas = analise.filter((a) => a.estado === 'bloqueada').length;
  const aEnviar = [...novas, ...(atualizar ? alteradas : [])];
  const valorNovos = novas.reduce((s, a) => s + a.r.consumo + a.r.servico, 0);

  // Quantas linhas mudam em cada campo (resumo das mudanças).
  const porCampo = useMemo(() => {
    const m = new Map<string, number>();
    alteradas.forEach((a) => a.mudancas.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1)));
    return [...m];
  }, [alteradas]);

  // Avisos de dado agrupados por tipo.
  const avisos = useMemo(() => {
    const m = new Map<UabAvisoTipo, { r: UabLinhaPreview; detalhe: string }[]>();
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
        setRows(parseUabWorkbook(wb));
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
      const res = await importProcessos(aEnviar.map(({ r }) => paraEnvio(r)), atualizar);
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
    <Modal open={open} onClose={handleClose} title="Importar processos via planilha" size="xl">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Planilha Excel (.xlsx ou .xls) "Processo UAB 2026", com uma aba por trimestre.</p>
          <p className="text-xs text-blue-600">
            Colunas reconhecidas pelo nome: REP Nº, GRE, Polo, Territórios, Coordenador, Processo, Data abertura, Data pagamento,
            Consumo, Serviço, Total, Data limite e Prestação de contas. Os processos são identificados pelo trimestre + polo.
            O total é recalculado (consumo + serviço). Link do SEI, observação e documentos não são alterados.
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
              <p className="font-medium text-gray-800">{rows.length} processo(s) na planilha:</p>
              <p className="text-green-700">{novas.length} novo(s) serão criados{novas.length > 0 && ` (${formatMoney(valorNovos)})`}</p>
              <p className="text-blue-700">{alteradas.length} já cadastrado(s) com dados diferentes{porCampo.length > 0 && ` (${porCampo.map(([c, n]) => `${c}: ${n}`).join(', ')})`}</p>
              <p className="text-gray-600">{iguais} já cadastrado(s) sem nenhuma mudança</p>
              {bloqueadas > 0 && <p className="text-red-600">{bloqueadas} linha(s) com problema grave — não serão importadas</p>}
            </div>

            {alteradas.length > 0 && (
              <label className="flex items-start gap-2 text-sm text-gray-700 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <input type="checkbox" className="mt-0.5" checked={atualizar} onChange={(e) => setAtualizar(e.target.checked)} />
                <span>
                  Atualizar os {alteradas.length} processo(s) já cadastrado(s) com os dados da planilha.{' '}
                  <span className="text-xs text-yellow-800">Isso sobrescreve o que foi digitado na tela nos campos preenchidos na planilha. Desmarcado, só os novos são criados.</span>
                </span>
              </label>
            )}

            {avisos.length > 0 && (
              <div className="border border-gray-200 rounded-lg text-xs">
                <p className="px-3 py-2 bg-gray-50 font-medium text-gray-700 border-b">Avisos sobre os dados (não impedem a importação, exceto os marcados)</p>
                {avisos.map(([tipo, lista]) => (
                  <details key={tipo} className="border-b last:border-b-0">
                    <summary className="px-3 py-2 cursor-pointer flex justify-between gap-3">
                      <span className={UAB_AVISOS[tipo].bloqueia ? 'text-red-600' : 'text-gray-700'}>{UAB_AVISOS[tipo].texto}{UAB_AVISOS[tipo].bloqueia && ' — linha não importada'}</span>
                      <span className="font-medium text-gray-900">{lista.length}</span>
                    </summary>
                    <div className="px-3 pb-2 max-h-40 overflow-y-auto text-gray-600">
                      {lista.map(({ r, detalhe }, i) => <p key={i}>Aba "{r.aba}" · linha {r.linha} · {r.polo || '—'}{detalhe && ` · ${detalhe}`}</p>)}
                    </div>
                  </details>
                ))}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>{['Trimestre', 'Polo', 'Processo', 'Total', 'Data limite', 'Prestação', 'Situação'].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-gray-500">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {analise.map(({ r, estado, mudancas }) => (
                    <tr key={`${r.aba}-${r.linha}`}>
                      <td className="px-3 py-2 whitespace-nowrap">{r.repasse ? repasseLabel(r.repasse) : '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.polo}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.processo ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatMoney(r.consumo + r.servico)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatIsoDate(r.dataLimite)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatIsoDate(r.prestacaoContas)}</td>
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
              <p className="text-green-700">{result.criados} processo(s) criado(s) · {result.atualizados} atualizado(s)</p>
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
              Importar {aEnviar.length} processo(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
