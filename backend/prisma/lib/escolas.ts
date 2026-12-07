// Regras de identidade das escolas entre as importações (kits, grêmios...).
// O INEP identifica uma escola; só se repete quando o cadastro é um ANEXO (o nome contém "ANEXO").
// Qualquer outro cadastro com o mesmo INEP é duplicidade da mesma escola (grafia diferente do nome).

// Valor usado quando a escola não tem INEP.
export const SEM_INEP = '00000000';

// Padroniza o nome (sem acento, maiúsculo, sem espaços repetidos) para comparar.
export const normNome = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

// Escola-anexo = nome contém "ANEXO".
export const isAnexo = (nome: string) => /ANEXO/i.test(nome);

// Escola já cadastrada que corresponde à linha da planilha: mesmo INEP + nome; se o nome diverge e a
// linha não é anexo, a escola principal (não-anexo) daquele INEP.
// Procura, entre as escolas já cadastradas, a que corresponde à linha da planilha.
export function acharEscola<T extends { inep: string; name: string }>(escolas: T[], inep: string, nome: string): T | undefined {
  const exata = escolas.find((s) => s.inep === inep && normNome(s.name) === normNome(nome));
  if (exata) return exata;
  if (inep === SEM_INEP || isAnexo(nome)) return undefined;
  const principais = escolas.filter((s) => s.inep === inep && !isAnexo(s.name));
  return principais.length === 1 ? principais[0] : undefined;
}

// ---- Similaridade de nomes: separa "mesma escola com grafia diferente" de "escolas diferentes com INEP repetido" ----
// Palavras ignoradas ao comparar nomes (CETI, ESCOLA, DE, DA...).
const PALAVRAS_VAZIAS = new Set([
  'CETI', 'CEJA', 'CEEP', 'U', 'E', 'UE', 'UNIDADE', 'ESCOLAR', 'DE', 'DA', 'DO', 'DOS', 'DAS', 'DR', 'DOUTOR', 'DOUTORA',
  'PROF', 'PROFA', 'PROFESSOR', 'PROFESSORA', 'ENSINO', 'MEDIO', 'POLIVALENTE', 'INTEGRADO', 'RESIDENCIAL', 'UAB', 'SEDE',
]);
const tokens = (nome: string) =>
  normNome(nome).replace(/[^A-Z0-9 ]/g, ' ').split(' ').filter((t) => t && !PALAVRAS_VAZIAS.has(t));

// Diz se dois nomes parecem ser da mesma escola (metade das palavras em comum).
export function mesmaEscola(a: string, b: string): boolean {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (ta.size === 0 || tb.size === 0) return true;
  let comum = 0;
  ta.forEach((t) => { if (tb.has(t)) comum++; });
  return comum / Math.min(ta.size, tb.size) >= 0.5;
}

// Linhas de planilha do mesmo INEP sem "ANEXO" no nome e com nomes parecidos são a mesma escola: soma os kits
// na primeira (a de nome mais curto) para que a escola tenha um único total. Linhas de nomes muito diferentes
// (INEP provavelmente digitado errado) ficam separadas.
// Junta linhas repetidas da planilha somando as quantidades de kits.
export function colapsarDuplicadas<T extends { inep: string; nome: string; mediacao: number; salaModelo: number }>(rows: T[]): T[] {
  const ordenadas = [...rows].sort((a, b) => a.nome.length - b.nome.length);
  const base: T[] = [];
  const fora = new Set<T>();
  for (const r of ordenadas) {
    const alvo = r.inep === SEM_INEP || isAnexo(r.nome)
      ? undefined
      : base.find((b) => b.inep === r.inep && !isAnexo(b.nome) && mesmaEscola(b.nome, r.nome));
    if (alvo) { alvo.mediacao += r.mediacao; alvo.salaModelo += r.salaModelo; fora.add(r); } else base.push({ ...r });
  }
  return rows.filter((r) => !fora.has(r)).map((r) => base.find((b) => b.inep === r.inep && b.nome === r.nome) ?? r);
}
