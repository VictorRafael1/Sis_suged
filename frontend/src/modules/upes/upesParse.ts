// LEITURA DA PLANILHA DO UPES ("QUANTITATIVO DE CURSOS E ALUNOS NOS 50 POLOS UAB-PI"): acha o cabeçalho, localiza as colunas
// pelo nome e converte cada linha em uma oferta (polo, curso, grau, IES, programa, alunos, entrada e saída). Linhas com
// problema não abortam a importação: são ignoradas e listadas. A linha "TOTAL" do rodapé (se houver) serve de conferência.
//
import * as XLSX from 'xlsx';
import { UpesImportRow } from './types';
import { normalizeText, splitPolo, stripAccents } from './utils';
import { POLO_COORDS } from './constants/poloCoords';

// Padroniza texto (sem acentos, maiúsculo) para reconhecer as colunas.
const norm = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const text = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();

// Localiza a linha de cabeçalho (a planilha tem um título mesclado acima dela)
// e mapeia cada coluna pelo nome, sem depender da posição.
// Linhas com dados inválidos não abortam a importação: são ignoradas e listadas em `skipped`.
// Interpreta a planilha: localiza o cabeçalho, acha cada coluna pelo nome e converte cada linha em
// uma oferta (polo, curso, grau, IES, programa, alunos, entrada e saída). As coordenadas dos polos vêm de constants/poloCoords.ts.
export interface UpesPlanilha {
  rows: UpesImportRow[];
  skipped: string[];
  // Linhas importadas com um valor deduzido (grau ou semestre faltando): o usuário confere e corrige depois no sistema.
  ajustadas: string[];
  // Alunos das linhas ignoradas (os que ficam de fora da importação) e o TOTAL escrito na planilha, se houver.
  skippedAlunos: number;
  totalPlanilha: number | null;
}

export function parseUpesSheet(ws: XLSX.WorkSheet): UpesPlanilha {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  // sheet_to_json descarta as linhas em branco antes do início do intervalo usado
  const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;
  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c).startsWith('POLO')));
  if (headerIdx < 0) throw new Error('Cabeçalho não encontrado: a planilha precisa ter a coluna "POLO (CIDADE) / MANTENEDOR"');

  const headers = grid[headerIdx].map(norm);
  const col = (...names: string[]) => headers.findIndex((h) => names.some((n) => h.startsWith(n)));
  const c = {
    ordem: col('ORDEM'),
    polo: col('POLO'),
    curso: col('CURSO'),
    grau: col('GRAU'),
    ies: col('IES'),
    programa: col('PROGRAMA'),
    alunos: col('QUANTITATIVO', 'ALUNOS'),
    entrada: col('ANO DE ENTRADA'),
    saida: col('PREVISAO DE SAIDA'),
  };
  const missing = Object.entries(c).filter(([, i]) => i < 0).map(([k]) => k);
  if (missing.length) throw new Error(`Colunas não encontradas na planilha: ${missing.join(', ')}`);

  const rows: UpesImportRow[] = [];
  const skipped: string[] = [];
  const ajustadas: string[] = [];
  let skippedAlunos = 0;
  let totalPlanilha: number | null = null;
  let polo = { nome: '', mantenedor: '', ordem: null as number | null };

  grid.slice(headerIdx + 1).forEach((r, i) => {
    const line = firstRow + headerIdx + i + 2;
    // Linha "TOTAL" do rodapé: não é oferta; guarda o valor para conferir com a soma.
    if (norm(r[c.ordem]) === 'TOTAL') {
      const t = Number(r[c.alunos]);
      if (Number.isFinite(t)) totalPlanilha = t;
      return;
    }
    // O polo só vem preenchido na 1ª linha de cada grupo (células mescladas)
    if (text(r[c.polo])) {
      const ordem = Number(r[c.ordem]);
      polo = { ...splitPolo(text(r[c.polo])), ordem: Number.isInteger(ordem) && ordem > 0 ? ordem : null };
    }
    if (!text(r[c.curso])) return; // linha em branco ou de rodapé
    const curso = text(r[c.curso]);
    const alunosCru = Number(r[c.alunos]);
    // Ignora a linha e soma os alunos dela (se o número for válido) para mostrar o que fica de fora.
    const ignorar = (motivo: string) => {
      skipped.push(`Linha ${line} (${polo.nome || 'sem polo'} — ${curso}): ${motivo}${Number.isInteger(alunosCru) && alunosCru > 0 ? ` — ${alunosCru} aluno(s)` : ''}`);
      if (Number.isInteger(alunosCru) && alunosCru > 0) skippedAlunos += alunosCru;
    };
    if (!polo.nome) { ignorar('curso sem polo'); return; }

    // Grau em branco num curso que começa com "ESPECIALIZAÇÃO": assume o grau pelo nome do curso.
    let grau = text(r[c.grau]).toUpperCase();
    const avisosLinha: string[] = [];
    if (!grau && /^ESPECIALIZA[CÇ][AÃ]O\b/.test(norm(curso))) { grau = 'ESPECIALIZAÇÃO'; avisosLinha.push('grau em branco, assumido ESPECIALIZAÇÃO'); }

    const vazios = ([['grau', grau], ['IES', text(r[c.ies])], ['programa', text(r[c.programa])]] as const).filter(([, v]) => !v).map(([n]) => n);
    if (vazios.length) { ignorar(`${vazios.join(', ')} em branco`); return; }

    const alunos = Number(r[c.alunos]);
    if (!Number.isInteger(alunos) || alunos < 0) { ignorar('quantidade de alunos inválida'); return; }
    // Ano sem o semestre (ex.: "2026."): assume o 2º semestre e avisa.
    const semestre = (v: string, nome: string) => {
      const m = /^(\d{4})\.?$/.exec(v);
      if (!m) return v;
      avisosLinha.push(`${nome} "${v}" sem semestre, assumido ${m[1]}.2`);
      return `${m[1]}.2`;
    };
    const entrada = semestre(text(r[c.entrada]), 'entrada');
    const saida = semestre(text(r[c.saida]), 'saída');
    if (!/^\d{4}\.[12]$/.test(entrada) || !/^\d{4}\.[12]$/.test(saida)) {
      ignorar(`entrada "${entrada}" / saída "${saida}" fora do formato 2025.1`);
      return;
    }

    const coords = POLO_COORDS[stripAccents(polo.nome).toUpperCase()];
    rows.push({
      polo: polo.nome,
      mantenedor: polo.mantenedor,
      ordem: polo.ordem,
      lat: coords?.[0] ?? null,
      lng: coords?.[1] ?? null,
      curso: normalizeText(text(r[c.curso])),
      grau,
      ies: text(r[c.ies]).toUpperCase(),
      programa: normalizeText(text(r[c.programa])),
      alunos,
      anoEntrada: entrada,
      previsaoSaida: saida,
    });
    if (avisosLinha.length) ajustadas.push(`Linha ${line} (${polo.nome} — ${curso}): ${avisosLinha.join('; ')}`);
  });

  if (rows.length === 0) throw new Error('Nenhuma linha de curso válida encontrada na planilha');
  return { rows, skipped, ajustadas, skippedAlunos, totalPlanilha };
}
