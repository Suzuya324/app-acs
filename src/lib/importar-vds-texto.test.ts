import { describe, expect, it } from 'vitest';
import { desfechoDaLinha, desfechoDoRelato, lerVdsDoTexto, rascunhoDaLinha, temasDoRelato } from './importar-vds-texto';
import type { Familia, Visita } from './tipos';

// Tudo inventado.
const fam = (id: string, rua: string, numero: string, prontuario: string, nomes: string[], complemento = ''): Familia => ({
  id, rua, numero, complemento, bairro: '', colmeia: '', prontuario, situacaoCasa: 'habitada', obs: '', responsavelId: `${id}-0`,
  moradores: nomes.map((nome, i) => ({ id: `${id}-${i}`, nome, sexo: 'F', nascimento: '1950-03-10', situacao: 'mora', situacaoDesde: '', grupos: [], obs: '' })),
});
const casas = [
  fam('a', 'Rua das Acácias', '90', '0000.04.015', ['JOANA TESTE SILVA', 'PEDRO TESTE SILVA']),
  fam('b', 'Rua das Acácias', '30', '0000.04.020', ['RITA FICTICIA GOMES']),
  fam('c', 'Rua dos Ipês Amarelos', '310', '', ['CAIO EXEMPLO ROCHA']),
  fam('d', 'Rua dos Ipês Amarelos', '45', '', ['DUDA TESTE LIMA'], 'Apto 1'),
  fam('e', 'Rua dos Ipês Amarelos', '45', '', ['EDU TESTE LIMA'], 'Apto 2'),
];
const MOTIVOS = ['Outros', 'Visita periódica', 'Busca ativa'];
const ler = (t: string, vs: Visita[] = []) => lerVdsDoTexto(t, casas, vs, MOTIVOS, 'Outros');

describe('trazer VDs de texto colado (ex.: administração do SBCD)', () => {
  it('uma VD por linha: data, prontuário, desfecho, motivo e quem estava', () => {
    const r = ler([
      'Data\tProntuário\tCidadão\tDesfecho\tMotivo',
      '03/11/2026\t0000.04.015\tJOANA TESTE SILVA\tVisita realizada\tVisita periódica',
      '04/11/2026\t0000.04.020\tRITA FICTICIA GOMES\tAusência da família completa',
      '05/11/26 RUA DOS IPES AMARELOS, 310 CAIO EXEMPLO ROCHA recusou',
    ].join('\n'));
    expect(r.novas.map((v) => `${v.data} ${v.familia.id} ${v.desfecho} ${v.motivo} [${v.presentes.join(',')}]`)).toEqual([
      '2026-11-03 a realizada Visita periódica [a-0]',
      '2026-11-04 b ausencia_completa Outros []',
      '2026-11-05 c recusa Outros []',
    ]);
    expect(r.naoReconhecidas).toEqual([]);
  });

  it('lista por dia: a data numa linha e as casas embaixo; endereço com complemento', () => {
    const r = ler(['12/11/2026 - quinta-feira', 'Ipês Amarelos, 45 Apto 2 - EDU TESTE LIMA', 'Rua das Acácias, 30', '', 'Data: 13/11/2026', 'JOANA TESTE SILVA ausente realizada'].join('\n'));
    expect(r.novas.map((v) => `${v.data} ${v.familia.id} ${v.desfecho}`)).toEqual(['2026-11-12 e realizada', '2026-11-12 b realizada', '2026-11-13 a ausente_realizada']);
    // Linha embaixo de uma data, sem casa reconhecida: aparece para conferir.
    expect(ler('12/11/2026\nRua inventada, 7 FULANO').naoReconhecidas).toEqual(['Rua inventada, 7 FULANO']);
  });

  it('a data de nascimento junto não confunde: vale a data mais recente', () => {
    const r = ler('JOANA TESTE SILVA 10/03/1950 0000.04.015 visita em 20/11/2026');
    expect(r.novas.map((v) => v.data)).toEqual(['2026-11-20']);
  });

  it('não repete: o que já está no app e o que aparece duas vezes no texto', () => {
    const ja: Visita = { id: 'v1', familiaId: 'a', data: '2026-11-03', presentes: [], conversouComFamilia: true, desfecho: 'realizada', motivo: 'Outros', compartilhadaCom: '', sinais: {}, orientacoes: '', relato: '', lancadaNoFast: false };
    const r = ler('03/11/2026 0000.04.015 JOANA\n03/11/2026 0000.04.015 JOANA\n04/11/2026 0000.04.015 JOANA', [ja]);
    expect(r.jaEstavam.map((x) => x.visita.id)).toEqual(['v1']);
    expect(r.repetidasNoTexto).toBe(1);
    expect(r.novas.map((v) => v.data)).toEqual(['2026-11-04']);
  });

  it('casa que não reconhece aparece para conferir; número da casa ambíguo não chuta', () => {
    const r = ler('05/11/2026 FULANO QUE NAO EXISTE rua inventada 1\n06/11/2026 Ipês Amarelos, 45');
    expect(r.novas).toEqual([]);
    expect(r.naoReconhecidas).toHaveLength(2);
  });

  it('desfechos escritos', () => {
    expect(desfechoDaLinha('Visita realizada')).toBe('realizada');
    expect(desfechoDaLinha('AUSENTE REALIZADA')).toBe('ausente_realizada');
    expect(desfechoDaLinha('Ausência da família completa')).toBe('ausencia_completa');
    expect(desfechoDaLinha('ninguém em casa')).toBe('ausencia_completa');
    expect(desfechoDaLinha('Recusa')).toBe('recusa');
  });
});

