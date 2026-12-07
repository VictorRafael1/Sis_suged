// CURSOS OFERTADOS (/upes/ofertas): tabela das ofertas de curso nos polos UAB, com busca e filtros
// (IES, grau, programa), cadastro/edição/exclusão e importação de planilha (quem tem "canManageUpes").
//
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/hooks/useAuth';
import { UpesOferta, UpesPolo } from '../types';
import { getOfertas, getPolos, deleteOferta } from '../api/upes';
import { GRAUS, compareSemesters, formatNumber } from '../utils';
import Button from '@/core/components/ui/Button';
import Modal from '@/core/components/ui/Modal';
import ConfirmDialog from '@/core/components/ui/ConfirmDialog';
import EmptyState from '@/core/components/ui/EmptyState';
import { SkeletonRow } from '@/core/components/ui/Skeleton';
import OfertaForm from '../components/OfertaForm';
import ImportUpesModal from '../components/ImportUpesModal';

const selectClass = 'border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function OfertasPage() {
  const { can, isMaster } = useAuth();
  const canManage = can('canManageUpes');

  const [ofertas, setOfertas] = useState<UpesOferta[] | null>(null);
  const [polos, setPolos] = useState<UpesPolo[]>([]);
  const [search, setSearch] = useState('');
  const [ies, setIes] = useState('');
  const [grau, setGrau] = useState('');
  const [programa, setPrograma] = useState('');
  const [editing, setEditing] = useState<UpesOferta | 'new' | undefined>();
  const [deleting, setDeleting] = useState<UpesOferta | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  const load = () => Promise.all([getOfertas(), getPolos()]).then(([o, p]) => { setOfertas(o); setPolos(p); });
  useEffect(() => { load(); }, []);

  const options = useMemo(() => ({
    ies: [...new Set(ofertas?.map((o) => o.ies))].sort(),
    programas: [...new Set(ofertas?.map((o) => o.programa))].sort(),
  }), [ofertas]);

  // Ofertas que passam pelos filtros.
  const rows = useMemo(() => {
    if (!ofertas) return [];
    const term = search.toLowerCase();
    return ofertas
      .filter((o) => !ies || o.ies === ies)
      .filter((o) => !grau || o.grau === grau)
      .filter((o) => !programa || o.programa === programa)
      .filter((o) => !term || `${o.polo.nome} ${o.curso}`.toLowerCase().includes(term))
      .sort((a, b) => a.polo.nome.localeCompare(b.polo.nome) || compareSemesters(a.previsaoSaida, b.previsaoSaida));
  }, [ofertas, search, ies, grau, programa]);

  const totalAlunos = rows.reduce((s, o) => s + o.alunos, 0);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await deleteOferta(deleting.id);
      setDeleting(undefined);
      load();
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cursos ofertados</h1>
          <p className="text-gray-500 text-sm mt-1">
            {rows.length} oferta(s){ofertas && rows.length !== ofertas.length ? ` de ${ofertas.length}` : ''} · {formatNumber(totalAlunos)} alunos
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            {isMaster && <Button variant="secondary" onClick={() => setImporting(true)}>Importar planilha</Button>}
            <Button onClick={() => setEditing('new')} disabled={polos.length === 0} title={polos.length === 0 ? 'Cadastre ou importe polos primeiro' : undefined}>
              + Nova Oferta
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Buscar polo ou curso..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className={selectClass} value={ies} onChange={(e) => setIes(e.target.value)}>
          <option value="">Todas as IES</option>
          {options.ies.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={selectClass} value={grau} onChange={(e) => setGrau(e.target.value)}>
          <option value="">Todos os graus</option>
          {GRAUS.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className={selectClass} value={programa} onChange={(e) => setPrograma(e.target.value)}>
          <option value="">Todos os programas</option>
          {options.programas.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      {!ofertas ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={8} />)}
            </tbody>
          </table>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          message="Nenhuma oferta encontrada"
          description={ofertas.length === 0 ? 'Importe a planilha para começar' : 'Ajuste os filtros da busca'}
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Polo', 'Curso', 'Grau', 'IES', 'Programa', 'Alunos', 'Entrada', 'Saída', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900 whitespace-nowrap">{o.polo.nome}</td>
                  <td className="px-4 py-3 text-gray-700 max-w-xs truncate" title={o.curso}>{o.curso}</td>
                  <td className="px-4 py-3 text-gray-700">{o.grau}</td>
                  <td className="px-4 py-3 text-gray-700">{o.ies}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{o.programa}</td>
                  <td className="px-4 py-3 text-gray-700">{o.alunos}</td>
                  <td className="px-4 py-3 text-gray-700">{o.anoEntrada}</td>
                  <td className="px-4 py-3 text-gray-700">{o.previsaoSaida}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(o)}>{canManage ? 'Editar' : 'Ver'}</Button>
                      {canManage && (
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(o)}>Excluir</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de cadastro/edição */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing === 'new' ? 'Nova oferta' : canManage ? 'Editar oferta' : 'Oferta'}
        size="lg"
      >
        {editing && (
          <OfertaForm
            oferta={editing === 'new' ? undefined : editing}
            polos={polos}
            ieses={options.ies}
            programas={options.programas}
            readOnly={!canManage}
            onSuccess={() => { setEditing(undefined); load(); }}
            onCancel={() => setEditing(undefined)}
          />
        )}
      </Modal>

      {/* Janela de importação de planilha */}
      <ImportUpesModal open={importing} onClose={() => setImporting(false)} onSuccess={load} />

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        onConfirm={handleDelete}
        title="Excluir oferta"
        message={`Excluir "${deleting?.curso}" do polo ${deleting?.polo.nome}? Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleteLoading}
      />
    </div>
  );
}
