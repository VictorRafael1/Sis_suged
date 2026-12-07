// FORMULÁRIO DE PROCESSO DE SUPRIMENTO (criar/editar/visualizar): trimestre, polo, GRE, território,
// coordenador, nº e link do processo no SEI, datas, valores de consumo e serviço (o total é calculado)
// e documentos anexos (só na edição).
// Regra: o MASTER digita polos/territórios livremente; os demais só escolhem os que já existem.
//
import { useRef, useState } from 'react';
import { UabProcesso } from '../types';
import { createProcesso, updateProcesso, uploadDocumento, deleteDocumento } from '../api/processos';
import { formatMoney } from '../utils';
import SearchSelect from '@/core/components/ui/SearchSelect';
import Input from '@/core/components/ui/Input';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

// Dados de um polo já cadastrado (usados para preencher o formulário automaticamente).
export interface PoloInfo {
  polo: string;
  gre: number | null;
  territorio: string | null;
  coordenador: string | null;
}

interface ProcessoFormProps {
  processo?: UabProcesso;
  defaultRepasse: number;
  polos: PoloInfo[];
  territorios: string[];
  readOnly?: boolean;
  // Master pode cadastrar polos/territórios novos; os demais só escolhem os existentes
  isMaster?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

const str = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));
const apiError = (err: unknown, fallback: string) => {
  const msg = (err as { response?: { data?: { error?: unknown } } }).response?.data?.error;
  return typeof msg === 'string' ? msg : fallback;
};

