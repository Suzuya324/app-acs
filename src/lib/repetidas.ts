// Casas repetidas: a mesma família aparece em dois (ou mais) cartões — por exemplo, depois de importar o
// cadastro de novo. Acha os cartões repetidos e junta tudo em um só, sem perder nada: moradores, VDs,
// casos, prioritários, histórico e o que mais apontar para o cartão que sai.
// Função "pura": recebe os dados e devolve os dados novos (fácil de testar).
import { normalizar } from './busca';
import { chaveComplemento, chaveNome } from './importar-sv';
import type { Dados } from './cofre';
import type { Familia, Morador, Visita } from './tipos';

export interface GrupoRepetido {
  /** id de cada grupo (o do cartão que fica). */
  id: string;
  rotulo: string;
  /** O cartão que fica (o que tem mais VDs e histórico). */
  manter: Familia;
  /** Os cartões que serão juntados nele. */
  juntar: Familia[];
  vds: Record<string, number>;
  /** Moradores que só existem nos cartões que saem (passam para o que fica). */
  moradoresNovos: string[];
  /** Número da casa diferente entre os cartões: o ACS confere antes (vem desmarcado). */
  conferir: boolean;
}

const ruaCurta = (r: string) =>
  normalizar(r)
    .replace(/^(rua|r\.?|avenida|av\.?|travessa|tv\.?)\s+/, '')
    .split(/\s+/)
    .filter((p) => p && !['de', 'da', 'do', 'das', 'dos'].includes(p))
    .join(' ');
/** "Morro do Livramento" e "Morro" valem como a mesma rua (um nome contém o outro). */
const mesmaRua = (a: string, b: string) => {
  const x = ruaCurta(a);
  const y = ruaCurta(b);
  return !!x && !!y && (x === y || x.startsWith(y) || y.startsWith(x));
};
/** Só o número da casa: "90 CS 1" → "90", "13A" → "13a", "0" e "S/N" → "s/n". */
const numeroBase = (n = '') => {
  const t = normalizar(n).replace(/\s/g, '');
  if (!t || /^s\/?n/.test(t) || /^0+$/.test(t)) return 's/n';
  const m = t.match(/^0*(\d+)([a-z](?![a-z]))?/);
  return m ? m[1] + (m[2] ?? '') : t;
};
const rotuloDe = (f: Familia) => `${f.rua.replace(/^(rua|r\.)\s+/i, '')} ${f.numero}${f.complemento ? ` ${f.complemento}` : ''}`;
export const rotuloCartao = rotuloDe;

