// FORMATADORES do módulo (números e datas no padrão brasileiro).
//
const NUM = new Intl.NumberFormat('pt-BR');
const DEC = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export const formatNumber = (n: number) => NUM.format(n);
export const formatMedia = (n: number | null | undefined) => (n === null || n === undefined ? '—' : DEC.format(n));
export const formatIsoDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');
export const formatDiaCurto = (iso: string) => iso.slice(0, 10).split('-').reverse().slice(0, 2).join('/');

// Cor da nota final: quanto mais alta, mais forte (faixas do ENEM)
// (cores da etiqueta de nota: verde 800+, azul 600+, laranja 400+, vermelho abaixo)
export const notaClasses = (nota: number) =>
  nota >= 800 ? 'bg-green-100 text-green-800' : nota >= 600 ? 'bg-blue-100 text-blue-800' : nota >= 400 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800';