export default function ProcessoForm({ processo, defaultRepasse, polos, territorios, readOnly, isMaster, onSuccess, onCancel }: ProcessoFormProps) {
  // Valores dos campos | documentos = anexos do processo.
  const [v, setV] = useState({
    repasse: str(processo?.repasse ?? defaultRepasse),
    polo: str(processo?.polo),
    gre: str(processo?.gre),
    territorio: str(processo?.territorio),
    coordenador: str(processo?.coordenador),
    processo: str(processo?.processo),
    linkSei: str(processo?.linkSei),
    dataAbertura: str(processo?.dataAbertura).slice(0, 10),
    dataPagamento: str(processo?.dataPagamento).slice(0, 10),
    consumo: str(processo?.consumo ?? 0),
    servico: str(processo?.servico ?? 0),
    dataLimite: str(processo?.dataLimite).slice(0, 10),
    prestacaoContas: str(processo?.prestacaoContas).slice(0, 10),
    observacao: str(processo?.observacao),
  });
  const [documentos, setDocumentos] = useState(processo?.documentos ?? []);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));

  // inclui o valor atual mesmo que não esteja mais na lista (ex.: processo antigo)
  // Garante que o valor atual apareça nas opções mesmo que não exista mais na lista.
  const withCurrent = (list: string[], current: string) => (current && !list.includes(current) ? [current, ...list] : list);
  const poloOptions = withCurrent(polos.map((p) => p.polo), v.polo);
  const territorioOptions = withCurrent(territorios, v.territorio);

  // Total = consumo + serviço (calculado na hora).
  const total = (Number(v.consumo) || 0) + (Number(v.servico) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      repasse: Number(v.repasse),
      polo: v.polo.trim(),
      gre: v.gre === '' ? null : Number(v.gre),
      territorio: v.territorio.trim() || null,
      coordenador: v.coordenador.trim() || null,
      processo: v.processo.trim() || null,
      linkSei: v.linkSei.trim() || null,
      dataAbertura: v.dataAbertura || null,
      dataPagamento: v.dataPagamento || null,
      consumo: Number(v.consumo) || 0,
      servico: Number(v.servico) || 0,
      dataLimite: v.dataLimite || null,
      prestacaoContas: v.prestacaoContas || null,
      observacao: v.observacao.trim() || null,
    };
    setLoading(true);
    setError('');
    try {
      if (processo) await updateProcesso(processo.id, payload);
      else await createProcesso(payload);
      onSuccess();
    } catch (err) {
      setError(apiError(err, 'Erro ao salvar. Tente novamente.'));
    } finally {
      setLoading(false);
    }
  };

  // Envia um documento escolhido.
  const handleFile = async (file: File | undefined) => {
    if (!file || !processo) return;
    setUploading(true);
    setError('');
    try {
      const { data } = await uploadDocumento(processo.id, file);
      setDocumentos((prev) => [...prev, data]);
    } catch (err) {
      setError(apiError(err, 'Erro ao enviar arquivo.'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Remove um documento anexado.
  const handleRemove = async (docId: string) => {
    if (!processo) return;
    try {
      await deleteDocumento(processo.id, docId);
      setDocumentos((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      setError(apiError(err, 'Erro ao remover documento.'));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <Input label="Trimestre (nº)" type="number" min={1} step={1} required value={v.repasse} onChange={set('repasse')} />
        <SearchSelect
          label="Polo"
          required
          disabled={readOnly}
          allowCustom={isMaster}
          options={poloOptions}
          value={v.polo}
          onChange={(polo) => {
            const info = polos.find((p) => p.polo === polo);
            // ao escolher o polo, preenche GRE, território e coordenador do cadastro existente
            setV((prev) => ({
              ...prev,
              polo,
              gre: info?.gre != null ? String(info.gre) : prev.gre,
              territorio: info?.territorio ?? prev.territorio,
              coordenador: info?.coordenador ?? prev.coordenador,
            }));
          }}
        />
        <SearchSelect
          label="Território"
          disabled={readOnly}
          allowCustom={isMaster}
          options={territorioOptions}
          value={v.territorio}
          onChange={(territorio) => setV((prev) => ({ ...prev, territorio }))}
        />
        <Input label="GRE" type="number" min={0} step={1} value={v.gre} onChange={set('gre')} />
        <Input label="Coordenador" value={v.coordenador} onChange={set('coordenador')} />
        <Input label="Processo (SEI)" placeholder="00011.000000/2026-00" value={v.processo} onChange={set('processo')} />
        <div className="md:col-span-2">
          <Input label="Link do processo no SEI" type="url" placeholder="https://sei.pi.gov.br/..." value={v.linkSei} onChange={set('linkSei')} />
        </div>
        <Input label="Data de abertura" type="date" value={v.dataAbertura} onChange={set('dataAbertura')} />
        <Input label="Data de pagamento" type="date" value={v.dataPagamento} onChange={set('dataPagamento')} />
        <Input label="Consumo (R$)" type="number" min={0} step={0.01} value={v.consumo} onChange={set('consumo')} />
        <Input label="Serviço (R$)" type="number" min={0} step={0.01} value={v.servico} onChange={set('servico')} />
        <Input label="Data limite" type="date" value={v.dataLimite} onChange={set('dataLimite')} />
        <Input label="Prestação de contas (data)" type="date" value={v.prestacaoContas} onChange={set('prestacaoContas')} />
        <p className="md:col-span-2 text-sm text-gray-600">Total do processo: <strong className="text-gray-900">{formatMoney(total)}</strong></p>
        <div className="md:col-span-2">
          <Textarea label="Observação" rows={3} value={v.observacao} onChange={set('observacao')} />
        </div>
      </fieldset>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Documentos</p>
        {!processo ? (
          <p className="text-xs text-gray-500">Salve o processo para anexar documentos.</p>
        ) : (
          <>
            {documentos.length === 0 && <p className="text-xs text-gray-500 mb-2">Nenhum documento anexado.</p>}
            <ul className="flex flex-col gap-1.5 mb-2">
              {documentos.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 text-sm bg-gray-50 rounded-lg px-3 py-2">
                  <a href={d.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">{d.nome}</a>
                  {!readOnly && (
                    <button type="button" onClick={() => handleRemove(d.id)} className="text-gray-400 hover:text-red-500 shrink-0" title="Remover">×</button>
                  )}
                </li>
              ))}
            </ul>
            {!readOnly && (
              <label className="text-xs text-blue-600 hover:underline cursor-pointer">
                {uploading ? 'Enviando...' : '+ Anexar documento (PDF, DOC, XLS, imagem)'}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>
            )}
          </>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>Salvar</Button>}
      </div>
    </form>
  );
}
