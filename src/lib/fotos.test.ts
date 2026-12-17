import { describe, expect, it } from 'vitest';
import { espacoTotal, fotosDaFamilia, fotosSemCasa, medidaReduzida, textoTamanho, tituloFoto, type FotoDoc } from './fotos';

const foto = (id: string, familiaId: string, moradorId = '', criadaEm = '2026-12-16T10:00:00.000Z'): FotoDoc => ({
  id, familiaId, moradorId, tipo: 'receita', nota: '', criadaEm, bytes: 300 * 1024, largura: 1200, altura: 1600,
});
const casa = (id: string, moradores: [string, string][]) => ({ id, moradores: moradores.map(([mid, situacao]) => ({ id: mid, situacao })) });

describe('fotos de documento', () => {
  it('diminui mantendo a proporção e não aumenta foto pequena', () => {
    expect(medidaReduzida(4000, 3000)).toEqual({ largura: 1600, altura: 1200 });
    expect(medidaReduzida(3000, 4000)).toEqual({ largura: 1200, altura: 1600 });
    expect(medidaReduzida(800, 600)).toEqual({ largura: 800, altura: 600 });
    expect(medidaReduzida(0, 600)).toEqual({ largura: 0, altura: 0 });
  });

  it('mostra na ficha as fotos da casa e as de quem mora nela hoje, mais novas primeiro', () => {
    const fotos = [
      foto('1', 'c1', '', '2026-12-01T00:00:00Z'),
      foto('2', 'c2', 'ana', '2026-12-10T00:00:00Z'), // Ana mudou da casa 2 para a casa 1
      foto('3', 'c2', 'beto'),
      foto('4', 'c1', 'cris', '2026-12-05T00:00:00Z'), // Cris se mudou: a foto continua na casa 1
    ];
    const c1 = casa('c1', [['ana', 'mora'], ['cris', 'mudou']]);
    expect(fotosDaFamilia(fotos, c1).map((f) => f.id)).toEqual(['2', '4', '1']);
  });

  it('acha as fotos que não estão em nenhuma ficha', () => {
    const fotos = [foto('1', 'c1'), foto('2', 'sumiu', 'ana'), foto('3', 'sumiu'), foto('4', 'sumiu', 'cris')];
    const familias = [casa('c1', [['ana', 'mora'], ['cris', 'mudou']])];
    expect(fotosSemCasa(fotos, familias).map((f) => f.id)).toEqual(['3', '4']);
  });

  it('textos de tamanho e título', () => {
    expect(textoTamanho(300 * 1024)).toBe('300 KB');
    expect(textoTamanho(1.25 * 1024 * 1024)).toBe('1,3 MB');
    expect(textoTamanho(10)).toBe('1 KB');
    expect(espacoTotal([foto('1', 'c'), foto('2', 'c')])).toBe(600 * 1024);
    expect(tituloFoto(foto('1', 'c'), 'Ana')).toBe('Receita · Ana');
    expect(tituloFoto({ ...foto('1', 'c'), tipo: 'sus' })).toBe('Cartão do SUS');
  });
});
