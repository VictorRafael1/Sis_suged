// JANELA COM O HISTÓRICO DE UMA ESCOLA: todos os registros (ano, função, nome, portaria) em ordem.
// O MASTER pode pedir o CPF e a matrícula de um registro; ficam só na tela, sem guardar no navegador.
//
import { useState } from 'react';
import { useAuth } from '@/core/hooks/useAuth';
import { DadosPessoais, EscolaHistorico } from '../types';
import { getDadosPessoais } from '../api/gestao';
import Modal from '@/core/components/ui/Modal';
import Button from '@/core/components/ui/Button';

interface Props {
  escola?: EscolaHistorico;
  onClose: () => void;
}

export default function EscolaModal({ escola, onClose }: Props) {
  const { isMaster } = useAuth();
  const [pessoais, setPessoais] = useState<Record<string, DadosPessoais | 'erro'>>({});

  const mostrar = async (id: string) => {
    try {
      const dados = await getDadosPessoais(id);
      setPessoais((p) => ({ ...p, [id]: dados }));
    } catch {
      setPessoais((p) => ({ ...p, [id]: 'erro' }));
    }
  };

  return (
    <Modal open={!!escola} onClose={onClose} title={escola?.escola ?? ''} size="xl">
      {escola && (
        <div>
          <p className="text-sm text-gray-500 mb-4">INEP {escola.inep} · {escola.gre} · {escola.municipio}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Ano', 'Função', 'Nome', 'Portaria / observação'].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                  {isMaster && <th className="px-3 py-2 text-xs font-medium text-gray-500 uppercase text-left">CPF / matrícula</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {escola.registros.map((r) => {
                  const p = pessoais[r.id];
                  return (
                    <tr key={r.id}>
                      <td className="px-3 py-2 whitespace-nowrap">{r.ano}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-gray-600">{r.funcao}</td>
                      <td className="px-3 py-2 text-gray-900">{r.nome}</td>
                      <td className="px-3 py-2 text-gray-600">{[r.portaria, r.observacao].filter(Boolean).join(' · ') || '—'}</td>
                      {isMaster && (
                        <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                          {!p ? <Button variant="ghost" size="sm" onClick={() => mostrar(r.id)}>Mostrar</Button>
                            : p === 'erro' ? 'Erro ao buscar'
                            : [p.cpf && `CPF ${p.cpf}`, p.matricula && `Mat. ${p.matricula}`].filter(Boolean).join(' · ') || 'Não informado'}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
