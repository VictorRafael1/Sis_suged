// FORMULÁRIO DE NOVO MANDATO: datas de posse e de fim da vigência, ata (link ou arquivo)
// e a lista de membros da diretoria (cada um com nome, cargo e contato).
//
import { useState } from 'react';
import { CargoDiretoria, CARGO_OPTIONS } from '../../types';
import { createMandato, uploadAta } from '../../api/gremios';
import Input from '@/core/components/ui/Input';
import Button from '@/core/components/ui/Button';
import DocumentField from './DocumentField';

interface MandatoFormProps {
  gremioId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

// Textos exibidos para cada cargo.
const CARGO_LABELS: Record<CargoDiretoria, string> = {
  PRESIDENTE: 'Presidente',
  VICE_PRESIDENTE: 'Vice-presidente',
  SECRETARIO: 'Secretário(a)',
  TESOUREIRO: 'Tesoureiro(a)',
  OUTRO: 'Outro',
};

const CARGO_SELECT_OPTIONS = CARGO_OPTIONS.map((c) => ({ value: c, label: CARGO_LABELS[c] }));

interface MembroRow {
  nome: string;
  cargo: CargoDiretoria;
  contato: string;
}

export default function MandatoForm({ gremioId, onSuccess, onCancel }: MandatoFormProps) {
  const [dataPosse, setDataPosse] = useState('');
  const [dataVigencia, setDataVigencia] = useState('');
  const [ataPosseUrl, setAtaPosseUrl] = useState('');
  const [ataFile, setAtaFile] = useState<File | null>(null);
  // Lista de membros digitados (começa com uma linha de Presidente).
  const [membros, setMembros] = useState<MembroRow[]>([{ nome: '', cargo: 'PRESIDENTE', contato: '' }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const updateMembroRow = (i: number, field: keyof MembroRow, value: string) => {
    setMembros((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  };

  // A vigência não pode terminar antes da posse.
  const validate = () => {
    const e: Record<string, string> = {};
    if (!dataPosse) e.dataPosse = 'Informe a data de posse';
    if (!dataVigencia) e.dataVigencia = 'Informe a data de vigência';
    if (dataPosse && dataVigencia && dataVigencia < dataPosse) e.dataVigencia = 'Vigência não pode ser antes da posse';
    return e;
  };

  // Cria o mandato com os membros e, se houver arquivo de ata, envia-o depois.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      const membrosValidos = membros.filter((m) => m.nome.trim());
      const r = await createMandato(gremioId, {
        dataPosse: new Date(dataPosse).toISOString(),
        dataVigencia: new Date(dataVigencia).toISOString(),
        ataPosseUrl: ataFile ? undefined : (ataPosseUrl || undefined),
        membros: membrosValidos.length > 0
          ? membrosValidos.map((m) => ({ nome: m.nome, cargo: m.cargo, contato: m.contato || undefined }))
          : undefined,
      });
      if (ataFile) await uploadAta(r.data.id, ataFile);
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao salvar mandato');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {serverError}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Data de Posse"
          type="date"
          required
          value={dataPosse}
          onChange={(e) => { setDataPosse(e.target.value); setErrors((er) => ({ ...er, dataPosse: '' })); }}
          error={errors.dataPosse}
        />
        <Input
          label="Vigência até"
          type="date"
          required
          value={dataVigencia}
          onChange={(e) => { setDataVigencia(e.target.value); setErrors((er) => ({ ...er, dataVigencia: '' })); }}
          error={errors.dataVigencia}
        />
      </div>
      <DocumentField
        label="Ata de Posse"
        url={ataPosseUrl}
        onUrlChange={setAtaPosseUrl}
        file={ataFile}
        onFileChange={setAtaFile}
      />

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-700">Diretoria</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMembros((rows) => [...rows, { nome: '', cargo: 'OUTRO', contato: '' }])}
          >
            + Membro
          </Button>
        </div>
        <div className="space-y-2">
          {membros.map((m, i) => (
            <div key={i} className="flex gap-2 items-start">
              <input
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Nome"
                value={m.nome}
                onChange={(e) => updateMembroRow(i, 'nome', e.target.value)}
              />
              <select
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={m.cargo}
                onChange={(e) => updateMembroRow(i, 'cargo', e.target.value)}
              >
                {CARGO_SELECT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <input
                className="w-36 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contato"
                value={m.contato}
                onChange={(e) => updateMembroRow(i, 'contato', e.target.value)}
              />
              {membros.length > 1 && (
                <button
                  type="button"
                  onClick={() => setMembros((rows) => rows.filter((_, idx) => idx !== i))}
                  className="text-gray-300 hover:text-red-500 p-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={loading}>
          Registrar Mandato
        </Button>
      </div>
    </form>
  );
}
