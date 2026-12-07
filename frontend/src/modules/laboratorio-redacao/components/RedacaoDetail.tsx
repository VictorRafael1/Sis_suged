// DETALHE DE UMA REDAÇÃO (dentro de uma janela): dados do aluno, notas (professor, IA e final)
// e a nota e explicação de cada uma das 5 competências do ENEM.
//
import { useEffect, useState } from 'react';
import { Redacao, COMPETENCIAS } from '../types';
import { getRedacao } from '../api/redacoes';
import { formatIsoDate, notaClasses } from '../utils';
import Badge from '@/core/components/ui/Badge';

export default function RedacaoDetail({ id }: { id: string }) {
  const [redacao, setRedacao] = useState<Redacao | null>(null);
  // Busca a redação ao abrir.
  useEffect(() => { getRedacao(id).then(setRedacao); }, [id]);

  if (!redacao) return <p className="text-center text-gray-400 py-8 text-sm">Carregando...</p>;

  // Pares "rótulo / valor" exibidos no topo.
  const info: [string, string][] = [
    ['Envio', formatIsoDate(redacao.envio)],
    ['Escola de matrícula', redacao.escolaMatricula ?? '—'],
    ['Escola sede', redacao.escolaSede ?? '—'],
    ['GRE', redacao.gre ? `${redacao.gre}ª GRE` : '—'],
    ['Município', redacao.municipio ?? '—'],
    ...(redacao.turma ? [['Turma', redacao.turma] as [string, string]] : []),
    ...(redacao.titulo ? [['Tema', redacao.titulo] as [string, string]] : []),
    ['Corrigida por', redacao.correcao === 'IA' ? 'IA' : `IA e ${redacao.corretor ?? 'professor'}`],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{redacao.aluno}</h3>
        <div className="mt-2">
          <Badge label={redacao.correcao === 'IA' ? 'Corrigida só por IA' : 'Corrigida por IA e professor'} variant={redacao.correcao === 'IA' ? 'gray' : 'green'} size="sm" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          ['Nota professor', redacao.notaProfessor],
          ['Nota IA', redacao.notaIa],
          ['Nota final (média)', redacao.notaFinal],
        ].map(([label, nota]) => (
          <div key={label} className="rounded-lg border border-gray-200 p-3">
            <p className="text-xs text-gray-500">{label}</p>
            {redacao.correcao === 'IA' && label === 'Nota professor' ? (
              <p className="text-sm font-semibold mt-2 text-gray-500">Não corrigiu</p>
            ) : (
              <p className={`text-xl font-bold mt-1 inline-block px-2 rounded ${notaClasses(nota as number)}`}>{nota}</p>
            )}
          </div>
        ))}
      </div>
      {redacao.correcao === 'IA' && (
        <p className="text-xs text-gray-500 -mt-3">
          Somente a IA corrigiu esta redação. O professor não corrigiu, então a nota final é a média com zero: nota da IA ÷ 2.
        </p>
      )}

      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {info.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-gray-500">{k}</dt>
            <dd className="text-gray-800">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <h4 className="font-semibold text-gray-900">Competências</h4>
        {COMPETENCIAS.map((c) => {
          const nota = redacao[`${c.key}Nota` as keyof Redacao] as number;
          const explicacao = redacao[`${c.key}Explicacao` as keyof Redacao] as string | null;
          return (
            <div key={c.key} className="rounded-lg border border-gray-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-800">{c.label}</span>
                <span className="text-sm font-semibold text-gray-900 shrink-0">{nota} / 200</span>
              </div>
              <div className="bg-gray-100 rounded h-1.5 mt-2">
                <div className="bg-green-500 h-1.5 rounded" style={{ width: `${(nota / 200) * 100}%` }} />
              </div>
              {explicacao && <p className="text-xs text-gray-500 mt-2">{explicacao}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