const partesNome = (n: string) => chaveNome(n).split(' ').filter(Boolean);
const nascCombina = (a: Morador, b: Morador) => !a.nascimento || !b.nascimento || a.nascimento === b.nascimento;
function distancia(a: string, b: string): number {
  const linha = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let anterior = linha[0];
    linha[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = linha[j];
      linha[j] = Math.min(linha[j] + 1, linha[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = guardado;
    }
  }
  return linha[b.length];
}
/** Um nome contém o outro ("Luna Reis" e "Luna Reis Silva"), começando igual. */
const nomeContido = (a: Morador, b: Morador) => {
  const x = partesNome(a.nome);
  const y = partesNome(b.nome);
  if (!x.length || !y.length || x[0] !== y[0]) return false;
  const [curto, longo] = x.length <= y.length ? [x, y] : [y, x];
  return curto.length >= 2 && curto.every((p) => longo.includes(p));
};
const quaseIgual = (a: Morador, b: Morador) =>
  !!a.nascimento && a.nascimento === b.nascimento && partesNome(a.nome)[0] === partesNome(b.nome)[0] && distancia(chaveNome(a.nome), chaveNome(b.nome)) <= 3;

/** Regras de "é a mesma pessoa", da mais certa para a menos certa. */
const PASSOS_ENTRE_CARTOES: ((a: Morador, b: Morador) => boolean)[] = [
  (a, b) => !!a.codSbcd && a.codSbcd === b.codSbcd,
  (a, b) => (!a.codSbcd || !b.codSbcd) && chaveNome(a.nome) === chaveNome(b.nome) && nascCombina(a, b),
  (a, b) => (!a.codSbcd || !b.codSbcd) && nomeContido(a, b) && nascCombina(a, b),
  (a, b) => (!a.codSbcd || !b.codSbcd) && quaseIgual(a, b),
];
/** Dentro do mesmo cartão é mais rígido (mãe e filha podem ter nomes parecidos). */
const PASSOS_MESMO_CARTAO: ((a: Morador, b: Morador) => boolean)[] = [
  (a, b) => !!a.codSbcd && a.codSbcd === b.codSbcd,
  (a, b) => (!a.codSbcd || !b.codSbcd) && chaveNome(a.nome) === chaveNome(b.nome) && nascCombina(a, b),
  (a, b) => (!a.codSbcd || !b.codSbcd) && !!a.nascimento && a.nascimento === b.nascimento && (nomeContido(a, b) || quaseIgual(a, b)),
];

/** Quem de "vem" é quem de "fica" (cada pessoa usada uma vez só). */
function parear(fica: Morador[], vem: Morador[], passos = PASSOS_ENTRE_CARTOES): Map<Morador, Morador> {
  const par = new Map<Morador, Morador>();
  const usados = new Set<Morador>();
  for (const igual of passos) {
    for (const m of vem) {
      if (par.has(m)) continue;
      const x = fica.find((y) => !usados.has(y) && igual(y, m));
      if (x) {
        par.set(m, x);
        usados.add(x);
      }
    }
  }
  return par;
}

/** Quão parecidos são dois cartões: 0 = outra família; maior = mais certeza. E se precisa conferir. */
function parecenca(a: Familia, b: Familia): { nota: number; conferir: boolean } | null {
  // Os dois já ligados ao SBCD e com códigos diferentes: são casas diferentes no SBCD.
  if (a.codSbcd && b.codSbcd) return a.codSbcd === b.codSbcd ? { nota: 1000, conferir: false } : null;
  if (!mesmaRua(a.rua, b.rua)) return null;
  const comuns = parear(a.moradores, b.moradores).size;
  if (!comuns) return null;
  const menor = Math.min(a.moradores.length, b.moradores.length);
  const metade = comuns * 2 >= menor;
  const mesmoNumero = numeroBase(a.numero) === numeroBase(b.numero);
  const mesmoComp = chaveComplemento(a.complemento) === chaveComplemento(b.complemento);
  const nota = comuns * 10 + (mesmoNumero ? 100 : 0) + (mesmoComp ? 50 : 0);
  if (mesmoNumero && mesmoComp) return { nota, conferir: false };
  // Complemento escrito diferente ("CS 1" e "CASA 1"): certo quando as pessoas batem; com uma pessoa só em comum, o ACS confere.
  if (mesmoNumero && metade) return { nota, conferir: !(comuns >= 2 || (a.moradores.length === 1 && b.moradores.length === 1)) };
  // Número escrito diferente, mas as mesmas pessoas: provavelmente é a mesma casa (o ACS confere).
  if (metade && (comuns >= 2 || menor === 1)) return { nota, conferir: true };
  return null;
}

export function acharCasasRepetidas(familias: Familia[], visitas: Visita[], historicoPorFamilia: Record<string, number> = {}): GrupoRepetido[] {
  const vds: Record<string, number> = {};
  for (const v of visitas) vds[v.familiaId] = (vds[v.familiaId] ?? 0) + 1;
  // Pares candidatos: só cartões da mesma rua (ou com o mesmo código do SBCD).
  const porRua = new Map<string, Familia[]>();
  for (const f of familias) {
    const k = ruaCurta(f.rua).split(' ')[0] ?? '';
    porRua.set(k, [...(porRua.get(k) ?? []), f]);
  }
  const pares: { a: Familia; b: Familia; nota: number; conferir: boolean }[] = [];
  const vistos = new Set<string>();
  const testar = (a: Familia, b: Familia) => {
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (vistos.has(k)) return;
    vistos.add(k);
    const p = parecenca(a, b);
    if (p) pares.push({ a, b, ...p });
  };
  for (const l of porRua.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) testar(l[i], l[j]);
  const porCod = new Map<string, Familia[]>();
  for (const f of familias) if (f.codSbcd) porCod.set(f.codSbcd, [...(porCod.get(f.codSbcd) ?? []), f]);
  for (const l of porCod.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) testar(l[i], l[j]);

  // Junta em grupos, dos pares mais certos para os menos; nunca junta duas casas diferentes do SBCD.
  const pai = new Map(familias.map((f) => [f.id, f.id]));
  const raiz = (id: string): string => (pai.get(id) === id ? id : raiz(pai.get(id)!));
  const codsDe = new Map(familias.map((f) => [f.id, new Set(f.codSbcd ? [f.codSbcd] : [])]));
  const conferirDe = new Map<string, boolean>();
  pares.sort((x, y) => y.nota - x.nota);
  for (const p of pares) {
    const ra = raiz(p.a.id);
    const rb = raiz(p.b.id);
    if (ra === rb) continue;
    const ca = codsDe.get(ra)!;
    const cb = codsDe.get(rb)!;
    if (ca.size && cb.size && ![...cb].every((c) => ca.has(c))) continue;
    pai.set(rb, ra);
    codsDe.set(ra, new Set([...ca, ...cb]));
    conferirDe.set(ra, !!(conferirDe.get(ra) || conferirDe.get(rb) || p.conferir));
  }
  const grupos = new Map<string, Familia[]>();
  for (const f of familias) {
    const r = raiz(f.id);
    grupos.set(r, [...(grupos.get(r) ?? []), f]);
  }
  const peso = (f: Familia) => (vds[f.id] ?? 0) * 1000 + (historicoPorFamilia[f.id] ?? 0) * 10 + (f.relatosAnteriores?.length ?? 0) + f.moradores.length / 100;
  const out: GrupoRepetido[] = [];
  for (const [r, g] of grupos) {
    if (g.length < 2) continue;
    const [manter, ...juntar] = [...g].sort((a, b) => peso(b) - peso(a));
    const novos: string[] = [];
    const ja = [...manter.moradores];
    for (const f of juntar) {
      const par = parear(ja, f.moradores);
      for (const m of f.moradores) if (!par.has(m)) {
        novos.push(m.nome);
        ja.push(m);
      }
    }
    out.push({
      id: manter.id, rotulo: rotuloDe(manter), manter, juntar, vds: Object.fromEntries(g.map((f) => [f.id, vds[f.id] ?? 0])),
      moradoresNovos: novos, conferir: !!conferirDe.get(r),
    });
  }
  return out.sort((a, b) => Number(a.conferir) - Number(b.conferir) || a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true }));
}

