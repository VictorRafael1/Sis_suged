// DETALHE DE UMA GRE (dentro de uma janela): resumo e lista de professores que corrigiram redações dela.
// Clicar em um professor abre os dados dele (CorretorDetail).
//
import { useEffect, useState } from 'react';
import { GreCorretores } from '../types';
import { getGreCorretores } from '../api/redacoes';
import { formatMedia, formatNumber } from '../utils';
import Button from '@/core/components/ui/Button';
import CorretorDetail from './CorretorDetail';

// Lista os professores que corrigiram redações da GRE; ao clicar em um, mostra os dados dele.
export default function GreDetail({ gre }: { gre: number }) {
  const [dados, setDados] = useState<GreCorretores | null>(null);
  // Professor aberto no momento (ou nenhum).
  const [professor, setProfessor] = useState<string | undefined>();

  useEffect(() => {
    setDados(null);
    setProfessor(undefined);
    getGreCorretores(gre).then(setDados);
  }, [gre]);

  if (professor) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => setProfessor(undefined)}>← Voltar para a {gre}ª GRE</Button>
        </div>
        <CorretorDetail nome={professor} />
      </div>
    );
  }

  if (!dados) return <p className="text-center text-gray-400 py-8 text-sm">Carregando...</p>;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{dados.gre}ª GRE</h3>
        <p className="text-sm text-gray-500 mt-1">
          {formatNumber(dados.total)} redações, todas corrigidas por IA · {formatNumber(dados.professor)} também corrigidas por professores
        </p>
      </div>

      {dados.corretores.length === 0 ? (
        <p className="text-center text-gray-400 py-6 text-sm">Nenhum professor corrigiu redações desta GRE</p>
      ) : (
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">Professores ({dados.corretores.length}) — clique para ver os detalhes</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 uppercase">
                <th className="pb-2 font-medium">Professor</th>
                <th className="pb-2 font-medium text-right">Redações</th>
                <th className="pb-2 font-medium text-right">Nota média</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dados.corretores.map((c) => (
                <tr key={c.corretor}>
                  <td className="py-2">
                    <button type="button" className="text-blue-600 hover:underline text-left" onClick={() => setProfessor(c.corretor)}>
                      {c.corretor}
                    </button>
                  </td>
                  <td className="py-2 text-right text-gray-700">{formatNumber(c.total)}</td>
                  <td className="py-2 text-right text-gray-700">{formatMedia(c.media)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
