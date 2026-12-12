// "Ditar o dia inteiro": um texto só com várias casas ("Rua das Flores 10: … número 12: …") separado por casa.
// Cada pedaço é lido como o ditado da Nova VD (quem estava, sinais, anotações, orientações). Funções "puras":
// nada é salvo aqui; a tela mostra as casas para o ACS conferir.
import { escapar, semAcento } from './anotacoes';
import { sugerirDesfecho } from './desfecho';
import { lerDitado, type LeituraDoDitado } from './ditado-vd';
import { gerarRelato, juntarNomes } from './relato';
import type { Familia, Visita } from './tipos';

export interface CasaDoDia {
  familia: Familia;
  /** O que foi dito desta casa (sem o endereço). */
  texto: string;
  leitura: LeituraDoDitado;
}

export interface DiaSeparado {
  casas: CasaDoDia[];
  /** Pedaços com endereço que não bateu com uma casa só (ou nenhuma). */
  semCasa: string[];
}

const PREFIXOS = /^(?:rua|r|avenida|av|travessa|tv|trav|alameda|al|estrada|est|viela|praca|beco|vila|servidao|ladeira)\.?\s+/;
const ARTIGOS = /^(?:d[aeo]s?\s+)+/;

/** "Rua das Acácias" → "acacias" (o que se fala da rua). */
function nucleoDaRua(rua: string): string {
  return semAcento(rua).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().replace(PREFIXOS, '').replace(ARTIGOS, '').trim();
}

const numCasa = (n: string) => semAcento(n).replace(/\s+/g, '').replace(/^0+(?=\d)/, '');

interface Marca {
  i: number;
  fim: number;
  /** Núcleo da rua dita; vazio quando só disse o número ("número 12"): vale a rua de antes. */
  rua: string;
  numero: string;
}

const NUMERO = String.raw`(\d{1,5}[a-z]?)(?![a-z0-9/])`;

/** Onde começa cada casa no texto: "Acácias 90", "rua das flores, nº 10", "número 12". */
function marcas(baixo: string, ruas: string[]): Marca[] {
  const lista: Marca[] = [];
  for (const rua of ruas) {
    const re = new RegExp(String.raw`(^|[^a-z0-9])(${rua.split(' ').map(escapar).join(String.raw`\s+`)})[\s,:-]*(?:(?:numero|n[o.º°]{1,2})\s*)?${NUMERO}`, 'g');
    for (const x of baixo.matchAll(re)) lista.push({ i: (x.index ?? 0) + x[1].length, fim: (x.index ?? 0) + x[0].length, rua, numero: x[3] });
  }
  for (const x of baixo.matchAll(new RegExp(String.raw`(^|[^a-z0-9])(?:numero|n[º°])\s*${NUMERO}`, 'g'))) {
    lista.push({ i: (x.index ?? 0) + x[1].length, fim: (x.index ?? 0) + x[0].length, rua: '', numero: x[2] });
  }
  // Fica a marca mais longa onde duas se cruzam (a com a rua ganha do "número 12" de dentro dela).
  lista.sort((a, b) => a.i - b.i || b.fim - a.fim);
  const r: Marca[] = [];
  for (const m of lista) if (!r.length || m.i >= r[r.length - 1].fim) r.push(m);
  return r;
}

/** Junta pedaços: tira pontuação solta das pontas. */
const aparar = (t: string) => t.replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '').trim();

/**
 * Separa o texto do dia por casa. A casa é achada pela rua e número falados ("Acácias 90"); depois dá para
 * dizer só "número 92" para a próxima casa da mesma rua. Se o número tem mais de uma casa, desempata pelo
 * complemento falado logo depois ("casa 2", "fundos").
 */
export function separarDia(texto: string, familias: Familia[]): DiaSeparado {
  const baixo = semAcento(texto);
  const porRua = new Map<string, Familia[]>();
  for (const f of familias) {
    const n = nucleoDaRua(f.rua);
    if (n.length < 4 || !f.numero?.trim()) continue;
    porRua.set(n, [...(porRua.get(n) ?? []), f]);
  }
  const ms = marcas(baixo, [...porRua.keys()].sort((a, b) => b.length - a.length));
  const casas: CasaDoDia[] = [];
  const semCasa: string[] = [];
  const textos = new Map<string, { familia: Familia; partes: string[] }>();
  let ruaAtual = '';
  ms.forEach((m, k) => {
    const rua = m.rua || ruaAtual;
    const pedaco = texto.slice(m.fim, ms[k + 1]?.i ?? texto.length);
    const inteiro = aparar(texto.slice(m.i, ms[k + 1]?.i ?? texto.length));
    if (!rua) {
      if (aparar(pedaco)) semCasa.push(inteiro);
      return;
    }
    ruaAtual = rua;
    let achadas = (porRua.get(rua) ?? []).filter((f) => numCasa(f.numero) === numCasa(m.numero));
    if (achadas.length > 1) {
      const depois = ` ${semAcento(pedaco).slice(0, 40).replace(/[^a-z0-9 ]/g, ' ')} `;
      const comComp = achadas.filter((f) => f.complemento?.trim() && depois.includes(` ${semAcento(f.complemento).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()} `));
      achadas = comComp.length === 1 ? comComp : achadas;
    }
    if (achadas.length !== 1) {
      semCasa.push(inteiro);
      return;
    }
    const f = achadas[0];
    let fala = aparar(pedaco);
    // Tira o complemento falado logo depois do número ("casa 2: …").
    const comp = f.complemento?.trim();
    if (comp && semAcento(fala).startsWith(semAcento(comp))) fala = aparar(fala.slice(comp.length));
    if (!fala) return;
    const ja = textos.get(f.id);
    if (ja) ja.partes.push(fala);
    else textos.set(f.id, { familia: f, partes: [fala] });
  });
  // O que veio antes da primeira casa ("hoje fiz a rua das flores") não é de casa nenhuma; só avisa se for longo.
  const antes = aparar(texto.slice(0, ms[0]?.i ?? texto.length));
  if (antes.replace(/[^a-zA-ZÀ-ú]/g, '').length >= 25) semCasa.unshift(antes);
  for (const { familia, partes } of textos.values()) {
    const t = partes.join(' ');
    casas.push({ familia, texto: t, leitura: lerDitado(t, familia) });
  }
  return { casas, semCasa };
}

