// UTILITÁRIO DE COORDENADAS GEOGRÁFICAS (latitude/longitude).
//
// Limites do Piauí: coordenadas fora desta caixa são consideradas erradas.
export const PIAUI_BOUNDS = { latMin: -11.1, latMax: -2.7, lngMin: -45.9, lngMax: -40.2 };

const inBounds = (lat: number, lng: number) =>
  lat >= PIAUI_BOUNDS.latMin && lat <= PIAUI_BOUNDS.latMax && lng >= PIAUI_BOUNDS.lngMin && lng <= PIAUI_BOUNDS.lngMax;

/**
 * Parses a "lat, lng" pair accepting both dot-decimal ("-5.0892, -42.8019")
 * and Brazilian comma-decimal ("-5,10833, -42,75598") notations.
 * A naive split on every comma is ambiguous when the decimal separator is
 * also a comma, so this tries the plain 2-part split first (dot-decimal)
 * and only falls back to splitting on the comma followed by whitespace
 * (the pair separator) when that doesn't yield a valid Piauí coordinate.
 */
// Lê um texto "latitude, longitude" e devolve os dois números. Aceita ponto ("-5.08, -42.80")
// e vírgula decimal brasileira ("-5,10, -42,75"). Devolve null se não conseguir.
export function parseCoordPair(raw: string): [number, number] | null {
  if (!raw) return null;

  const naive = raw.split(',').map((s) => s.trim());
  if (naive.length === 2) {
    const lat = parseFloat(naive[0]);
    const lng = parseFloat(naive[1]);
    if (!isNaN(lat) && !isNaN(lng) && inBounds(lat, lng)) return [lat, lng];
  }

  const spaced = raw.split(/,\s+/).map((s) => s.trim());
  if (spaced.length === 2) {
    const lat = parseFloat(spaced[0].replace(',', '.'));
    const lng = parseFloat(spaced[1].replace(',', '.'));
    if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
  }

  return null;
}
