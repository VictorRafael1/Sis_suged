// Identificação da escola na importação de grêmios (mesmas regras de prisma/lib/escolas.ts e municipios.ts,
// que ficam fora de src/ e por isso não podem ser importadas pelo servidor).
// O INEP identifica a escola; só se repete quando o cadastro é um ANEXO (nome contém "ANEXO").
import { MUNICIPIOS_PI } from '../../upes/data/municipiosPI';

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

const oficiais = new Map(MUNICIPIOS_PI.map((m) => [norm(m), m]));

// Converte grafias variadas ("PARNAIBA", "Parnaíba do Piauí") para o nome oficial do município.
export function municipioOficial(nome: string | null | undefined): string {
  const original = (nome ?? '').replace(/\s+/g, ' ').trim();
  if (!original) return '';
  const n = norm(original);
  return (
    oficiais.get(n) ??
    oficiais.get(`${n} DO PIAUI`) ??
    oficiais.get(n.replace(/ DO /g, ' DE ')) ??
    oficiais.get(n.replace(/ DE /g, ' DO ')) ??
    original
  );
}

// Escola já cadastrada que corresponde à linha: mesmo INEP + nome; se o nome diverge e a linha não é
// anexo, a única escola não-anexo daquele INEP.
export function acharEscola<T extends { inep: string; name: string }>(escolas: T[], inep: string, nome: string): T | undefined {
  const exata = escolas.find((s) => s.inep === inep && norm(s.name) === norm(nome));
  if (exata) return exata;
  if (inep === '00000000' || /ANEXO/i.test(nome)) return undefined;
  const principais = escolas.filter((s) => s.inep === inep && !/ANEXO/i.test(s.name));
  return principais.length === 1 ? principais[0] : undefined;
}
