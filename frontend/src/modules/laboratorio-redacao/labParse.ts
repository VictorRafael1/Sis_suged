// LEITURA DO RELATÓRIO DA PLATAFORMA ("laboratorio_redacao_presencial"): acha o cabeçalho, localiza as colunas pelo
// nome e converte cada linha em uma redação. Aponta dados suspeitos (sem GRE, nota fora de 0–1000, competências que não
// somam a nota, linha repetida). O e-mail do aluno é lido mas NÃO é enviado ao servidor.
//
import * as XLSX from 'xlsx';

export interface LabImportRow {
  aluno: string;
  envio: string; // 'AAAA-MM-DDTHH:mm' (horário de Brasília, como no relatório)
  correcao: 'IA' | 'PROFESSOR';
  gre: number | null;
  instituicao: string | null;
  titulo: string | null;
  turma: string | null;
  notaProfessor: number;
  notaIa: number;
  notaFinal: number;
  c1Nota: number; c2Nota: number; c3Nota: number; c4Nota: number; c5Nota: number;
  c1Explicacao: string | null; c2Explicacao: string | null; c3Explicacao: string | null; c4Explicacao: string | null; c5Explicacao: string | null;
}

// Categorias de aviso (texto exibido). "bloqueia" = a linha não é importada.
export const LAB_AVISOS = {
  sem_aluno: { texto: 'Nome do aluno em branco', bloqueia: true },
  data_invalida: { texto: 'Data de envio inválida', bloqueia: true },
  nota_invalida: { texto: 'Nota fora de 0 a 1000 ou em branco', bloqueia: true },
  repetida: { texto: 'Linha idêntica a outra do relatório (aparece uma vez só)', bloqueia: true },
  sem_gre: { texto: 'Sem GRE', bloqueia: false },
  sem_instituicao: { texto: 'Sem escola (instituição)', bloqueia: false },
  competencias: { texto: 'Soma das competências diferente da nota da correção', bloqueia: false },
  final_estranha: { texto: 'Nota final diferente da média IA + professor (redações corrigidas por professor)', bloqueia: false },
} as const;
export type LabAvisoTipo = keyof typeof LAB_AVISOS;

export interface LabLinhaPreview extends LabImportRow {
  linha: number;
  avisos: { tipo: LabAvisoTipo; detalhe: string }[];
  bloqueada: boolean;
}

// Tira da linha da prévia o que é só da tela (linha, avisos, bloqueada), deixando a redação que vai para o servidor.
export const paraEnvio = ({
  aluno, envio, correcao, gre, instituicao, titulo, turma, notaProfessor, notaIa, notaFinal,
  c1Nota, c2Nota, c3Nota, c4Nota, c5Nota, c1Explicacao, c2Explicacao, c3Explicacao, c4Explicacao, c5Explicacao,
}: LabLinhaPreview): LabImportRow => ({
  aluno, envio, correcao, gre, instituicao, titulo, turma, notaProfessor, notaIa, notaFinal,
  c1Nota, c2Nota, c3Nota, c4Nota, c5Nota, c1Explicacao, c2Explicacao, c3Explicacao, c4Explicacao, c5Explicacao,
});

const norm = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const text = (v: unknown) => (v instanceof Date ? '' : String(v ?? '').replace(/\s+/g, ' ').trim());
const pad = (n: number) => String(n).padStart(2, '0');

