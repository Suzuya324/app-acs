import { describe, expect, it } from 'vitest';
import type { Dados } from './cofre';
import { acharCasasRepetidas, acharPessoasRepetidas, juntarCasasRepetidas } from './repetidas';
import type { Familia, Morador, Visita } from './tipos';

// Só dados inventados.
const mor = (id: string, nome: string, extra: Partial<Morador> = {}): Morador => ({
  id, nome, sexo: 'F', nascimento: '', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '', ...extra,
});
const fam = (id: string, rua: string, numero: string, complemento: string, moradores: Morador[], extra: Partial<Familia> = {}): Familia => ({
  id, rua, numero, complemento, bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: moradores[0]?.id ?? '', moradores, ...extra,
});
const vd = (id: string, familiaId: string, presentes: string[]): Visita => ({
  id, familiaId, data: '2026-12-01', presentes, conversouComFamilia: true, desfecho: 'realizada', motivo: 'Outros',
  compartilhadaCom: '', sinais: {}, orientacoes: '', relato: '', lancadaNoFast: false,
});

describe('casas repetidas', () => {
  const antiga = fam('f1', 'Rua das Acácias', '90', 'CASA 2', [mor('m1', 'Ana Teste Silva'), mor('m2', 'Bruno Teste Silva')], { prontuario: '04.001' });
  const repetida = fam('f2', 'Acácias', '90', 'CS 2', [mor('m3', 'ANA TESTE SILVA', { nascimento: '1990-01-02', codSbcd: '77' }), mor('m4', 'Bebê Teste Silva')], { codSbcd: '555' });
  const vizinha = fam('f3', 'Rua das Acácias', '90', 'CASA 3', [mor('m5', 'Carla Outra')]);
  const mesmoNumeroOutraFamilia = fam('f4', 'Rua das Acácias', '90', 'CASA 2', [mor('m6', 'Daniel Diferente')]);
  const visitas = [vd('v1', 'f1', ['m1']), vd('v2', 'f2', ['m3'])];

  it('acha só os cartões da mesma família (mesmo endereço e alguém em comum)', () => {
    const g = acharCasasRepetidas([antiga, repetida, vizinha, mesmoNumeroOutraFamilia], visitas);
    expect(g).toHaveLength(1);
    expect(g[0].manter.id).toBe('f1');
    expect(g[0].juntar.map((f) => f.id)).toEqual(['f2']);
    expect(g[0].moradoresNovos).toEqual(['Bebê Teste Silva']);
  });

  it('o que fica é o que tem mais VDs', () => {
    const g = acharCasasRepetidas([antiga, repetida], [...visitas, vd('v3', 'f2', [])]);
    expect(g[0].manter.id).toBe('f2');
  });

  it('junta sem perder nada: moradores, VDs, prioritários e dados que faltavam', () => {
    const dados = {
      config: { agendaTecnica: { moradores: ['m3'] } }, familias: [antiga, repetida, vizinha], visitas,
      historico: [{ id: 'h1', quando: '2026-12-04T10:00:00Z', familiaId: 'f2', moradorId: 'm3', texto: 'Casa nova' }],
      rascunho: null, revisitas: [], lixeira: [], casos: [], prioritarios: [{ id: 'p1', familiaId: 'f2', moradorId: 'm3' }],
    } as unknown as Dados;
    const g = acharCasasRepetidas(dados.familias, dados.visitas);
    const r = juntarCasasRepetidas(dados, g);
    expect(r.cartoesJuntados).toBe(1);
    expect(r.pessoasPassadas).toBe(1);
    expect(r.dados.familias.map((f) => f.id)).toEqual(['f1', 'f3']);
    const f1 = r.dados.familias[0];
    expect(f1.moradores.map((m) => m.nome)).toEqual(['Ana Teste Silva', 'Bruno Teste Silva', 'Bebê Teste Silva']);
    expect(f1.codSbcd).toBe('555');
    expect(f1.prontuario).toBe('04.001');
    expect(f1.moradores[0].nascimento).toBe('1990-01-02');
    expect(f1.moradores[0].codSbcd).toBe('77');
    expect(r.dados.visitas.map((v) => [v.familiaId, v.presentes[0]])).toEqual([['f1', 'm1'], ['f1', 'm1']]);
    expect((r.dados.prioritarios as unknown as { familiaId: string; moradorId: string }[])[0]).toMatchObject({ familiaId: 'f1', moradorId: 'm1' });
    expect((r.dados.config as unknown as { agendaTecnica: { moradores: string[] } }).agendaTecnica.moradores).toEqual(['m1']);
    expect(r.dados.historico[0]).toMatchObject({ familiaId: 'f1', moradorId: 'm1' });
  });

  it('mesmo código do SBCD = mesma casa, mesmo com endereço escrito diferente', () => {
    const a = fam('a', 'Rua X', '10', '', [mor('x1', 'Pessoa Um')], { codSbcd: '9' });
    const b = fam('b', 'Rua X', '10', 'FUNDOS', [mor('x2', 'Pessoa Dois')], { codSbcd: '9' });
    expect(acharCasasRepetidas([a, b], [])).toHaveLength(1);
  });

  it('a mesma pessoa duas vezes no mesmo cartão vira uma', () => {
    const f = fam('z', 'Rua Y', '5', '', [mor('p1', 'Eva Teste'), mor('p2', 'EVA TESTE', { nascimento: '2000-05-05' }), mor('p3', 'Fabio Teste')]);
    const dados = { config: {}, familias: [f], visitas: [vd('v9', 'z', ['p2'])], historico: [] } as unknown as Dados;
    expect(acharPessoasRepetidas([f])).toEqual([{ familiaId: 'z', rotulo: 'Y 5', nomes: ['Eva Teste'] }]);
    const r = juntarCasasRepetidas(dados, []);
    expect(r.pessoasRepetidas).toBe(1);
    expect(r.dados.familias[0].moradores.map((m) => [m.id, m.nascimento])).toEqual([['p1', '2000-05-05'], ['p3', '']]);
    expect(r.dados.visitas[0].presentes).toEqual(['p1']);
  });

  it('sem nada repetido, não acha nada', () => {
    expect(acharCasasRepetidas([antiga, vizinha, mesmoNumeroOutraFamilia], [])).toHaveLength(0);
  });
});
