import { describe, expect, it } from 'vitest';
import { deveMarcarCasa, distanciaM, paraPixel, tilesDaArea, zoomQueCabe } from './gps';

// Pontos inventados.
const p = (lat: number, lng: number, precisao = 10) => ({ lat, lng, precisao, em: '2026-12-02T10:00:00Z' });

describe('gps', () => {
  it('marca a casa só com ponto bom, e troca só por um mais preciso', () => {
    expect(deveMarcarCasa(undefined, p(-23, -46, 15))).toBe(true);
    expect(deveMarcarCasa(undefined, p(-23, -46, 200))).toBe(false);
    expect(deveMarcarCasa(p(-23, -46, 15), p(-23, -46, 30))).toBe(false);
    expect(deveMarcarCasa(p(-23, -46, 30), p(-23, -46, 8))).toBe(true);
    expect(deveMarcarCasa(undefined, undefined)).toBe(false);
  });
  it('distância entre pontos', () => {
    const d = distanciaM({ lat: -23.5, lng: -46.6 }, { lat: -23.5009, lng: -46.6 });
    expect(Math.round(d)).toBe(100);
  });
  it('projeção: zoom maior = mais pixels; cabe na tela', () => {
    const a = paraPixel(-23.5, -46.6, 16);
    const b = paraPixel(-23.5, -46.6, 17);
    expect(Math.round(b.x / a.x)).toBe(2);
    const pts = [{ lat: -23.5, lng: -46.6 }, { lat: -23.503, lng: -46.597 }];
    const z = zoomQueCabe(pts, 400, 500);
    expect(z).toBeGreaterThanOrEqual(15);
    expect(z).toBeLessThanOrEqual(18);
  });
  it('quadradinhos de rua da área', () => {
    expect(tilesDaArea({ x: 0, y: 0, w: 300, h: 200 }, 10)).toHaveLength(2);
    expect(tilesDaArea({ x: 0, y: 0, w: 256 * 20, h: 256 * 20 }, 10)).toHaveLength(0);
  });
});