// "19/08/2026 14:19" (ou uma data do Excel) → "2026-08-19T14:19"
function lerEnvio(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}T${pad(v.getHours())}:${pad(v.getMinutes())}`;
  }
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(text(v));
  return m ? `${m[3]}-${pad(+m[2])}-${pad(+m[1])}T${pad(+(m[4] ?? 0))}:${m[5] ?? '00'}` : null;
}

// Nota inteira de 0 a 1000; vazio → null.
function lerNota(v: unknown): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function parseLabSheet(ws: XLSX.WorkSheet): LabLinhaPreview[] {
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
  const firstRow = ws['!ref'] ? XLSX.utils.decode_range(ws['!ref']).s.r : 0;
  const headerIdx = grid.findIndex((r) => r.some((c) => norm(c) === 'NOME DO ALUNO') && r.some((c) => norm(c).startsWith('NOTA IA')));
  if (headerIdx < 0) throw new Error('Cabeçalho não encontrado: o relatório precisa ter as colunas "Nome do Aluno" e "Nota IA"');
  const headers = grid[headerIdx].map(norm);
  const exact = (n: string) => headers.indexOf(n);
  const starts = (n: string) => headers.findIndex((h) => h.startsWith(n));
  const c = {
    aluno: exact('NOME DO ALUNO'), titulo: starts('TITULO'), envio: starts('DATA DE ENVIO'), status: exact('STATUS'), gre: exact('GRE'),
    instituicao: starts('INSTITUICAO'), turma: exact('TURMAS'), prof: exact('NOTA PROFESSOR'), ia: exact('NOTA IA'), final: starts('NOTA FINAL'),
    cn: [1, 2, 3, 4, 5].map((k) => exact(`C${k} NOTA`)), ce: [1, 2, 3, 4, 5].map((k) => exact(`C${k} EXPLICACAO`)),
  };
  const faltando = Object.entries({ aluno: c.aluno, envio: c.envio, status: c.status, 'nota IA': c.ia, 'nota final': c.final }).filter(([, i]) => i < 0).map(([k]) => k);
  if (c.cn.some((i) => i < 0)) faltando.push('notas das competências');
  if (faltando.length) throw new Error(`Colunas não encontradas no relatório: ${faltando.join(', ')}`);

  const vistas = new Set<string>();
  const out: LabLinhaPreview[] = [];
  grid.slice(headerIdx + 1).forEach((r, i) => {
    if (!r.some((x) => x !== '' && x !== null)) return;
    const linha = firstRow + headerIdx + i + 2;
    const avisos: LabLinhaPreview['avisos'] = [];
    const add = (tipo: LabAvisoTipo, detalhe = '') => avisos.push({ tipo, detalhe });
    const get = (idx: number) => (idx >= 0 ? text(r[idx]) || null : null);

    const aluno = text(r[c.aluno]);
    const envio = lerEnvio(r[c.envio]);
    const correcao: LabImportRow['correcao'] = norm(r[c.status]).includes('PROFESSOR') ? 'PROFESSOR' : 'IA';
    const ia = lerNota(r[c.ia]);
    const final = lerNota(r[c.final]);
    const prof = c.prof >= 0 ? lerNota(r[c.prof]) : null;
    const cn = c.cn.map((idx) => lerNota(r[idx]));
    const greNum = /\d+/.exec(text(r[c.gre]));

    if (!aluno) add('sem_aluno');
    if (!envio) add('data_invalida', text(r[c.envio]) || 'em branco');
    const notas = [ia, final, ...(correcao === 'PROFESSOR' ? [prof] : []), ...cn];
    if (notas.some((n) => n === null || n < 0 || n > 1000)) add('nota_invalida');
    const gre = greNum ? Number(greNum[0]) : null;
    if (gre === null) add('sem_gre');
    const instituicao = get(c.instituicao);
    if (!instituicao) add('sem_instituicao');

    const row: LabImportRow = {
      aluno, envio: envio ?? '', correcao, gre, instituicao, titulo: get(c.titulo), turma: get(c.turma),
      notaProfessor: prof ?? 0, notaIa: ia ?? 0, notaFinal: final ?? 0,
      c1Nota: cn[0] ?? 0, c2Nota: cn[1] ?? 0, c3Nota: cn[2] ?? 0, c4Nota: cn[3] ?? 0, c5Nota: cn[4] ?? 0,
      c1Explicacao: get(c.ce[0]), c2Explicacao: get(c.ce[1]), c3Explicacao: get(c.ce[2]), c4Explicacao: get(c.ce[3]), c5Explicacao: get(c.ce[4]),
    };

    if (!avisos.some((a) => LAB_AVISOS[a.tipo].bloqueia)) {
      const soma = row.c1Nota + row.c2Nota + row.c3Nota + row.c4Nota + row.c5Nota;
      const base = correcao === 'PROFESSOR' ? row.notaProfessor : row.notaIa;
      if (soma !== base) add('competencias', `soma ${soma} x nota ${base}`);
      // Só IA: o relatório traz a nota da IA como final, mas no sistema vale IA ÷ 2 (professor não corrigiu = zero).
      if (correcao === 'PROFESSOR') {
        const esperada = Math.round((row.notaProfessor + row.notaIa) / 2);
        if (Math.abs(row.notaFinal - esperada) > 1) add('final_estranha', `final ${row.notaFinal} x esperada ${esperada}`);
      } else {
        row.notaFinal = Math.round(row.notaIa / 2);
      }
      // linha totalmente igual a outra (mesmo aluno, minuto, correção e notas): entra uma vez só
      const k = JSON.stringify([norm(aluno), row.envio, correcao, row.notaIa, row.notaProfessor, cn, row.titulo]);
      if (vistas.has(k)) add('repetida'); else vistas.add(k);
    }
    out.push({ ...row, linha, avisos, bloqueada: avisos.some((a) => LAB_AVISOS[a.tipo].bloqueia) });
  });
  if (!out.length) throw new Error('Nenhuma redação encontrada no relatório');
  return out;
}

// Divide as redações em lotes para enviar ao servidor. Redações do mesmo aluno no mesmo dia ficam sempre no mesmo lote
// (o servidor as emparelha com as que já existem), e os lotes seguem a ordem alfabética do aluno.
export function lotes(rows: LabImportRow[], tamanho = 400): LabImportRow[][] {
  const chave = (r: LabImportRow) => `${norm(r.aluno)}|${r.envio.slice(0, 10)}`;
  const ordenadas = [...rows].sort((a, b) => chave(a).localeCompare(chave(b)) || a.envio.localeCompare(b.envio));
  const out: LabImportRow[][] = [];
  let atual: LabImportRow[] = [];
  ordenadas.forEach((r, i) => {
    atual.push(r);
    const fim = i === ordenadas.length - 1 || chave(ordenadas[i + 1]) !== chave(r);
    if (atual.length >= tamanho && fim) { out.push(atual); atual = []; }
  });
  if (atual.length) out.push(atual);
  return out;
}
