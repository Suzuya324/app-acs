import { describe, expect, it } from 'vitest';
import { ArquivoSbcdInvalido, compararComSbcd, lerArquivoSbcd, type CasaSbcd } from './atualizar-cadastro';
import type { Familia, Morador } from './tipos';

// Tudo inventado: ruas, nomes, prontuários.
const mor = (id: string, nome: string, extra: Partial<Morador> = {}): Morador => ({
  id, nome, sexo: 'F', nascimento: '1980-01-01', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '', ...extra,
});
const fam = (id: string, numero: string, complemento: string, prontuario: string, moradores: Morador[]): Familia => ({
  id, rua: 'Rua das Acácias', numero, complemento, bairro: 'Bairro Exemplo', colmeia: '', prontuario, situacaoCasa: 'habitada', obs: '',
  responsavelId: moradores[0]?.id ?? '', moradores,
});
const casa = (numero: string, complemento: string, prontuario: string, nomes: [string, string?][], extra: Partial<CasaSbcd> = {}): CasaSbcd => ({
  rua: 'Acácias', ruaCurta: 'Acácias', numero, complemento, prontuario,
  moradores: nomes.map(([nome, nascimento]) => ({ nome, nascimento: nascimento ?? '1980-01-01', sexo: 'F' })), ...extra,
});
const arquivo = (casas: CasaSbcd[], extra: Record<string, unknown> = {}) =>
  lerArquivoSbcd(JSON.stringify({ tipo: 'facilitador-vds/importacao-sbcd', geradoEm: '2026-11-10', casas, ...extra }));
let n = 0;
const id = (p: string) => `${p}${++n}`;
const comparar = (casas: CasaSbcd[], familias: Familia[], extra: Record<string, unknown> = {}) => compararComSbcd(arquivo(casas, extra), familias, '2026-11-10', id);
const resumo = (r: ReturnType<typeof comparar>) =>
  r.mudancas.map((m) => `${m.tipo}${r.marcadasDeInicio.includes(m.id) ? '+' : ''}:${
    m.tipo === 'prontuario' ? `${m.de}>${m.para}` : m.tipo === 'endereco' ? `${m.de}>${m.rotulo}` : m.tipo === 'pessoa' ? `${m.morador.nome}${m.mover ? `<${m.mover.de}` : ''}${m.parecido ? '~' : ''}`
    : m.tipo === 'casa' ? `${m.rotulo}[${m.familia.moradores.map((x) => x.nome).join(',')}]${m.mover.length ? `<${m.mover.length}` : ''}` : m.tipo === 'nascimento' ? `${m.nome} ${m.de}>${m.para}`
    : m.tipo === 'tirar' ? `${m.rotulo} ${m.motivo}` : m.tipo === 'juntar' ? `${m.familiaId}>${m.paraId}[${m.saem.join(',')}]${m.casaNova ? '*' : ''}` : 'nome' in m ? m.nome : ''}`);

describe('ler o arquivo', () => {
  it('aceita o arquivo do SBCD e recusa os outros', () => {
    expect(arquivo([casa('12', '', '00.04.001', [['Ana Teste']])]).casas).toHaveLength(1);
    expect(() => lerArquivoSbcd('{"formato":"facilitador-importacao","itens":[]}')).toThrow(/Trazer do Sistema de Visitas/);
    expect(() => lerArquivoSbcd('[1,2]')).toThrow(ArquivoSbcdInvalido);
    expect(() => lerArquivoSbcd('não é json')).toThrow(ArquivoSbcdInvalido);
  });
});

