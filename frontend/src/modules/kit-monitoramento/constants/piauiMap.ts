// CONFIGURAÇÃO DO MAPA DO PIAUÍ (usada pelo mapa de kits).
// center = ponto central | defaultZoom/minZoom/maxZoom = níveis de zoom | bounds = limites do estado
// tileUrl = origem das imagens do mapa (OpenStreetMap).
//
export const PIAUI_MAP = {
  center: [-7.7183, -42.7289] as [number, number],
  defaultZoom: 7,
  minZoom: 6,
  maxZoom: 18,
  bounds: [
    [-11.1, -45.9],
    [-2.7, -40.2],
  ] as [[number, number], [number, number]],
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  tileAttribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