describe('rascunhos com relato pronto (data | dom código | casa | relato)', () => {
  const comCod = casas.map((c, i) => ({ ...c, codSbcd: String(1000 + i) }));
  const relato = 'Realizada ação rápida de combate à dengue. Moradores orientados. Sem intercorrências.';
  it('acha a casa pelo código do SBCD e guarda o relato (complemento igual não confunde)', () => {
    const r = lerVdsDoTexto([`10/12/2026 | dom 1003 | Ipês 45 Apto 1 | ${relato}`, `10/12/2026 | dom 1004 | Ipês 45 Apto 2 | ${relato}`].join('\n'), comCod, [], MOTIVOS, 'Outros');
    expect(r.novas.map((v) => `${v.familia.id} ${v.data} ${v.desfecho} ${v.relato === relato}`)).toEqual(['d 2026-12-10 realizada true', 'e 2026-12-10 realizada true']);
    expect(r.naoReconhecidas).toEqual([]);
  });
  it('código que não existe no app aparece para conferir; mesma casa e dia não repete', () => {
    const l = `10/12/2026 | dom 1000 | Acácias 90 | ${relato}`;
    const r = lerVdsDoTexto([`10/12/2026 | dom 9999 | Casa fora | ${relato}`, l, l].join('\n'), comCod, [], MOTIVOS, 'Outros');
    expect(r.naoReconhecidas.length).toBe(1);
    expect(r.novas.length).toBe(1);
    expect(r.repetidasNoTexto).toBe(1);
  });
  it('linha comum (sem barra) não vira rascunho', () => {
    expect(rascunhoDaLinha('03/11/2026 0000.04.015 JOANA')).toBeNull();
  });
});

describe('rascunhos: o relato diz quem estava, o desfecho e as orientações', () => {
  const comCod = casas.map((c, i) => ({ ...c, codSbcd: String(1000 + i) }));
  const lerR = (t: string) => lerVdsDoTexto(t, comCod, [], MOTIVOS, 'Outros');
  it('marca como presente quem aparece pelo nome (e não quem estava ausente)', () => {
    const r = lerR('10/12/2026 | dom 1000 | Acácias 90 | Joana orientada sobre vacinas e consultas. Pedro ausente, no trabalho.');
    expect(r.novas[0].presentes).toEqual(['a-0']);
    expect(r.novas[0].desfecho).toBe('realizada');
    expect(r.novas[0].orientacoes).toBe('vacinas, consultas');
  });
  it('"ninguém em casa" e "recusou" viram ausência e recusa, sem presentes', () => {
    const r = lerR([
      '10/12/2026 | dom 1000 | Acácias 90 | Ninguém em casa, deixado aviso na porta. Joana passa amanhã.',
      '10/12/2026 | dom 1001 | Acácias 30 | Moradora recusou a visita, disse que não tem tempo.',
    ].join('\n'));
    expect(r.novas.map((v) => `${v.desfecho} [${v.presentes.join(',')}]`)).toEqual(['ausencia_completa []', 'recusa []']);
  });
  it('"filho ausente" não é ausência da família', () => {
    expect(desfechoDoRelato('Mãe orientada, filho ausente na hora da visita.')).toBe('realizada');
  });
  it('temas: dengue pelo foco ou água parada; nada quando não fala de tema', () => {
    expect(temasDoRelato('Realizada ação rápida de combate à dengue. Moradores orientados.')).toBe('dengue');
    expect(temasDoRelato('Verificado quintal sem água parada.')).toBe('dengue');
    expect(temasDoRelato('Família bem, sem queixas.')).toBe('');
  });
});
