// Nome oficial do município (lista dos 224 municípios do Piauí) a partir de grafias variadas das planilhas:
// maiúsculas/minúsculas, sem acento, sem o sufixo "do Piauí" ou com "do/de" trocado.
import { MUNICIPIOS_PI } from '../../src/modules/upes/data/municipiosPI';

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
