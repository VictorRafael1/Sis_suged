// FORMULÁRIO DE GESTOR (criar/editar/visualizar): escola, gestor, contatos e situação.
// Com "readOnly" só exibe os dados. O CPF não existe neste módulo.
//
import { useState } from 'react';
import { GRE_OPTIONS } from '@/core/types';
import { Gestor } from '../types';
import { createGestor, updateGestor } from '../api/gestores';
import { SITUACOES } from '../utils';
import Input from '@/core/components/ui/Input';
import Select from '@/core/components/ui/Select';
import Textarea from '@/core/components/ui/Textarea';
import Button from '@/core/components/ui/Button';

interface GestorFormProps {
  gestor?: Gestor;
  readOnly?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

// Converte vazio/nulo em texto vazio (campos de formulário trabalham com texto).
const str = (v: string | null | undefined) => v ?? '';
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export default function GestorForm({ gestor, readOnly, onSuccess, onCancel }: GestorFormProps) {
  const [v, setV] = useState({
    inep: str(gestor?.inep),
    entidade: str(gestor?.entidade),
    gre: str(gestor?.gre),
    municipio: str(gestor?.municipio),
    gestor: str(gestor?.gestor),
    contato: str(gestor?.contato),
    email: str(gestor?.email),
    endereco: str(gestor?.endereco),
    segundoContato: str(gestor?.segundoContato),
    segundoContatoTelefone: str(gestor?.segundoContatoTelefone),
    tempoGestao: str(gestor?.tempoGestao),
    situacao: str(gestor?.situacao),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));

  // Salva: texto vazio vira "nada" nos campos opcionais; cria ou edita.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const opc = (s: string) => s.trim() || null;
    const payload = {
      inep: v.inep.trim(), entidade: v.entidade.trim(), gre: v.gre, municipio: v.municipio.trim(), gestor: v.gestor.trim(),
      contato: opc(v.contato), email: opc(v.email), endereco: opc(v.endereco), segundoContato: opc(v.segundoContato),
      segundoContatoTelefone: opc(v.segundoContatoTelefone), tempoGestao: opc(v.tempoGestao), situacao: v.situacao,
    };
    setLoading(true);
    setError('');
    try {
      if (gestor) await updateGestor(gestor.id, payload);
      else await createGestor(payload);
      onSuccess();
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: unknown } } }).response?.data?.error;
      setError(typeof msg === 'string' ? msg : 'Erro ao salvar. Confira os campos obrigatórios e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <Input label="INEP" required value={v.inep} onChange={set('inep')} />
        <Input label="Escola / unidade" required value={v.entidade} onChange={set('entidade')} />
        <Select label="GRE" required placeholder="Selecione..." options={opts(GRE_OPTIONS)} value={v.gre} onChange={set('gre')} />
        <Input label="Município" required value={v.municipio} onChange={set('municipio')} />
        <Input label="Gestor" required value={v.gestor} onChange={set('gestor')} />
        <Select label="Situação educacional" required placeholder="Selecione..." options={opts(SITUACOES)} value={v.situacao} onChange={set('situacao')} />
        <Input label="Telefone de contato" value={v.contato} onChange={set('contato')} />
        <Input label="E-mail" value={v.email} onChange={set('email')} />
        <Input label="Tempo na gestão" placeholder="Ex.: Desde 07/2023 - 6 meses" value={v.tempoGestao} onChange={set('tempoGestao')} />
        <Input label="Segundo contato (nome/função)" value={v.segundoContato} onChange={set('segundoContato')} />
        <Input label="Telefone do segundo contato" value={v.segundoContatoTelefone} onChange={set('segundoContatoTelefone')} />
        <div className="md:col-span-2">
          <Textarea label="Endereço" rows={2} value={v.endereco} onChange={set('endereco')} />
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
