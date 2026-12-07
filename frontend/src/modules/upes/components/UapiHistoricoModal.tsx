// JANELA "HISTÓRICO DE IMPORTAÇÕES" da UAPI: lista as importações feitas e (só MASTER) permite desfazer uma.
// Desfazer apaga as ofertas e os locais que aquela importação criou.
//
import { useEffect, useState } from 'react';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import { getImportacoes, undoImportacao } from '../api/uapi';
import { UapiImportacao } from '../types';

interface Props {
  open: boolean;
  canManage: boolean;
  onClose: () => void;
  onChanged: () => void;
}

export default function UapiHistoricoModal({ open, canManage, onClose, onChanged }: Props) {
  const [items, setItems] = useState<UapiImportacao[] | null>(null);
  const [undoing, setUndoing] = useState<UapiImportacao | undefined>();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => getImportacoes().then(setItems);
  // Ao abrir a janela, carrega o histórico.
  useEffect(() => { if (open) { setMsg(''); load(); } }, [open]);

  const handleUndo = async () => {
    if (!undoing) return;
    setLoading(true);
    try {
      const res = await undoImportacao(undoing.id);
      setMsg(`Importação desfeita: ${res.data.ofertasRemovidas} oferta(s) e ${res.data.locaisRemovidos} local(is) removido(s).`);
      setUndoing(undefined);
      load();
      onChanged();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Histórico de importações" size="lg">
      <div className="space-y-3">
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{msg}</p>}
        {!items ? (
          <p className="text-sm text-gray-400">Carregando...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">Nenhuma importação registrada.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500 uppercase">
              <tr>{['Data', 'Arquivo', 'Curso / etapa', 'Criou', ''].map((h) => <th key={h} className="text-left py-2 pr-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="py-2 pr-3 whitespace-nowrap">{new Date(i.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td className="py-2 pr-3 max-w-[14rem] truncate" title={i.arquivo}>{i.arquivo}</td>
                  <td className="py-2 pr-3">{i.curso} · {i.etapa}</td>
                  <td className="py-2 pr-3 whitespace-nowrap text-gray-600">{i.locaisCriados} local(is), {i.ofertasCriadas} oferta(s)</td>
                  <td className="py-2 text-right">
                    {canManage && <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setUndoing(i)}>Desfazer</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {/* Confirmação de "desfazer importação" */}
      <ConfirmDialog
        open={!!undoing}
        onClose={() => setUndoing(undefined)}
        onConfirm={handleUndo}
        title="Desfazer importação"
        message={`Remover as ${undoing?.ofertasCriadas ?? 0} oferta(s) e os locais criados por "${undoing?.arquivo}"? Locais que já existiam antes, ou que ganharam escola vinculada, são mantidos.`}
        confirmLabel="Desfazer"
        loading={loading}
      />
    </Modal>
  );
}