/** Pares de pessoas repetidas no mesmo cartão: [a que fica, a que sai]. */
function repetidasNoCartao(f: Familia): [Morador, Morador][] {
  const out: [Morador, Morador][] = [];
  const ficam: Morador[] = [];
  for (const m of f.moradores) {
    const igual = parear(ficam, [m], PASSOS_MESMO_CARTAO).get(m);
    if (igual) out.push([igual, m]);
    else ficam.push(m);
  }
  return out;
}

/** Pessoas que aparecem duas vezes no mesmo cartão. */
export function acharPessoasRepetidas(familias: Familia[]): { familiaId: string; rotulo: string; nomes: string[] }[] {
  const out: { familiaId: string; rotulo: string; nomes: string[] }[] = [];
  for (const f of familias) {
    const rep = repetidasNoCartao(f);
    if (rep.length) out.push({ familiaId: f.id, rotulo: rotuloDe(f), nomes: rep.map(([a, b]) => (chaveNome(a.nome) === chaveNome(b.nome) ? a.nome : `${a.nome} = ${b.nome}`)) });
  }
  return out;
}

/** Troca, em todos os dados, cada id antigo pelo novo (valores iguais ao id ou que começam com "id|"). */
function trocarIds<T>(x: T, mapa: Map<string, string>): T {
  if (typeof x === 'string') {
    if (mapa.has(x)) return mapa.get(x) as T;
    const i = x.indexOf('|');
    if (i > 0 && mapa.has(x.slice(0, i))) return (mapa.get(x.slice(0, i)) + x.slice(i)) as T;
    return x;
  }
  if (Array.isArray(x)) return x.map((y) => trocarIds(y, mapa)) as T;
  if (x && typeof x === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) o[k] = trocarIds(v, mapa);
    return o as T;
  }
  return x;
}

/** Preenche o que estiver vazio no que fica com o que vem do outro. */
function completar<T extends object>(fica: T, vem: T, campos: (keyof T)[]) {
  for (const c of campos) {
    const a = fica[c];
    if ((a === undefined || a === null || a === '') && vem[c] !== undefined && vem[c] !== '') fica[c] = vem[c];
  }
}

