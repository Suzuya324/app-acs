import { describe, expect, it } from 'vitest';
import { casasDoMes } from './casas-do-mes';
import { calcularPainel } from './meta';
import type { Familia, Visita } from './tipos';

// Só dados inventados.
const fam = (id: string, rua: string, numero: string, extra: Partial<Familia> = {}): Familia => ({
  id, rua, numero, complemento: '', bairro: '', colmeia: '', prontuario: '', situacaoCasa: 'habitada', obs: '',
  responsavelId: '', moradores: [{ id: `${id}-a`, nome: 'Pessoa Teste', sexo: 'F', nascimento: '', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '' }],
  ...extra,
});
const vd = (familiaId: string, data: string, desfecho: Visita['desfecho']): Visita => ({
  id: `${familiaId}-${data}-${desfecho}`, familiaId, data, presentes: [], conversouComFamilia: true, desfecho, motivo: 'Outros',
  compartilhadaCom: '', sinais: {}, orientacoes: '', relato: '', lancadaNoFast: false,
});
const periodo = { inicio: '2026-11-01', fim: '2026-11-30', rotulo: 'novembro' };

describe('casas do mês', () => {
  const familias = [
    fam('1', 'Rua Alfa', '10'),
    fam('2', 'Rua Alfa', '2'),
    fam('3', 'Rua Alfa', '30'),
    fam('4', 'Rua Beta', '5'),
    fam('5', 'Rua Beta', '7', { situacaoCasa: 'vazia' }),
    fam('6', 'Rua Beta', '9'),
  ];

  it('separa visitadas e que faltam, por rua, na ordem dos números', () => {
    const visitas = [vd('1', '2026-11-03', 'realizada'), vd('3', '2026-11-04', 'ausente_realizada')];
    const r = casasDoMes(familias, visitas, periodo);
    expect(r.ruas.map((x) => x.rua)).toEqual(['Rua Alfa', 'Rua Beta']);
    expect(r.ruas[0].visitadas.map((c) => c.familia.id)).toEqual(['1', '3']);
    expect(r.ruas[0].faltam.map((c) => c.familia.id)).toEqual(['2']);
    expect(r.ruas[1].faltam.map((c) => c.familia.id)).toEqual(['4', '6']);
  });

  it('ausência completa e recusa não contam: a casa continua faltando, com a tentativa anotada', () => {
    const visitas = [vd('2', '2026-11-05', 'ausencia_completa'), vd('4', '2026-11-06', 'recusa')];
    const r = casasDoMes(familias, visitas, periodo);
    const faltam = r.ruas.flatMap((x) => x.faltam);
    expect(faltam.find((c) => c.familia.id === '2')?.tentativa).toEqual({ data: '2026-11-05', desfecho: 'ausencia_completa' });
    expect(faltam.find((c) => c.familia.id === '4')?.tentativa).toEqual({ data: '2026-11-06', desfecho: 'recusa' });
    expect(r.totalVisitadas).toBe(0);
  });

  it('visita de outro mês não conta; casa vazia/fechada fica de fora', () => {
    const visitas = [vd('1', '2026-10-20', 'realizada')];
    const r = casasDoMes(familias, visitas, periodo);
    expect(r.totalVisitadas).toBe(0);
    expect(r.totalFaltam).toBe(5);
    expect(r.ruas.flatMap((x) => x.faltam).some((c) => c.familia.id === '5')).toBe(false);
  });

  it('depois de uma ausência, a visita que conta tira a casa da lista de faltantes', () => {
    const visitas = [vd('2', '2026-11-05', 'ausencia_completa'), vd('2', '2026-11-12', 'realizada')];
    const r = casasDoMes(familias, visitas, periodo);
    const c = r.ruas[0].visitadas.find((x) => x.familia.id === '2');
    expect(c?.dataVisita).toBe('2026-11-12');
    expect(r.ruas[0].faltam.some((x) => x.familia.id === '2')).toBe(false);
  });

  it('bate com a meta: o total de faltantes é o mesmo do painel', () => {
    const visitas = [vd('1', '2026-11-03', 'realizada'), vd('2', '2026-11-04', 'ausencia_completa'), vd('4', '2026-11-04', 'ausente_realizada')];
    const r = casasDoMes(familias, visitas, periodo);
    const painel = calcularPainel(familias, visitas, '2026-11-10', 200);
    expect(r.totalFaltam).toBe(painel.naoVisitadas.length);
    expect(r.totalVisitadas).toBe(painel.familiasVisitadas);
  });
});
