// Localização (GPS) das casas e o desenho do mapa.
// O ponto fica só no aparelho, junto com os outros dados (criptografado). O desenho das ruas (OpenStreetMap)
// é opcional e desligado por padrão: quando ligado, o celular baixa só as imagens das ruas da região que
// está na tela — nenhum nome, endereço ou dado de paciente sai do aparelho.
import type { PontoGps } from './tipos';

/** Acima disso (metros) o ponto é ruim demais para marcar a casa (fica só na VD). */
export const PRECISAO_MAXIMA_CASA = 60;

/**
 * O ponto novo deve virar o local da casa? Sim se a casa ainda não tem local, ou se o novo é mais preciso.
 * Ponto ruim demais (> 60 m) nunca marca a casa.
 */
export function deveMarcarCasa(atual: PontoGps | undefined, novo: PontoGps | undefined): boolean {
  if (!novo || !Number.isFinite(novo.lat) || !Number.isFinite(novo.lng)) return false;
  if (novo.precisao > PRECISAO_MAXIMA_CASA) return false;
  return !atual || novo.precisao < atual.precisao;
}

/** Distância em metros entre dois pontos (fórmula de haversine). */
export function distanciaM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------------------------------------------------------------- projeção (a mesma dos mapas da internet)

export const TAM_TILE = 256;

/** Ponto do mundo em pixels no zoom `z` (Web Mercator). */
export function paraPixel(lat: number, lng: number, z: number): { x: number; y: number } {
  const escala = TAM_TILE * 2 ** z;
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * escala,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * escala,
  };
}

/** O maior zoom (até `max`) em que todos os pontos cabem em `largura` × `altura` pixels, com folga. */
export function zoomQueCabe(pontos: { lat: number; lng: number }[], largura: number, altura: number, max = 19, min = 3): number {
  if (pontos.length < 2) return 17;
  for (let z = max; z > min; z--) {
    const px = pontos.map((p) => paraPixel(p.lat, p.lng, z));
    const w = Math.max(...px.map((p) => p.x)) - Math.min(...px.map((p) => p.x));
    const h = Math.max(...px.map((p) => p.y)) - Math.min(...px.map((p) => p.y));
    if (w <= largura * 0.85 && h <= altura * 0.85) return z;
  }
  return min;
}

/** Os quadradinhos de rua (tiles) que cobrem a área { x, y, w, h } (em pixels do zoom z). */
export function tilesDaArea(area: { x: number; y: number; w: number; h: number }, z: number): { x: number; y: number; z: number }[] {
  const n = 2 ** z;
  const x0 = Math.max(0, Math.floor(area.x / TAM_TILE));
  const y0 = Math.max(0, Math.floor(area.y / TAM_TILE));
  const x1 = Math.min(n - 1, Math.floor((area.x + area.w) / TAM_TILE));
  const y1 = Math.min(n - 1, Math.floor((area.y + area.h) / TAM_TILE));
  const lista: { x: number; y: number; z: number }[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lista.push({ x, y, z });
  return lista.length > 80 ? [] : lista;
}

/** Endereço da imagem de um quadradinho de rua (OpenStreetMap). */
export const urlTile = (t: { x: number; y: number; z: number }) => `https://tile.openstreetmap.org/${t.z}/${t.x}/${t.y}.png`;

// ---------------------------------------------------------------- pegar a posição no celular

/** Pede a posição ao celular. Resolve null se não tiver permissão, GPS desligado ou demorar demais. */
export function pegarPosicao(espera = 15000): Promise<PontoGps | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, precisao: Math.round(p.coords.accuracy), em: new Date().toISOString() }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: espera, maximumAge: 0 },
    );
  });
}