/** Como juntar. O padrão é o de "Casas repetidas" (a mesma família em dois cartões). */
export interface OpcoesJuntar {
  /**
   * O cartão que sai é de OUTRA família (a que se mudou do endereço). Só vão para o que fica as pessoas, as VDs,
   * o histórico e o que é da casa (colmeia, bairro, GPS, ponto de referência); o código do SBCD, o prontuário, as
   * observações e o recado de atenção da família antiga não passam. Também não procura pessoas repetidas nos
   * outros cartões.
   */
  outraFamilia?: boolean;
}

/** Junta os grupos escolhidos. Devolve os dados novos e quantos cartões saíram. */
export function juntarCasasRepetidas(
  dados: Dados,
  grupos: { manter: { id: string }; juntar: { id: string }[] }[],
  opcoes: OpcoesJuntar = {},
): { dados: Dados; cartoesJuntados: number; pessoasPassadas: number; pessoasRepetidas: number } {
  const mapa = new Map<string, string>();
  const sair = new Set<string>();
  let pessoas = 0;
  const familias = structuredClone(dados.familias);
  const porId = new Map(familias.map((f) => [f.id, f]));
  for (const g of grupos) {
    const fica = porId.get(g.manter.id);
    if (!fica) continue;
    for (const j of g.juntar) {
      const vem = porId.get(j.id);
      if (!vem || vem.id === fica.id) continue;
      mapa.set(vem.id, fica.id);
      sair.add(vem.id);
      if (opcoes.outraFamilia) {
        completar(fica, vem, ['colmeia', 'local', 'bairro', 'referencia'] as (keyof Familia)[]);
      } else {
        // O cartão que veio do SBCD traz o código e o prontuário mais novos.
        if (!fica.codSbcd && vem.codSbcd) {
          fica.codSbcd = vem.codSbcd;
          if (vem.prontuario?.trim()) fica.prontuario = vem.prontuario;
        }
        completar(fica, vem, ['prontuario', 'codSbcd', 'colmeia', 'obs', 'atencao', 'local', 'bairro', 'nivel'] as (keyof Familia)[]);
      }
      if (vem.relatosAnteriores?.length) fica.relatosAnteriores = [...(fica.relatosAnteriores ?? []), ...vem.relatosAnteriores];
      // Outra família: ninguém é "a mesma pessoa" de quem mora no que fica (só passa para ele).
      const par = opcoes.outraFamilia ? new Map<Morador, Morador>() : parear(fica.moradores, vem.moradores);
      for (const m of vem.moradores) {
        const igual = par.get(m);
        if (igual) {
          mapa.set(m.id, igual.id);
          completar(igual, m, ['nascimento', 'codSbcd', 'dpp', 'prenatal', 'cadernetaEm', 'receitaEm', 'obs'] as (keyof Morador)[]);
          if (igual.sexo !== 'M' && igual.sexo !== 'F' && (m.sexo === 'M' || m.sexo === 'F')) igual.sexo = m.sexo;
          igual.grupos = [...new Set([...(igual.grupos ?? []), ...(m.grupos ?? [])])];
        } else {
          fica.moradores.push(m);
          pessoas++;
        }
      }
      if (!fica.responsavelId) fica.responsavelId = fica.moradores.find((x) => x.situacao === 'mora')?.id ?? '';
    }
  }
  const resto = familias.filter((f) => !sair.has(f.id));
  // A mesma pessoa duas vezes no mesmo cartão: fica uma só (a primeira), com o que faltava completado.
  let pessoasRepetidas = 0;
  for (const f of opcoes.outraFamilia ? [] : resto) {
    const sai = new Set<Morador>();
    for (const [igual, m] of repetidasNoCartao(f)) {
      sai.add(m);
      mapa.set(m.id, igual.id);
      completar(igual, m, ['nascimento', 'codSbcd', 'dpp', 'prenatal', 'cadernetaEm', 'receitaEm', 'obs'] as (keyof Morador)[]);
      igual.grupos = [...new Set([...(igual.grupos ?? []), ...(m.grupos ?? [])])];
      if (igual.sexo !== 'M' && igual.sexo !== 'F' && (m.sexo === 'M' || m.sexo === 'F')) igual.sexo = m.sexo;
      pessoasRepetidas++;
    }
    f.moradores = f.moradores.filter((m) => !sai.has(m));
  }
  const novo = trocarIds({ ...dados, familias: resto }, mapa) as Dados;
  return { dados: novo, cartoesJuntados: sair.size, pessoasPassadas: pessoas, pessoasRepetidas };
}
