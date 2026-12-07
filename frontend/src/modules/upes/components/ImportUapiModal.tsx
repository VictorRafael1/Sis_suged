// JANELA "IMPORTAR NOVAS OFERTAS UAPI": lê uma planilha (município, território, GRE, endereço, kits...),
// sugere curso/grau/etapa a partir do título e do nome do arquivo, mostra prévia com avisos e envia.
// Só o MASTER usa. A leitura da planilha está em ../uapiParse.ts.
//
import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import { importUapi } from '../api/uapi';
import { parseUapiSheet, paraEnvio, UapiPlanilha } from '../uapiParse';
import { UapiImportResult, UapiLocal } from '../types';
import { GRAUS, formatNumber } from '../utils';

interface Props {
  open: boolean;
  locais: UapiLocal[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportUapiModal({ open, locais, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // arquivo = nome do arquivo | planilha = dados lidos | curso/grau/etapa = a oferta que a planilha representa
  const [arquivo, setArquivo] = useState('');
  const [planilha, setPlanilha] = useState<UapiPlanilha | null>(null);
  const [curso, setCurso] = useState('');
  const [grau, setGrau] = useState('');
  const [etapa, setEtapa] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UapiImportResult | null>(null);

  // Locais que já existem (para dizer quantos são novos).
  const existentes = useMemo(() => new Set(locais.map((l) => l.nome)), [locais]);
  // Locais que já têm este curso (serão ignorados).
  const jaTemCurso = useMemo(
    () => new Set(locais.filter((l) => l.ofertas.some((o) => o.curso === curso.trim().toUpperCase())).map((l) => l.nome)),
    [locais, curso]
  );

  const reset = () => {
    setArquivo(''); setPlanilha(null); setCurso(''); setGrau(''); setEtapa('');
    setError(''); setResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  // Lê e interpreta a planilha escolhida.
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reset();
    setArquivo(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target!.result as ArrayBuffer), { type: 'array' });
        const parsed = parseUapiSheet(wb.Sheets[wb.SheetNames[0]], file.name);
        setPlanilha(parsed);
        setCurso(parsed.cursoSugerido);
        setGrau(parsed.grauSugerido);
        setEtapa(parsed.etapaSugerida);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao ler o arquivo');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Totais da prévia: novos, já existentes e repetidos.
  const resumo = useMemo(() => {
    if (!planilha) return null;
    const novos = planilha.rows.filter((r) => !existentes.has(r.nome)).length;
    const repetidas = planilha.rows.filter((r) => jaTemCurso.has(r.nome)).length;
    return { total: planilha.rows.length, novos, existentes: planilha.rows.length - novos, repetidas };
  }, [planilha, existentes, jaTemCurso]);

  // Só libera o botão Importar com curso, grau e etapa preenchidos.
  const pronto = !!planilha && curso.trim() !== '' && grau !== '' && etapa.trim() !== '';

  const handleImport = async () => {
    if (!planilha || !pronto) return;
    setLoading(true);
    setError('');
    try {
      const res = await importUapi({
        arquivo,
        curso: curso.trim().toUpperCase(),
        grau,
        etapa: etapa.trim(),
        rows: planilha.rows.map(paraEnvio),
      });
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
  const comAviso = planilha?.rows.filter((r) => r.avisos.length > 0) ?? [];

  return (
    <Modal open={open} onClose={handleClose} title="Importar novas ofertas UAPI" size="xl">
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          <p className="font-medium mb-1">Cada planilha é de um curso (.xlsx ou .xls).</p>
          <p className="text-xs text-blue-600">
            Colunas reconhecidas pelo nome: Território, Município, GRE, Endereço e, se houver, Total Kits e Observação.
            A importação <strong>só cria</strong>: locais e ofertas já cadastrados não são alterados (apenas campos em branco são completados),
            e tudo fica registrado no histórico, de onde a importação inteira pode ser desfeita.
          </p>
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

        {planilha && resumo && !result && (
          <>
            <p className="text-xs text-gray-500">Título encontrado na planilha: <span className="font-medium">{planilha.titulo || '—'}</span></p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Curso" required value={curso} onChange={(e) => setCurso(e.target.value)} />
              <Select
                label="Grau acadêmico" required placeholder="Selecione..." value={grau} onChange={(e) => setGrau(e.target.value)}
                options={GRAUS.map((g) => ({ value: g, label: g }))}
              />
              <Input label="Etapa / lote" required value={etapa} onChange={(e) => setEtapa(e.target.value)} placeholder="Etapa 3" />
            </div>

            <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="font-medium text-gray-800">{formatNumber(resumo.total)} município(s) na planilha:</p>
              <p className="text-green-700">{resumo.novos} local(is) novo(s) serão criados</p>
              {resumo.existentes > 0 && <p className="text-gray-600">{resumo.existentes} já existem e serão mantidos como estão (só recebem a oferta deste curso)</p>}
              {resumo.repetidas > 0 && <p className="text-yellow-700">{resumo.repetidas} já têm este curso cadastrado — serão ignorados</p>}
            </div>

            {comAviso.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800 max-h-32 overflow-y-auto">
                <p className="font-medium mb-1">{comAviso.length} linha(s) com observações (serão importadas mesmo assim):</p>
                {comAviso.map((r) => <p key={r.linha}>Linha {r.linha} — {r.nome}: {r.avisos.join('; ')}</p>)}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>{['Local', 'Município', 'Território', 'GRE', 'Endereço', 'Kits', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-gray-500">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {planilha.rows.map((r) => (
                    <tr key={r.linha}>
                      <td className="px-3 py-2 whitespace-nowrap">{r.nome}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.municipio}</td>
                      <td className="px-3 py-2">{r.territorio}</td>
                      <td className="px-3 py-2">{r.gre || '—'}</td>
                      <td className="px-3 py-2 max-w-xs truncate" title={r.endereco}>{r.endereco}</td>
                      <td className="px-3 py-2">{r.kitsInformados ?? '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-[11px]">
                        {existentes.has(r.nome) ? <span className="text-gray-500">já existe</span> : <span className="text-green-700">novo</span>}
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
              <p className="text-green-700">{result.locaisCriados} local(is) novo(s) · {result.ofertasCriadas} oferta(s) criada(s)</p>
              {result.ofertasIgnoradas > 0 && <p className="text-yellow-700">{result.ofertasIgnoradas} oferta(s) ignorada(s) — já cadastradas</p>}
              {result.locaisCompletados.length > 0 && <p className="text-gray-600">Campos em branco completados em: {result.locaisCompletados.join(', ')}</p>}
              <p className="text-xs text-gray-500 mt-1">Se algo saiu errado, desfaça esta importação em "Histórico".</p>
            </div>
            {result.divergencias.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                {result.divergencias.map((d, i) => <p key={i}>{d}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose}>Fechar</Button>
          {planilha && !result && (
            <Button onClick={handleImport} loading={loading} disabled={!pronto}>
              Importar {resumo ? formatNumber(resumo.total) : ''} município(s)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
