import { describe, expect, it } from 'vitest';
import { atalhosDoIcone, TELAS_DOS_ATALHOS } from './atalhos';

const app = Object.values(import.meta.glob<string>('../App.svelte', { query: '?raw', import: 'default', eager: true }))[0];
const desenhos = Object.keys(import.meta.glob('../../public/atalho-*.png')).map((c) => c.split('/').pop());

describe('atalhos no ícone do app', () => {
  const atalhos = atalhosDoIcone();

  it('são Nova VD, Buscar e Fila do Fast, nessa ordem', () => {
    expect(atalhos.map((a) => a.name)).toEqual(['Nova VD', 'Buscar', 'Fila do Fast']);
  });

  it('só abrem telas do próprio app (nenhum endereço de fora)', () => {
    for (const a of atalhos) {
      expect(a.url.startsWith('./#/')).toBe(true);
      expect(a.url).not.toMatch(/https?:|\/\//);
    }
    expect(atalhos.map((a) => a.url.slice(4))).toEqual([...TELAS_DOS_ATALHOS]);
  });

  it('cada atalho abre uma tela que existe no app', () => {
    for (const caminho of TELAS_DOS_ATALHOS) {
      const tela = caminho.split('/')[0];
      expect(app).toContain(`rota.tela === '${tela}'`);
    }
  });

  it('nomes curtos cabem no menu do Android', () => {
    for (const a of atalhos) expect(a.short_name.length).toBeLessThanOrEqual(12);
  });

  it('cada atalho tem o seu desenho na pasta public', () => {
    for (const a of atalhos) {
      for (const i of a.icons) expect(desenhos).toContain(i.src);
    }
  });
});
