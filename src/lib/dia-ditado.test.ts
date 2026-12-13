import { describe, expect, it } from 'vitest';
import { resumoDaCasa, separarDia, visitaDaCasa } from './dia-ditado';
import type { Familia, Morador } from './tipos';

// Dados fictícios.
const mor = (id: string, nome: string): Morador => ({
  id, nome, sexo: 'F', nascimento: '1960-01-01', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '',
});
const casa = (id: string, rua: string, numero: string, moradores: Morador[], complemento = ''): Familia => ({
  id, rua, numero, complemento, bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: moradores[0].id, moradores,
});
const f10 = casa('f10', 'Rua das Flores', '10', [mor('a', 'Ana Teste'), mor('b', 'Beto Teste')]);
const f12 = casa('f12', 'Rua das Flores', '12', [mor('c', 'Clara Teste')]);
const f5 = casa('f5', 'Travessa Ipê Roxo', '5', [mor('d', 'Dora Teste')]);
const f7a = casa('f7a', 'Rua das Flores', '7', [mor('e', 'Edu Teste')], 'casa 1');
const f7b = casa('f7b', 'Rua das Flores', '7', [mor('g', 'Gil Teste')], 'casa 2');
const todas = [f10, f12, f5, f7a, f7b];

describe('ditar o dia inteiro', () => {
  it('separa por rua e número, e "número" sozinho fica na mesma rua', () => {
    const d = separarDia('Flores 10: Ana pressão 13 por 8, orientei sobre a dengue. Número 12, casa fechada. Ipê Roxo 5 Dora dextro 110.', todas);
    expect(d.semCasa).toEqual([]);
    expect(d.casas.map((c) => c.familia.id)).toEqual(['f10', 'f12', 'f5']);
    expect(d.casas[0].leitura.presentes).toEqual(['a']);
    expect(d.casas[0].leitura.sinais.a).toEqual({ pa: '130/80' });
    expect(d.casas[1].leitura.desfecho).toBe('ausencia_completa');
    expect(d.casas[2].leitura.sinais.d).toEqual({ glicemia: '110' });
  });
  it('com o mesmo número, desempata pelo complemento falado', () => {
    const d = separarDia('Rua das Flores, nº 7 casa 2: Gil bem.', todas);
    expect(d.casas.map((c) => c.familia.id)).toEqual(['f7b']);
    expect(d.casas[0].texto).toBe('Gil bem.');
  });
  it('número que não bate com uma casa só vai para conferir', () => {
    const d = separarDia('Flores 7 sem novidade. Flores 99 família bem.', todas);
    expect(d.casas).toEqual([]);
    expect(d.semCasa).toHaveLength(2);
  });
  it('"número" sem rua antes não é casa', () => {
    expect(separarDia('Número 12 família bem.', todas).casas).toEqual([]);
  });
  it('monta a VD com o relato, como na Nova VD', () => {
    const [c] = separarDia('Flores 10 Ana pressão 13 por 8. Orientei sobre dengue.', todas).casas;
    const v = visitaDaCasa(c, { data: '2026-12-12', motivo: 'Outros', motivoPadrao: 'Outros', contador: 0 });
    expect(v.desfecho).toBe('ausente_realizada');
    expect(v.presentes).toEqual(['a']);
    expect(v.sinais).toEqual({ a: { pa: '130/80' } });
    expect(v.orientacoes).toBe('dengue');
    expect(v.relato).toContain('130x80');
    expect(v.relato).not.toContain('13 por 8');
    expect(v.lancadaNoFast).toBe(false);
    expect(resumoDaCasa(c)).toContain('P.A. 130/80');
  });
  it('família sem nomes citados: conversou com a família', () => {
    const [c] = separarDia('Flores 12 família bem, sem queixas.', todas).casas;
    const v = visitaDaCasa(c, { data: '2026-12-12', motivo: 'Outros', motivoPadrao: 'Outros', contador: 0 });
    expect(v.desfecho).toBe('realizada');
    expect(v.conversouComFamilia).toBe(true);
  });
});