export interface OpcoesVisitaDoDia {
  data: string;
  motivo: string;
  /** Motivo padrão (não entra no relato). */
  motivoPadrao: string;
  contador: number;
  nomeCompleto?: boolean;
  /** VD anterior da casa nos 30 dias antes (continuidade do relato). */
  anterior?: { data: string; desfecho: Visita['desfecho'] };
}

/** A VD pronta para a fila, com o relato montado como na Nova VD. */
export function visitaDaCasa(c: CasaDoDia, o: OpcoesVisitaDoDia): Omit<Visita, 'id'> {
  const l = c.leitura;
  const ativos = c.familia.moradores.filter((m) => m.situacao === 'mora');
  const presentes = ativos.filter((m) => l.presentes.includes(m.id));
  // Falou da família sem citar ninguém: alguém atendeu e respondeu por todos.
  const conversou = l.desfecho === 'realizada' && !presentes.length;
  const desfecho =
    l.desfecho === 'realizada'
      ? sugerirDesfecho({ totalMoradores: ativos.length, presentes: presentes.length, conversouComFamilia: conversou, recusou: false })
      : l.desfecho;
  const atendida = desfecho === 'realizada' || desfecho === 'ausente_realizada';
  const sinais = atendida ? Object.fromEntries(Object.entries(l.sinais).filter(([id]) => l.presentes.includes(id))) : {};
  const anotacoes = atendida ? l.anotacoes : {};
  const orientacoes = atendida ? juntarNomes(l.temas) : '';
  const relato = gerarRelato({
    desfecho,
    presentes: atendida ? presentes : [],
    ausentes: ativos.filter((m) => !atendida || !l.presentes.includes(m.id)),
    conversouComFamilia: conversou,
    sinais,
    orientacoes,
    compartilhadaCom: '',
    motivo: o.motivo === o.motivoPadrao ? '' : o.motivo,
    observacao: l.observacao,
    anotacoes,
    anterior: o.anterior,
    nomeCompleto: o.nomeCompleto,
    contador: o.contador,
  });
  return {
    familiaId: c.familia.id,
    data: o.data,
    presentes: atendida ? presentes.map((m) => m.id) : [],
    conversouComFamilia: conversou,
    desfecho,
    motivo: o.motivo,
    compartilhadaCom: '',
    sinais,
    orientacoes,
    relato,
    lancadaNoFast: false,
    revisitasFeitas: [],
    observacao: l.observacao,
    ...(Object.keys(anotacoes).length ? { anotacoes } : {}),
  };
}

/** Uma linha para a lista: quem estava, sinais e orientações (ou ninguém em casa / recusa). */
export function resumoDaCasa(c: CasaDoDia): string {
  const l = c.leitura;
  if (l.desfecho === 'ausencia_completa') return 'Ninguém em casa';
  if (l.desfecho === 'recusa') return 'Recusou a visita';
  const nome = (id: string) => c.familia.moradores.find((m) => m.id === id)?.nome.split(' ')[0] ?? '';
  const partes: string[] = [];
  partes.push(l.presentes.length ? `Estavam: ${juntarNomes(l.presentes.map(nome))}` : 'Conversou com a família');
  for (const [id, s] of Object.entries(l.sinais)) {
    const v = [s.pa && `P.A. ${s.pa}`, s.glicemia && `glicemia ${s.glicemia}`, s.temperatura && `temp. ${s.temperatura}`, s.peso && `peso ${s.peso}`, s.altura && `altura ${s.altura}`].filter(Boolean);
    if (v.length) partes.push(`${nome(id)}: ${v.join(', ')}`);
  }
  if (l.temas.length) partes.push(`orientações: ${l.temas.join(', ')}`);
  return partes.join(' · ');
}
