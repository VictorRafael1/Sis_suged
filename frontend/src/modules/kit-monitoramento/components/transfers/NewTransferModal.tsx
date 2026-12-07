// JANELA "NOVA TRANSFERÊNCIA" em 3 passos: 1) escolher a escola de origem; 2) escolher o kit dela;
// 3) escolher a escola de destino, a data e uma observação.
//
import { useState, useEffect } from 'react';
import { Kit } from '../../types';
import { School } from '@/core/types';
import { getSchools } from '@/core/api/schools';
import { getKits, transferKit } from '../../api/kits';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import Select from '@/core/components/ui/Select';
import Input from '@/core/components/ui/Input';
import Textarea from '@/core/components/ui/Textarea';

interface NewTransferModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewTransferModal({ open, onClose, onSuccess }: NewTransferModalProps) {
  // Passo atual (1, 2 ou 3) e valores escolhidos em cada passo.
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [schools, setSchools] = useState<School[]>([]);
  const [fromSchoolId, setFromSchoolId] = useState('');
  const [kits, setKits] = useState<Kit[]>([]);
  const [kitId, setKitId] = useState('');
  const [toSchoolId, setToSchoolId] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingKits, setLoadingKits] = useState(false);
  const [error, setError] = useState('');

  // Ao abrir a janela: reinicia os passos e carrega as escolas.
  useEffect(() => {
    if (open) {
      getSchools().then((r) => setSchools(r.data));
      setStep(1);
      setFromSchoolId('');
      setKits([]);
      setKitId('');
      setToSchoolId('');
      setTransferDate(new Date().toISOString().slice(0, 10));
      setNotes('');
      setError('');
    }
  }, [open]);

  // Fim do passo 1: busca os kits da escola de origem.
  const handleSelectOrigin = async () => {
    if (!fromSchoolId) { setError('Selecione a escola de origem'); return; }
    setError('');
    setLoadingKits(true);
    try {
      const r = await getKits({ schoolId: fromSchoolId });
      const schoolKits = r.data;
      if (schoolKits.length === 0) { setError('Esta escola não possui kits cadastrados'); return; }
      setKits(schoolKits);
      if (schoolKits.length === 1) setKitId(schoolKits[0].id);
      setStep(2);
    } finally {
      setLoadingKits(false);
    }
  };

  // Fim do passo 2: confirma que um kit foi escolhido.
  const handleSelectKit = () => {
    if (!kitId) { setError('Selecione um kit'); return; }
    setError('');
    setStep(3);
  };

  // Passo 3: grava a transferência no servidor.
  const handleTransfer = async () => {
    if (!toSchoolId) { setError('Selecione a escola de destino'); return; }
    setLoading(true);
    setError('');
    try {
      await transferKit(kitId, {
        toSchoolId,
        transferDate: new Date(transferDate).toISOString(),
        notes: notes || undefined,
      });
      onSuccess();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e.response?.data?.error ?? 'Erro ao realizar transferência');
    } finally {
      setLoading(false);
    }
  };

  const fromSchool = schools.find((s) => s.id === fromSchoolId);
  const selectedKit = kits.find((k) => k.id === kitId);
  // O destino não pode ser a própria escola de origem.
  const destinationOptions = schools.filter((s) => s.id !== fromSchoolId);

  const stepLabels = ['Origem', 'Kit', 'Destino'];

  return (
    <Modal open={open} onClose={onClose} title="Nova Transferência" size="md">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6">
        {stepLabels.map((label, i) => {
          const num = i + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div key={label} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold
                ${done ? 'bg-green-500 text-white' : active ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                {done ? '✓' : num}
              </div>
              <span className={`text-sm ${active ? 'font-medium text-gray-900' : 'text-gray-400'}`}>{label}</span>
              {i < 2 && <div className="flex-1 h-px bg-gray-200 min-w-[20px]" />}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
      )}

      {/* Step 1 — Origem */}
      {step === 1 && (
        <div className="space-y-4">
          <Select
            label="Escola de Origem"
            required
            value={fromSchoolId}
            onChange={(e) => { setFromSchoolId(e.target.value); setError(''); }}
            options={schools.filter((s) => (s._count?.kits ?? 0) > 0).map((s) => ({
              value: s.id,
              label: `${s.name} (${s._count?.kits ?? 0} kit${(s._count?.kits ?? 0) !== 1 ? 's' : ''})`,
            }))}
            placeholder="Selecione a escola..."
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSelectOrigin} loading={loadingKits}>Próximo</Button>
          </div>
        </div>
      )}

      {/* Step 2 — Kit */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm">
            <span className="text-gray-500">Origem: </span>
            <span className="font-medium">{fromSchool?.name}</span>
          </div>
          {kits.length === 1 ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm">
              <p className="text-blue-700 font-medium">Kit selecionado automaticamente:</p>
              <p className="text-blue-900 font-mono font-bold mt-1">
                {kits[0].code ?? kits[0].id.slice(0, 8)} — {kits[0].kitModel.name}
              </p>
            </div>
          ) : (
            <Select
              label="Kit a Transferir"
              required
              value={kitId}
              onChange={(e) => { setKitId(e.target.value); setError(''); }}
              options={kits.map((k) => ({
                value: k.id,
                label: `${k.code ?? k.id.slice(0, 8)} — ${k.kitModel.name}`,
              }))}
              placeholder="Selecione o kit..."
            />
          )}
          <div className="flex justify-between gap-3 pt-2">
            <Button variant="secondary" onClick={() => { setStep(1); setError(''); }}>Voltar</Button>
            <Button onClick={handleSelectKit}>Próximo</Button>
          </div>
        </div>
      )}

      {/* Step 3 — Destino */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm space-y-1">
            <div><span className="text-gray-500">Origem: </span><span className="font-medium">{fromSchool?.name}</span></div>
            <div>
              <span className="text-gray-500">Kit: </span>
              <span className="font-mono font-bold">{selectedKit?.code ?? selectedKit?.id.slice(0, 8)}</span>
              <span className="text-gray-500 ml-1">— {selectedKit?.kitModel.name}</span>
            </div>
          </div>
          <Select
            label="Escola de Destino"
            required
            value={toSchoolId}
            onChange={(e) => { setToSchoolId(e.target.value); setError(''); }}
            options={destinationOptions.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Selecione a escola de destino..."
          />
          <Input
            label="Data da Transferência"
            required
            type="date"
            value={transferDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setTransferDate(e.target.value)}
          />
          <Textarea
            label="Observações"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Motivo da transferência, etc. (opcional)"
          />
          <div className="flex justify-between gap-3 pt-2">
            <Button variant="secondary" onClick={() => { setStep(2); setError(''); }}>Voltar</Button>
            <Button onClick={handleTransfer} loading={loading}>Confirmar Transferência</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
