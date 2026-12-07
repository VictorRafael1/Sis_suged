// FORMULÁRIO DE CONSELHO ESCOLAR (criar/editar/visualizar): INEP, entidade, território, GRE, município,
// situação da assinatura, tesoureiro, ata, calendário, nº de estudantes e conselheiros, vigência e observação.
// As opções das caixas de seleção ficam em utils.ts (OPCOES). Com "readOnly" só exibe os dados.
//
import { useState } from 'react';
import { CaceConselho } from '../types';
import { createConselho, updateConselho } from '../api/conselhos';
import { OPCOES } from '../utils';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface ConselhoFormProps {
  conselho?: CaceConselho;
  territorios: string[];
  readOnly?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

// Converte vazio/nulo em texto vazio (campos de formulário trabalham com texto).
const str = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));
// Converte uma lista de textos em opções de caixa de seleção.
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export default function ConselhoForm({ conselho, territorios, readOnly, onSuccess, onCancel }: ConselhoFormProps) {
  // Valores de todos os campos do formulário.
  const [v, setV] = useState({
    inep: str(conselho?.inep),
    entidade: str(conselho?.entidade),
    territorio: str(conselho?.territorio),
    gre: str(conselho?.gre),
    municipio: str(conselho?.municipio),
    assinatura: str(conselho?.assinatura),
    tesoureiro: str(conselho?.tesoureiro),
    ata: str(conselho?.ata),
    calendario: str(conselho?.calendario),
    estudantes: str(conselho?.estudantes),
    conselheiros: str(conselho?.conselheiros),
    adequacao: str(conselho?.adequacao),
    vigenciaFim: str(conselho?.vigenciaFim).slice(0, 10),
    observacao: str(conselho?.observacao),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cria o "onChange" de um campo.
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));

  // Salva: monta o pacote de dados (número vira número, vazio vira "nada") e cria ou edita.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      inep: v.inep.trim(),
      entidade: v.entidade.trim(),
      territorio: v.territorio.trim() || null,
      gre: v.gre.trim() || null,
      municipio: v.municipio.trim() || null,
      assinatura: v.assinatura || null,
      tesoureiro: v.tesoureiro || null,
      ata: v.ata || null,
      calendario: v.calendario || null,
      estudantes: v.estudantes === '' ? null : Number(v.estudantes),
      conselheiros: v.conselheiros === '' ? null : Number(v.conselheiros),
      adequacao: v.adequacao || null,
      vigenciaFim: v.vigenciaFim || null,
      observacao: v.observacao.trim() || null,
    };
    setLoading(true);
    setError('');
    try {
      if (conselho) await updateConselho(conselho.id, payload);
      else await createConselho(payload);
      onSuccess();
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: unknown } } }).response?.data?.error;
      setError(typeof msg === 'string' ? msg : 'Erro ao salvar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <Input label="INEP" required value={v.inep} onChange={set('inep')} />
        <Input label="Entidade" required value={v.entidade} onChange={set('entidade')} />
        <div>
          <Input label="Território" list="cace-territorios" value={v.territorio} onChange={set('territorio')} />
          <datalist id="cace-territorios">{territorios.map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        <Input label="GRE" placeholder="Ex.: 4ª" value={v.gre} onChange={set('gre')} />
        <Input label="Município" value={v.municipio} onChange={set('municipio')} />
        <Input label="Término da vigência" type="date" value={v.vigenciaFim} onChange={set('vigenciaFim')} />
        <Select label="Assinatura" placeholder="—" options={opts(OPCOES.assinatura)} value={v.assinatura} onChange={set('assinatura')} />
        <Select label="Tesoureiro" placeholder="—" options={opts(OPCOES.tesoureiro)} value={v.tesoureiro} onChange={set('tesoureiro')} />
        <Select label="Ata" placeholder="—" options={opts(OPCOES.ata)} value={v.ata} onChange={set('ata')} />
        <Select label="Calendário" placeholder="—" options={opts(OPCOES.calendario)} value={v.calendario} onChange={set('calendario')} />
        <Input label="Estudantes" type="number" min={0} step={1} value={v.estudantes} onChange={set('estudantes')} />
        <Input label="Conselheiros" type="number" min={0} step={1} value={v.conselheiros} onChange={set('conselheiros')} />
        <Select label="Conselheiro/estudante" placeholder="—" options={opts(OPCOES.adequacao)} value={v.adequacao} onChange={set('adequacao')} />
        <div className="md:col-span-2">
          <Textarea label="Observação" rows={3} value={v.observacao} onChange={set('observacao')} />
        </div>
      </fieldset>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>{readOnly ? 'Fechar' : 'Cancelar'}</Button>
        {!readOnly && <Button type="submit" loading={loading}>Salvar</Button>}
      </div>
    </form>
  );
}
