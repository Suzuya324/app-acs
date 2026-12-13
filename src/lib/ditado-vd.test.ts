import { describe, expect, it } from 'vitest';
import { alturaDoTexto, glicemiaDoTexto, lerDitado, paDoTexto, pesoDoTexto, temperaturaDoTexto } from './ditado-vd';
import type { Familia, Morador } from './tipos';

// Dados fictícios.
const mor = (extra: Partial<Morador>): Morador => ({
  id: 'm', nome: 'Pessoa Teste', sexo: 'F', nascimento: '1960-01-01', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '', ...extra,
});
const casa = (moradores: Morador[]): Familia => ({
  id: 'f1', rua: 'Rua Teste', numero: '1', complemento: '', bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: moradores[0].id, moradores,
});
const ana = mor({ id: 'a', nome: 'Ana Teste' });
const beto = mor({ id: 'b', nome: 'Beto Teste', sexo: 'M' });
const caio = mor({ id: 'c', nome: 'Caio Teste', sexo: 'M', nascimento: '2015-01-01' });

describe('sinais vitais ditos', () => {
  it('P.A. em vários jeitos de falar', () => {
    expect(paDoTexto('pa 130x80')).toBe('130/80');
    expect(paDoTexto('P.A. 120/80')).toBe('120/80');
    expect(paDoTexto('pressão 13 por 8')).toBe('130/80');
    expect(paDoTexto('pressão arterial 140 por 90')).toBe('140/90');
    expect(paDoTexto('pressão alta')).toBeUndefined();
    expect(paDoTexto('pa 80x130')).toBeUndefined();
  });
  it('glicemia, temperatura, peso e altura', () => {
    expect(glicemiaDoTexto('dextro 98')).toBe('98');
    expect(glicemiaDoTexto('HGT de 145 em jejum')).toBe('145');
    expect(glicemiaDoTexto('glicemia alta')).toBeUndefined();
    expect(temperaturaDoTexto('febre de 38,5')).toBe('38,5');
    expect(temperaturaDoTexto('estava com 37.8 graus')).toBe('37,8');
    expect(temperaturaDoTexto('temperatura 12')).toBeUndefined();
    expect(pesoDoTexto('pesando 72,5')).toBe('72,5');
    expect(pesoDoTexto('está com 80 kg')).toBe('80');
    expect(alturaDoTexto('mede 1,65')).toBe('1,65');
    expect(alturaDoTexto('1.70 de altura')).toBe('1,70');
  });
});

describe('ditado que preenche a VD', () => {
  it('marca quem foi citado e separa o que é de cada um', () => {
    const f = casa([ana, beto, caio]);
    const l = lerDitado('Orientei sobre a dengue. Ana com pressão 13 por 8, tomando a losartana. Beto dextro 140, falta remédio. Caio na escola.', f);
    expect(l.presentes).toEqual(['a', 'b']);
    expect(l.sinais.a).toEqual({ pa: '130/80' });
    expect(l.sinais.b).toEqual({ glicemia: '140' });
    expect(l.anotacoes.a).toContain('losartana');
    expect(l.anotacoes.b).toContain('falta remédio');
    expect(l.anotacoes.a).not.toContain('Beto');
    expect(l.temas).toContain('dengue');
    expect(l.temas).toContain('medicações');
    expect(l.observacao).toBe('Caio na escola.');
    expect(l.anotacoes.a).toBe('Ana, tomando a losartana.');
    expect(l.anotacoes.b).toBe('Beto, falta remédio.');
    expect(l.desfecho).toBe('realizada');
  });
  it('quem mora sozinho fica com os sinais ditos sem nome', () => {
    const f = casa([ana]);
    const l = lerDitado('Pa 120x80, glicemia 110. Ana disse que está bem.', f);
    expect(l.presentes).toEqual(['a']);
    expect(l.sinais.a).toEqual({ pa: '120/80', glicemia: '110' });
  });
  it('com duas pessoas, sinais sem nome não vão para ninguém', () => {
    const l = lerDitado('Pa 120x80. Ana e Beto bem.', casa([ana, beto]));
    expect(l.sinais).toEqual({});
  });
  it('casa fechada e recusa', () => {
    const f = casa([ana, beto]);
    expect(lerDitado('Casa fechada, ninguém em casa.', f)).toMatchObject({ desfecho: 'ausencia_completa', presentes: [] });
    expect(lerDitado('Ana recusou a visita.', f)).toMatchObject({ desfecho: 'recusa', presentes: [] });
  });
  it('frases da casa depois do nome vão para a observação', () => {
    const l = lerDitado('Ana com tontura. Está sem dormir. Entreguei a guia do exame. Família bem.', casa([ana, beto]));
    expect(l.anotacoes.a).toBe('Ana com tontura. Está sem dormir.');
    expect(l.observacao).toBe('Entreguei a guia do exame. Família bem.');
  });
  it('quem só teve o sinal citado não ganha anotação vazia', () => {
    const l = lerDitado('Beto pa 120x80.', casa([ana, beto]));
    expect(l.sinais.b).toEqual({ pa: '120/80' });
    expect(l.anotacoes.b).toBeUndefined();
  });
  it('texto sem nome vira observação', () => {
    const l = lerDitado('Família bem, sem queixas.', casa([ana, beto]));
    expect(l.presentes).toEqual([]);
    expect(l.observacao).toBe('Família bem, sem queixas.');
  });
});
