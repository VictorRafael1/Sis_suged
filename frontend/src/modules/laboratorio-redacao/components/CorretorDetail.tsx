// DETALHE DE UM PROFESSOR CORRETOR (dentro de uma janela): total de redações, médias dadas pelo professor
// e pela IA, diferença entre elas, maior/menor nota, distribuição por faixa de nota, GREs e escolas atendidas.
//
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CorretorDetalhe } from '../types';
import { getCorretor } from '../api/redacoes';
import { formatIsoDate, formatMedia, formatNumber } from '../utils';
import Button from '@/core/components/ui/Button';

export default function CorretorDetail({ nome }: { nome: string }) {
  const [dados, setDados] = useState<CorretorDetalhe | null>(null);
  // Busca os dados do professor ao abrir.
  useEffect(() => {
    setDados(null);
    getCorretor(nome).then(setDados);
  }, [nome]);

  if (!dados) return <p className="text-center text-gray-400 py-8 text-sm">Carregando...</p>;

  // Maior valor das faixas (serve para calcular o comprimento das barras).
  const maxFaixa = Math.max(...dados.faixas.map((f) => f.total), 1);
  const dif = dados.diferencaMedia;
  // Indicadores exibidos no topo.
  const kpis: [string, string][] = [
    ['Redações corrigidas', formatNumber(dados.total)],
    ['Alunos', formatNumber(dados.alunos)],
    ['Escolas', formatNumber(dados.escolas)],
    ['Nota média do professor', formatMedia(dados.mediaProfessor)],
    ['Nota média da IA (mesmas redações)', formatMedia(dados.mediaIa)],
    ['Diferença média (professor − IA)', `${dif > 0 ? '+' : ''}${formatMedia(dif)}`],
    ['Maior nota dada', formatNumber(dados.maior)],
    ['Menor nota dada', formatNumber(dados.menor)],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{dados.corretor}</h3>
        <p className="text-sm text-gray-500 mt-1">
          Redações enviadas entre {formatIsoDate(dados.primeiro)} e {formatIsoDate(dados.ultimo)}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
        {kpis.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-gray-200 p-3 min-w-0">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-lg font-bold text-gray-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div>
        <h4 className="font-semibold text-gray-900 mb-2">Notas dadas pelo professor</h4>
        <div className="flex flex-col gap-2">
          {dados.faixas.map((f) => (
            <div key={f.faixa} className="flex items-center gap-3 text-sm">
              <span className="w-16 text-gray-600 shrink-0">{f.faixa}</span>
              <div className="flex-1 bg-gray-100 rounded h-2.5">
                <div className="bg-blue-500 h-2.5 rounded" style={{ width: `${(f.total / maxFaixa) * 100}%` }} />
              </div>
              <span className="w-12 text-right text-gray-700 shrink-0">{formatNumber(f.total)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">GREs atendidas</h4>
          <ul className="text-sm divide-y divide-gray-100">
            {dados.porGre.map((g) => (
              <li key={g.gre} className="flex justify-between py-1.5">
                <span className="text-gray-700">{g.gre}ª GRE</span>
                <span className="text-gray-500">{formatNumber(g.total)} redações</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">Escolas com mais redações</h4>
          <ul className="text-sm divide-y divide-gray-100">
            {dados.escolasTop.map((e) => (
              <li key={e.escola} className="flex justify-between gap-3 py-1.5">
                <span className="text-gray-700">{e.escola}</span>
                <span className="text-gray-500 shrink-0">{formatNumber(e.total)} · média {formatMedia(e.media)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex justify-end">
        <Link to={`/laboratorio-redacao/redacoes?corretor=${encodeURIComponent(dados.corretor)}`}>
          <Button>Ver as redações deste professor</Button>
        </Link>
      </div>
    </div>
  );
}
