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

describe('casas repetidas escritas diferente (depois de importar o cadastro do SBCD)', () => {
  const comCod = (f: Familia, cod: string, pront: string): Familia => ({ ...f, codSbcd: cod, prontuario: pront });
  // Cartão antigo do app (sem código do SBCD) e o mesmo, que veio do SBCD com número/complemento/nomes escritos diferente.
  const velho = fam('v1', 'Rua das Acácias', '90 CS 1', '', [mor('a1', 'Ana Paula Teste', { nascimento: '1980-01-01' }), mor('a2', 'Bruno Teste')]);
  const doSbcd = comCod(fam('n1', 'Rua das Acácias', '90', 'CASA 1', [mor('b1', 'ANA PAULA TESTE SILVA', { nascimento: '1980-01-01', codSbcd: 'u1' }), mor('b2', 'BRUNO TESTE', { nascimento: '2010-02-02', codSbcd: 'u2' }), mor('b3', 'CAIO TESTE', { codSbcd: 'u3' })]), 'd1', '3513.04.090');
  // Outra família do SBCD no mesmo número (outra casa), com quem se mudou para lá.
  const outraSbcd = comCod(fam('n2', 'Rua das Acácias', '90', 'CASA 2', [mor('c1', 'BRUNO TESTE', { nascimento: '2010-02-02', codSbcd: 'u9' })]), 'd2', '3513.04.091');
  // Mesma família com o número escrito diferente ("12A" no app, "12 A" no SBCD): vem para conferir.
  const velho12 = fam('v2', 'Acácias', '12-A', '', [mor('d1', 'Dora Teste'), mor('d2', 'Davi Teste')]);
  const sbcd12 = comCod(fam('n3', 'Rua das Acácias', '12', 'A FUNDOS', [mor('e1', 'DORA TESTE', { codSbcd: 'u5' }), mor('e2', 'DAVI TESTE', { codSbcd: 'u6' })]), 'd3', '3513.04.012');

  it('acha a mesma casa com número, complemento e nomes escritos diferente', () => {
    const g = acharCasasRepetidas([velho, doSbcd, outraSbcd], [vd('x1', 'v1', ['a1'])]);
    expect(g).toHaveLength(1);
    expect(g[0].manter.id).toBe('v1');
    expect(g[0].juntar.map((f) => f.id)).toEqual(['n1']);
    expect(g[0].conferir).toBe(false);
    expect(g[0].moradoresNovos).toEqual(['CAIO TESTE']);
  });

  it('número diferente com as mesmas pessoas: vem para conferir', () => {
    const g = acharCasasRepetidas([velho12, sbcd12], []);
    expect(g).toHaveLength(1);
    expect(g[0].conferir).toBe(true);
  });

  it('duas casas diferentes do SBCD nunca são juntadas', () => {
    expect(acharCasasRepetidas([doSbcd, outraSbcd], [])).toHaveLength(0);
  });

  it('ao juntar, fica o código e o prontuário do SBCD, e as pessoas não se repetem', () => {
    const dados = { config: {}, familias: [velho, doSbcd, outraSbcd], visitas: [vd('x1', 'v1', ['a1'])], historico: [] } as unknown as Dados;
    const r = juntarCasasRepetidas(dados, acharCasasRepetidas(dados.familias, dados.visitas));
    const f = r.dados.familias.find((x) => x.id === 'v1')!;
    expect(r.dados.familias.map((x) => x.id)).toEqual(['v1', 'n2']);
    expect(f.codSbcd).toBe('d1');
    expect(f.prontuario).toBe('3513.04.090');
    expect(f.moradores.map((m) => [m.nome, m.codSbcd, m.nascimento])).toEqual([
      ['Ana Paula Teste', 'u1', '1980-01-01'],
      ['Bruno Teste', 'u2', '2010-02-02'],
      ['CAIO TESTE', 'u3', ''],
    ]);
  });

  it('mãe e filha com nomes parecidos no mesmo cartão não viram uma', () => {
    const f = fam('m', 'Rua Y', '7', '', [mor('m1', 'Maria Teste', { nascimento: '1970-01-01' }), mor('m2', 'Maria Eduarda Teste', { nascimento: '2015-01-01' }), mor('m3', 'Maria Teste')]);
    expect(acharPessoasRepetidas([f])).toEqual([{ familiaId: 'm', rotulo: 'Y 7', nomes: ['Maria Teste'] }]);
  });
});

describe('quem se mudou para outra casa do mesmo número', () => {
  it('cartão antigo com uma pessoa só em comum com outra casa: vem para conferir, não junta sozinho', () => {
    const velho = fam('v', 'Rua Z', '90', 'CS 1', [mor('a', 'Ana Teste'), mor('b', 'Bruno Teste')]);
    const outra = { ...fam('n', 'Rua Z', '90', 'CASA 2', [mor('c', 'BRUNO TESTE', { codSbcd: 'u9' })]), codSbcd: 'd2' };
    const g = acharCasasRepetidas([velho, outra], []);
    expect(g).toHaveLength(1);
    expect(g[0].conferir).toBe(true);
  });
});

describe('juntar o cartão de outra família (atualização pelo SBCD)', () => {
  it('passa pessoas, VDs e histórico, sem levar o código, o prontuário e as observações da família antiga', () => {
    const atual = fam('f1', 'Rua das Acácias', '40', '', [mor('m1', 'Caio Exemplo')], { codSbcd: '900', prontuario: '04.088' });
    const antigo = fam('f2', 'Rua das Acácias', '40', '', [mor('m2', 'Ana Teste', { situacao: 'mudou' })], { codSbcd: '111', prontuario: '04.020', obs: 'cachorro bravo', colmeia: '17' });
    const outro = fam('f3', 'Rua dos Ipês', '5', '', [mor('m3', 'Duda Exemplo'), mor('m4', 'DUDA EXEMPLO')]);
    const dados = {
      config: {}, familias: [atual, antigo, outro], visitas: [vd('v1', 'f2', ['m2'])],
      historico: [{ id: 'h1', quando: '2026-12-04T10:00:00Z', familiaId: 'f2', texto: 'Casa nova' }],
      rascunho: null, revisitas: [], lixeira: [], casos: [{ id: 'c1', familiaId: 'f2' }], prioritarios: [],
    } as unknown as Dados;
    const r = juntarCasasRepetidas(dados, [{ manter: { id: 'f1' }, juntar: [{ id: 'f2' }] }], { outraFamilia: true });
    expect(r.dados.familias.map((f) => f.id)).toEqual(['f1', 'f3']);
    const f1 = r.dados.familias[0];
    expect(f1).toMatchObject({ codSbcd: '900', prontuario: '04.088', obs: '', colmeia: '17', responsavelId: 'm1' });
    expect(f1.moradores.map((m) => [m.nome, m.situacao])).toEqual([['Caio Exemplo', 'mora'], ['Ana Teste', 'mudou']]);
    expect(r.dados.visitas[0]).toMatchObject({ familiaId: 'f1', presentes: ['m2'] });
    expect(r.dados.historico[0].familiaId).toBe('f1');
    expect((r.dados.casos as unknown as { familiaId: string }[])[0].familiaId).toBe('f1');
    // Não mexe nos outros cartões (a pessoa repetida do f3 continua lá, para o ACS decidir em "Casas repetidas").
    expect(r.dados.familias[1].moradores).toHaveLength(2);
    expect(r.pessoasRepetidas).toBe(0);
  });
});