describe('comparar com o app', () => {
  it('casa igual não gera nada; prontuário novo e pessoa nova vêm marcados', () => {
    const app = [fam('f1', '12', '', '0000.04.001', [mor('a', 'Ana Teste')]), fam('f2', '30', '', '0000.03.005', [mor('b', 'Beto Teste', { sexo: 'M' })])];
    const r = comparar([
      casa('12', '', '0000.04.001', [['ANA TESTE']]),
      { ...casa('30', '', '0000.03.005', [['BETO TESTE'], ['Caio Teste', '2025-05-05']]), prontuarioNovo: '0000.04.107' },
    ], app);
    expect(r.iguais).toBe(1);
    expect(resumo(r)).toEqual(['prontuario+:0000.03.005>0000.04.107', 'pessoa+:Caio Teste']);
  });

  it('não confunde duas famílias no mesmo endereço (usa os nomes)', () => {
    const app = [
      fam('f1', '50', 'CS 3', '0000.03.018', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste')]),
      fam('f2', '50', 'CS 3', '0000.03.015', [mor('c', 'Caio Exemplo'), mor('d', 'Dani Exemplo')]),
    ];
    const r = comparar([casa('50', 'CS 3', '0000.03.015', [['Ana Teste'], ['Bia Teste']]), casa('50', 'CS 3', '0000.03.015', [['Caio Exemplo'], ['Dani Exemplo']])], app);
    expect(resumo(r)).toEqual(['prontuario+:0000.03.018>0000.03.015']);
  });

  it('casa que mudou de número é achada pelo prontuário; a casa nova no número antigo vira casa nova', () => {
    const app = [fam('f1', '283', 'Casa 4', '0000.04.175', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste')])];
    const r = comparar([casa('283', 'Casa 4', '0000.04.069', [['Duda Exemplo']]), casa('447', '', '0000.04.175', [['Ana Teste'], ['Bia Teste']])], app);
    expect(resumo(r)).toEqual(['endereco+:Rua das Acácias 283 Casa 4>Acácias 447', 'casa+:Acácias 283 Casa 4[Duda Exemplo]']);
  });

  it('casa dividida em duas: quem foi para a casa nova muda junto, com a mesma ficha', () => {
    const app = [fam('f1', '80', 'CASA 02', '0000.04.018', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste', { grupos: ['hipertenso'] })])];
    const r = comparar([casa('80', 'CASA 02', '0000.04.018', [['Ana Teste']]), casa('80', 'CASA-3', '0000.04.014', [['Bia Teste']])], app);
    expect(resumo(r)).toEqual(['casa+:Acácias 80 CASA-3[Bia Teste]<1']);
    const nova = r.mudancas[0];
    expect(nova.tipo === 'casa' && nova.familia.moradores[0]).toMatchObject({ id: 'b', grupos: ['hipertenso'] });
  });

  it('nome mais completo no SBCD é a mesma pessoa; nome parecido vem desmarcado', () => {
    const app = [fam('f1', '127', 'CS 3', '0000.03.051', [mor('a', 'Luna Teste'), mor('b', 'Maria Exemplo')])];
    const r = comparar([casa('127', 'CS 3', '0000.03.051', [['LUNA TESTE SILVA ARRUDA'], ['MARIA EXEMPLA'], ['Maria Exemplo']])], app);
    expect(resumo(r)).toEqual(['pessoa:MARIA EXEMPLA~']);
  });

  it('nascimento: vazio completa (marcado), diferente fica para o ACS decidir; sexo vazio completa', () => {
    const app = [fam('f1', '12', '', '0000.04.001', [mor('a', 'Ana Teste', { nascimento: '' , sexo: '' }), mor('b', 'Bia Teste', { nascimento: '1990-01-01' })])];
    const r = comparar([casa('12', '', '0000.04.001', [['Ana Teste', '1950-03-10'], ['Bia Teste', '1991-01-01']])], app);
    expect(resumo(r)).toEqual(['nascimento+:Ana Teste >1950-03-10', 'sexo+:Ana Teste', 'nascimento:Bia Teste 1990-01-01>1991-01-01']);
  });

  it('erro de digitação no complemento não vira endereço novo; casa sem número "0" é S/N', () => {
    const app = [fam('f1', '392', 'SALAO DE CABELEIREIRO', '0000.04.090', [mor('a', 'Ana Teste')]), fam('f2', 'S/N', '', '0000.04.015', [mor('b', 'Bia Teste')])];
    const r = comparar([casa('392', 'SALAO DE CABELEIREIR', '0000.04.090', [['Ana Teste']]), casa('0', '', '0000.04.015', [['Bia Teste']])], app);
    expect(r.mudancas).toEqual([]);
  });

  it('óbito e casas que não vieram ficam desmarcados; quem não veio (sem ligação com o SBCD) fica desmarcado', () => {
    const app = [
      fam('f1', '12', '', '0000.04.001', [mor('a', 'Ana Teste', { nascimento: '1940-02-02' }), mor('b', 'Bia Teste')]),
      fam('f2', '73', 'FUNDOS', '0000.01.009', [mor('c', 'Caio Exemplo')]),
      fam('f3', '99', '', '', [mor('d', 'Duda Exemplo')]),
    ];
    const r = comparar([casa('12', '', '0000.04.001', [['Ana Teste', '1940-02-02']])], app, {
      casasNaRuaDeOutraMicro: [{ rua: 'Rua das Acácias', casa: '73 FUNDOS', microArea: '01', motivo: 'cadastro em outra micro' }],
      pendenciasCadastro: [{ tipo: 'óbito - dar baixa no cadastro', nome: 'ANA TESTE', nascimento: '02/02/1940' }, { tipo: 'sem CNS', nome: 'Bia Teste' }],
    });
    expect(resumo(r)).toEqual(['mudou:Bia Teste', 'obito:Ana Teste', 'tirar:Rua das Acácias 73 FUNDOS no SBCD: cadastro em outra micro', 'tirar:Rua das Acácias 99 não veio no arquivo do SBCD']);
    expect(r.pendencias).toHaveLength(2);
  });

  it('guarda os códigos do SBCD e usa na próxima vez', () => {
    const app = [fam('f1', '12', '', '0000.04.001', [mor('a', 'Ana Teste')])];
    const c = { ...casa('12', '', '0000.04.001', [['Ana Teste']]), codDomicilioSbcd: '714' };
    c.moradores[0].codUsuarioSbcd = '1042';
    const r = comparar([c], app);
    expect(r.ligacoes).toEqual([{ familiaId: 'f1', codSbcd: '714', moradores: [{ moradorId: 'a', codSbcd: '1042' }] }]);
    // Na próxima, mesmo com outro endereço e outro nome escrito, acha pelo código.
    const ligada = [{ ...app[0], codSbcd: '714', moradores: [{ ...app[0].moradores[0], codSbcd: '1042' }] }];
    const c2 = { ...casa('12', 'A', '0000.04.001', [['Ana T. Silva']]), codDomicilioSbcd: '714' };
    c2.moradores[0].codUsuarioSbcd = '1042';
    expect(resumo(comparar([c2], ligada))).toEqual([]);
  });
});

describe('a mesma casa escrita diferente não vira casa nova (repetida)', () => {
  it('acha pelas pessoas quando número e nomes estão escritos diferente', () => {
    const app = [
      fam('f1', '90 CS 1', '', '', [mor('a', 'Ana Paula Teste Silva'), mor('b', 'Bruno Teste Souza')]),
      fam('f2', '15', '', '', [mor('c', 'Carla Teste')]),
    ];
    const r = comparar([
      casa('90', 'CASA 1', '0000.04.090', [['ANA PAULA TESTE'], ['BRUNO TESTE']]),
      casa('15', '', '', [['Carla Teste']]),
    ], app);
    expect(r.mudancas.filter((m) => m.tipo === 'casa')).toHaveLength(0);
    expect(resumo(r)).toContain('prontuario+:>0000.04.090');
    expect(resumo(r).some((x) => x.startsWith('endereco+:Rua das Acácias 90 CS 1>'))).toBe(true);
  });

  it('uma pessoa que se mudou para uma casa nova não puxa a casa antiga inteira', () => {
    const app = [fam('f1', '90', 'CS 1', '', [mor('a', 'Ana Teste'), mor('b', 'Bruno Teste'), mor('c', 'Caio Teste')])];
    const r = comparar([casa('95', '', '', [['Bruno Teste Lima']])], app);
    expect(r.mudancas.filter((m) => m.tipo === 'casa')).toHaveLength(1);
    // O Bruno leva a ficha dele (não vira uma pessoa nova repetida).
    const nova = r.mudancas.find((m) => m.tipo === 'casa');
    expect(nova?.tipo === 'casa' && nova.mover.map((x) => x.moradorId)).toEqual(['b']);
  });
});

describe('lê os moradores e vê quem se mudou, mesmo com casa repetida', () => {
  it('mesmo endereço com outra família: a família antiga sai (mudou-se) e a nova entra no mesmo cartão', () => {
    const app = [fam('f1', '40', '', '0000.04.020', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste')])];
    const r = comparar([casa('40', '', '0000.04.088', [['Caio Exemplo'], ['Duda Exemplo']])], app);
    expect(resumo(r)).toEqual(['prontuario+:0000.04.020>0000.04.088', 'pessoa+:Caio Exemplo', 'pessoa+:Duda Exemplo', 'mudou+:Ana Teste', 'mudou+:Bia Teste']);
    expect(r.mudancas.some((m) => m.tipo === 'casa' || m.tipo === 'tirar')).toBe(false);
    const saiu = r.mudancas.find((m) => m.tipo === 'mudou');
    expect(saiu?.tipo === 'mudou' && saiu.motivo).toContain('Caio Exemplo');
  });

  it('família que se dividiu: o cartão acompanha quem ficou junto e quem sumiu vem para conferir', () => {
    const app = [fam('f1', '40', '', '', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste')])];
    const r = comparar([casa('40', '', '', [['Duda Exemplo']]), casa('10', '', '', [['Ana Teste']], { rua: 'Ipês', ruaCurta: 'Ipês' })], app);
    expect(resumo(r)).toEqual(['endereco+:Rua das Acácias 40>Ipês 10', 'casa+:Acácias 40[Duda Exemplo]', 'mudou:Bia Teste']);
  });

  it('quem saiu do cadastro da casa no SBCD (já ligado ao SBCD) vem marcado; incluído só no app fica desmarcado', () => {
    const app = [fam('f1', '12', '', '0000.04.001', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste', { codSbcd: '55' }), mor('c', 'Caio Teste')])];
    const r = comparar([casa('12', '', '0000.04.001', [['Ana Teste']])], app);
    expect(resumo(r)).toEqual(['mudou+:Bia Teste', 'mudou:Caio Teste']);
    expect(r.iguais).toBe(0);
  });

  it('cartão repetido no mesmo endereço: lê os moradores, diz que a família saiu e junta no cartão da casa', () => {
    const app = [
      fam('f1', '40', '', '', [mor('a', 'Ana Teste')]),
      fam('f2', '40', '', '', [mor('c', 'Caio Exemplo')]),
    ];
    const r = comparar([casa('40', '', '', [['Caio Exemplo']])], app);
    expect(resumo(r)).toEqual(['juntar+:f1>f2[Ana Teste]']);
    const j = r.mudancas[0];
    expect(j.tipo === 'juntar' && j.motivo).toContain('Caio Exemplo');
    expect(r.iguais).toBe(0);
  });

  it('duas famílias de verdade no mesmo número continuam separadas', () => {
    const app = [fam('f1', '50', '', '', [mor('a', 'Ana Teste')])];
    const r = comparar([casa('50', '', '', [['Ana Teste']]), casa('50', '', '', [['Caio Exemplo']])], app);
    expect(resumo(r)).toEqual(['casa+:Acácias 50[Caio Exemplo]']);
  });

  it('quem tem óbito no arquivo não aparece também como mudou-se', () => {
    const app = [fam('f1', '12', '', '', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste', { nascimento: '1940-02-02', codSbcd: '9' })])];
    const r = comparar([casa('12', '', '', [['Ana Teste']])], app, { pendenciasCadastro: [{ tipo: 'óbito', nome: 'Bia Teste', nascimento: '02/02/1940' }] });
    expect(resumo(r)).toEqual(['obito:Bia Teste']);
  });
});

describe('cartão antigo repetido: junta no cartão atual da casa em vez da lixeira', () => {
  it('complemento só parecido vem desmarcado (o ACS confere)', () => {
    const app = [fam('f1', '40', 'FUNDO', '', [mor('a', 'Ana Teste')]), fam('f2', '40', 'FUNDOS', '', [mor('c', 'Caio Exemplo')])];
    const r = comparar([casa('40', 'FUNDOS', '', [['Caio Exemplo']])], app);
    expect(resumo(r)).toEqual(['juntar:f1>f2[Ana Teste]']);
  });

  it('quem do cartão antigo foi para outra casa da área muda de casa e não fica como "mudou-se"', () => {
    const app = [
      fam('f1', '40', '', '', [mor('a', 'Ana Teste'), mor('b', 'Bia Teste')]),
      fam('f2', '40', '', '', [mor('c', 'Caio Exemplo')]),
      { ...fam('f3', '10', '', '', [mor('z', 'Zeca Exemplo')]), rua: 'Rua dos Ipês' },
    ];
    const r = comparar([casa('40', '', '', [['Caio Exemplo']]), casa('10', '', '', [['Zeca Exemplo'], ['Bia Teste']], { rua: 'Ipês', ruaCurta: 'Ipês' })], app);
    expect(resumo(r)).toEqual(['pessoa+:Bia Teste<Rua das Acácias 40', 'juntar+:f1>f2[Ana Teste]']);
  });

  it('dois cartões antigos e a casa nova do SBCD: os dois juntam na casa nova (se ela for marcada)', () => {
    const app = [fam('f1', '40', '', '', [mor('a', 'Ana Teste')]), fam('f2', '40', '', '', [mor('b', 'Beto Teste')])];
    const r = comparar([casa('40', '', '', [['Caio Exemplo']])], app);
    const nova = r.mudancas.find((m) => m.tipo === 'casa');
    const idNova = nova?.tipo === 'casa' ? nova.familia.id : '?';
    expect(resumo(r)).toEqual(['casa+:Acácias 40[Caio Exemplo]', `juntar+:f1>${idNova}[Ana Teste]*`, `juntar+:f2>${idNova}[Beto Teste]*`]);
    const j = r.mudancas.find((m) => m.tipo === 'juntar');
    expect(j?.tipo === 'juntar' && j.casaNova).toBe(nova?.id);
  });

  it('duas casas no SBCD no mesmo número: não dá para saber qual é, fica para tirar', () => {
    const app = [fam('f1', '50', '', '', [mor('a', 'Ana Teste')]), fam('f2', '50', '', '', [mor('c', 'Caio Exemplo')]), fam('f3', '50', '', '', [mor('b', 'Beto Teste')])];
    const r = comparar([casa('50', '', '', [['Caio Exemplo']]), casa('50', '', '', [['Duda Exemplo']])], app);
    expect(resumo(r).map((x) => x.split(' no SBCD')[0])).toEqual(['casa+:Acácias 50[Duda Exemplo]', 'tirar:Rua das Acácias 50', 'tirar:Rua das Acácias 50']);
  });

  it('casa de outra micro não é juntada', () => {
    const app = [fam('f1', '73', 'FUNDOS', '', [mor('a', 'Ana Teste')]), fam('f2', '73', 'FUNDOS', '', [mor('c', 'Caio Exemplo')])];
    const r = comparar([casa('73', 'FUNDOS', '', [['Caio Exemplo']])], app, {
      casasNaRuaDeOutraMicro: [{ rua: 'Rua das Acácias', casa: '73 FUNDOS', microArea: '01', motivo: 'cadastro em outra micro' }],
    });
    expect(resumo(r)).toEqual(['tirar:Rua das Acácias 73 FUNDOS no SBCD: cadastro em outra micro']);
  });
});
