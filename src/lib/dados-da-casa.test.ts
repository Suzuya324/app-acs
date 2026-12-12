import { describe, expect, it } from 'vitest';
import { sugestoesDaCasa, telefoneDaFrase } from './dados-da-casa';
import { OBS_RASCUNHO } from './anotacoes';
import type { Familia, Visita } from './tipos';

// Tudo inventado.
const casa = (extra: Partial<Familia> = {}): Familia => ({
  id: 'f', rua: 'Rua das Acácias', numero: '90', complemento: '', bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: 'a',
  moradores: [{ id: 'a', nome: 'Ana Teste', sexo: 'F', nascimento: '1960-01-01', situacao: 'mora', situacaoDesde: '2020-01-01', grupos: [], obs: '' }],
  ...extra,
});
let n = 0;
const vd = (data: string, texto: string, extra: Partial<Visita> = {}): Visita => ({
  id: `v${n++}`, familiaId: 'f', data, presentes: [], conversouComFamilia: true, desfecho: 'realizada', motivo: 'Outros', compartilhadaCom: '',
  sinais: {}, orientacoes: '', relato: '', lancadaNoFast: false, observacao: texto, ...extra,
});
const HOJE = '2026-12-12';
const textos = (f: Familia, vs: Visita[]) => sugestoesDaCasa([f], vs, [], HOJE).map((s) => s.texto);

describe('telefone escrito no texto', () => {
  it('acha e arruma o número quando a frase fala de telefone', () => {
    expect(telefoneDaFrase('Novo telefone da Ana: 21 99876-5432.')).toBe('(21) 99876-5432');
    expect(telefoneDaFrase('Whats 21998765432')).toBe('(21) 99876-5432');
    expect(telefoneDaFrase('Celular 99876-5432')).toBe('99876-5432');
    expect(telefoneDaFrase('Tel. fixo (21) 3333-4444')).toBe('(21) 3333-4444');
  });
  it('sem palavra de telefone, datas, P.A. e prontuário não viram telefone', () => {
    expect(telefoneDaFrase('Ana 21 99876-5432')).toBe('');
    expect(telefoneDaFrase('Contato em 10/12/2026, P.A. 130x80, prontuário 0000.04.015')).toBe('');
  });
  it('sugere anotar ou trocar; igual ao da ficha não sugere', () => {
    expect(textos(casa(), [vd('2026-12-01', 'Ana passou o celular 99876-5432.')])).toEqual(['Anotar o telefone da casa: 99876-5432']);
    expect(textos(casa({ telefone: '(21) 91111-2222' }), [vd('2026-12-01', 'Telefone novo: 21 99876-5432.')])[0]).toContain('Trocar o telefone da casa para (21) 99876-5432');
    expect(textos(casa({ telefone: '(21) 99876-5432' }), [vd('2026-12-01', 'Celular 99876-5432.')])).toEqual([]);
  });
  it('vale o número mais recente', () => {
    const r = textos(casa(), [vd('2026-10-01', 'Celular 91111-2222.'), vd('2026-12-01', 'Celular novo 99876-5432.')]);
    expect(r).toEqual(['Anotar o telefone da casa: 99876-5432']);
  });
});

describe('situação da casa', () => {
  it('casa vazia, comércio, demolida e em construção', () => {
    expect(textos(casa(), [vd('2026-12-01', 'A família toda se mudou, casa vazia.')])[0]).toContain('“Vazia”');
    expect(textos(casa(), [vd('2026-12-01', 'Imóvel virou comércio, agora é um bar.')])[0]).toContain('“Comércio”');
    expect(textos(casa(), [vd('2026-12-01', 'A casa foi demolida.')])[0]).toContain('“Demolida”');
    expect(textos(casa(), [vd('2026-12-01', 'Casa em construção.')])[0]).toContain('“Em construção”');
  });
  it('"casa fechada" é só ninguém em casa: não muda a situação', () => {
    expect(textos(casa(), [vd('2026-12-01', 'Casa fechada, ninguém atendeu.', { desfecho: 'ausencia_completa' })])).toEqual([]);
  });
  it('VD com gente depois do texto desfaz a dúvida; negação não conta', () => {
    expect(textos(casa(), [vd('2026-11-01', 'Casa vazia.'), vd('2026-12-01', 'Ana bem.')])).toEqual([]);
    expect(textos(casa(), [vd('2026-12-01', 'A família não se mudou, continua aqui.')])).toEqual([]);
  });
  it('casa vazia que voltou a ter gente', () => {
    expect(textos(casa({ situacaoCasa: 'vazia' }), [vd('2026-12-01', 'Uma família veio morar na casa.')])[0]).toContain('“Habitada”');
  });
});

describe('pessoa nova na casa', () => {
  it('bebê que nasceu ou alguém que veio morar: lembra de cadastrar', () => {
    expect(textos(casa(), [vd('2026-12-01', 'Ana contou que o neto nasceu semana passada.')])).toEqual(['Cadastrar pessoa nova na casa (o texto fala de bebê ou de alguém que veio morar)']);
    expect(textos(casa(), [vd('2026-12-01', 'A sobrinha veio morar com ela.')])).toHaveLength(1);
  });
  it('não lembra se já cadastrou alguém depois do texto, se o texto é antigo ou negado', () => {
    const comNovo = casa({ moradores: [...casa().moradores, { id: 'b', nome: 'Bebe Teste', sexo: 'M', nascimento: '2026-11-25', situacao: 'mora', situacaoDesde: '2026-12-05', grupos: [], obs: '' }] });
    expect(textos(comNovo, [vd('2026-12-01', 'O neto nasceu.')])).toEqual([]);
    expect(textos(casa(), [vd('2026-03-01', 'O neto nasceu.')])).toEqual([]);
    expect(textos(casa(), [vd('2026-12-01', 'O bebê ainda não nasceu.')])).toEqual([]);
  });
  it('lê também o relato dos rascunhos trazidos de arquivo', () => {
    expect(textos(casa(), [vd('2026-12-01', OBS_RASCUNHO, { relato: 'Celular da família 99876-5432.' })])).toEqual(['Anotar o telefone da casa: 99876-5432']);
  });
  it('"Não é" esconde a sugestão', () => {
    const [s] = sugestoesDaCasa([casa()], [vd('2026-12-01', 'Celular 99876-5432.')], [], HOJE);
    expect(sugestoesDaCasa([casa()], [vd('2026-12-01', 'Celular 99876-5432.')], [], HOJE, [s.chave])).toEqual([]);
  });
});
