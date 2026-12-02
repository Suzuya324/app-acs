import { describe, expect, it } from 'vitest';
import { planoDoMes } from './plano-mes';
import type { Familia, Visita } from './tipos';

// Só dados inventados.
const fam = (id: string, rua: string, numero: string, complemento = ''): Familia => ({
  id, rua, numero, complemento, bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: '', moradores: [{ id: `${id}-a`, nome: 'Pessoa Teste', sexo: 'F', nascimento: '', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '' }],
});
const vd = (familiaId: string, data: string, desfecho: Visita['desfecho']): Visita => ({
  id: `${familiaId}-${data}`, familiaId, data, presentes: [], conversouComFamilia: true, desfecho, motivo: 'Outros',
  compartilhadaCom: '', sinais: {}, orientacoes: '', relato: '', lancadaNoFast: false,
});
const periodo = { inicio: '2026-12-01', fim: '2026-12-31', rotulo: 'dezembro' };

describe('plano do mês', () => {
  // Rua Alfa: 1..7, com o 4 tendo 3 famílias; Rua Beta: 2 casas.
  const familias = [
    fam('a1', 'Rua Alfa', '1'), fam('a2', 'Rua Alfa', '2'), fam('a3', 'Rua Alfa', '3'),
    fam('a4', 'Rua Alfa', '4'), fam('a4b', 'Rua Alfa', '4', 'CS 1'), fam('a4c', 'Rua Alfa', '4', 'CS 2'),
    fam('a5', 'Rua Alfa', '5'), fam('a6', 'Rua Alfa', '6'), fam('a7', 'Rua Alfa', '7'),
    fam('b1', 'Rua Beta', '10'), fam('b2', 'Rua Beta', '12'),
  ];
  const nivel = (f: Familia) => (f.id === 'a6' || f.id === 'b2' ? 'A' : 'C') as 'A' | 'C';

  it('corta cada rua em trechos sem separar casas do mesmo número', () => {
    const p = planoDoMes(familias, [], periodo, ['Rua Alfa', 'Rua Beta'], nivel, 10, 3);
    expect(p.trechos.map((t) => `${t.rua}|${t.faixa}|${t.casas.length}`)).toEqual([
      'Rua Alfa|1 a 3|3',
      'Rua Alfa|4|3',
      'Rua Alfa|5 a 7|3',
      'Rua Beta|10 a 12|2',
    ]);
    expect(p.trechos.map((t) => t.numero)).toEqual([1, 2, 3, 4]);
  });

  it('sobra pequena junta com o trecho anterior', () => {
    const p = planoDoMes(familias.slice(0, 7), [], periodo, [], nivel, 10, 3);
    // 7 casas da Rua Alfa: 1-3, 4 (3 famílias), e o 5 sozinho junta no trecho do 4.
    expect(p.trechos.map((t) => t.faixa)).toEqual(['1 a 3', '4 a 5']);
  });

  it('conta feitas, faltam e prioridade A; sugere o primeiro trecho com casa faltando', () => {
    const visitas = [vd('a1', '2026-12-02', 'realizada'), vd('a2', '2026-12-02', 'ausente_realizada'), vd('a3', '2026-12-02', 'realizada'), vd('a5', '2026-12-03', 'ausencia_completa')];
    const p = planoDoMes(familias, visitas, periodo, ['Rua Alfa', 'Rua Beta'], nivel, 4, 3);
    expect(p.totalCasas).toBe(11);
    expect(p.totalFeitas).toBe(3);
    expect(p.totalFaltam).toBe(8);
    expect(p.porDia).toBe(2);
    expect(p.trechos[0].faltam).toBe(0);
    expect(p.trechos[2].faltamA).toBe(1);
    expect(p.hoje?.numero).toBe(2);
    expect(p.trechos[2].casas.find((c) => c.familia.id === 'a5')?.tentativa?.desfecho).toBe('ausencia_completa');
  });

  it('sem dias de campo não divide por zero; sem casas faltando, nada para hoje', () => {
    const tudo = familias.map((f) => vd(f.id, '2026-12-02', 'realizada'));
    const p = planoDoMes(familias, tudo, periodo, [], nivel, 0);
    expect(p.porDia).toBe(0);
    expect(p.hoje).toBeNull();
    expect(planoDoMes(familias, [], periodo, [], nivel, 0).porDia).toBe(11);
  });
});
