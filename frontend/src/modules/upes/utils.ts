// FUNÇÕES AUXILIARES DO UPES (graus, semestres, texto e contagens).
//
export const GRAUS = ['LICENCIATURA', 'BACHARELADO', 'TECNÓLOGO', 'ESPECIALIZAÇÃO'];

export const formatNumber = (n: number) => n.toLocaleString('pt-BR');

// "2026.2" → 2026 * 2 + 2, para poder comparar/ordenar semestres
export function semesterValue(s: string): number {
  const m = /^(\d{4})\.([12])$/.exec(s.trim());
  return m ? Number(m[1]) * 2 + Number(m[2]) : 0;
}

export const compareSemesters = (a: string, b: string) => semesterValue(a) - semesterValue(b);

// Semestre atual no formato "2026.1" (jan-jun) ou "2026.2" (jul-dez).
export function currentSemester(now = new Date()): string {
  return `${now.getFullYear()}.${now.getMonth() < 6 ? 1 : 2}`;
}

export const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Ex.: "ÁGUA BRANCA        SEDUC" → { nome: "ÁGUA BRANCA", mantenedor: "SEDUC" }
const MANTENEDORES = ['SEDUC', 'PREFEITURA', 'IFPI', 'UFPI', 'UESPI'];
// Separa o nome do polo e o mantenedor.
export function splitPolo(raw: string): { nome: string; mantenedor: string } {
  const text = raw.replace(/\s+/g, ' ').trim();
  const m = new RegExp(`^(.*?)[\\s-]*\\b(${MANTENEDORES.join('|')})$`, 'i').exec(text);
  return m && m[1] ? { nome: m[1].trim(), mantenedor: m[2].toUpperCase() } : { nome: text, mantenedor: '' };
}

// Correções de digitação evidentes da planilha original
const CORRECOES: Record<string, string> = {
  'UAB/222': 'UAB/2022',
  'ADMINSTRAÇÃO PÚBLICA': 'ADMINISTRAÇÃO PÚBLICA',
};
export const normalizeText = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return CORRECOES[t.toUpperCase()] ?? t;
};

// Conta/soma itens agrupando por uma chave, em ordem decrescente.
export function countBy<T>(items: T[], key: (i: T) => string, value: (i: T) => number = () => 1) {
  const map = new Map<string, number>();
  items.forEach((i) => map.set(key(i), (map.get(key(i)) ?? 0) + value(i)));
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}
