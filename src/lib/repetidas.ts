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
const chaveNumero = (n = '') => normalizar(n).replace(/\s/g, '').replace(/^s\/?n.*$/, 's/n').replace(/^0+(\d)/, '$1');
const nomesDe = (f: Familia) => new Set(f.moradores.map((m) => chaveNome(m.nome)).filter(Boolean));
const rotuloDe = (f: Familia) => `${f.rua.replace(/^(rua|r\.)\s+/i, '')} ${f.numero}${f.complemento ? ` ${f.complemento}` : ''}`;

/** Dois cartões são a mesma família? */
function mesmaFamilia(a: Familia, b: Familia): boolean {
  if (a.codSbcd && b.codSbcd) return a.codSbcd === b.codSbcd;
  if (!mesmaRua(a.rua, b.rua) || chaveNumero(a.numero) !== chaveNumero(b.numero)) return false;
  const na = nomesDe(a);
  const nb = nomesDe(b);
  const comuns = [...na].filter((n) => nb.has(n)).length;
  if (!comuns) return false;
  // Mesmo complemento e alguém em comum; ou complemento escrito diferente, mas as mesmas pessoas.
  if (chaveComplemento(a.complemento) === chaveComplemento(b.complemento)) return true;
  return comuns === Math.min(na.size, nb.size) && comuns >= 1 && na.size === nb.size;
}

export function acharCasasRepetidas(familias: Familia[], visitas: Visita[], historicoPorFamilia: Record<string, number> = {}): GrupoRepetido[] {
  const vds: Record<string, number> = {};
  for (const v of visitas) vds[v.familiaId] = (vds[v.familiaId] ?? 0) + 1;
  // Junta em grupos (se A=B e B=C, os três são um grupo).
  const pai = new Map(familias.map((f) => [f.id, f.id]));
  const raiz = (id: string): string => (pai.get(id) === id ? id : raiz(pai.get(id)!));
  // Só compara cartões com o mesmo número de casa ou o mesmo código do SBCD (rápido, mesmo com muitas casas).
  const baldes = new Map<string, Familia[]>();
  for (const f of familias) {
    for (const k of [`n:${chaveNumero(f.numero)}`, ...(f.codSbcd ? [`c:${f.codSbcd}`] : [])]) baldes.set(k, [...(baldes.get(k) ?? []), f]);
  }
  for (const b of baldes.values())
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++)
        if (raiz(b[i].id) !== raiz(b[j].id) && mesmaFamilia(b[i], b[j])) pai.set(raiz(b[j].id), raiz(b[i].id));
  const grupos = new Map<string, Familia[]>();
  for (const f of familias) {
    const r = raiz(f.id);
    grupos.set(r, [...(grupos.get(r) ?? []), f]);
  }
  const peso = (f: Familia) => (vds[f.id] ?? 0) * 1000 + (historicoPorFamilia[f.id] ?? 0) * 10 + (f.relatosAnteriores?.length ?? 0) + f.moradores.length / 100;
  const out: GrupoRepetido[] = [];
  for (const g of grupos.values()) {
    if (g.length < 2) continue;
    const [manter, ...juntar] = [...g].sort((a, b) => peso(b) - peso(a));
    const temNoManter = nomesDe(manter);
    const novos = new Set<string>();
    for (const f of juntar) for (const m of f.moradores) if (!temNoManter.has(chaveNome(m.nome))) novos.add(m.nome);
    out.push({ id: manter.id, rotulo: rotuloDe(manter), manter, juntar, vds: Object.fromEntries(g.map((f) => [f.id, vds[f.id] ?? 0])), moradoresNovos: [...novos] });
  }
  return out.sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true }));
}

/** Pessoas que aparecem duas vezes no mesmo cartão (mesmo nome). */
export function acharPessoasRepetidas(familias: Familia[]): { familiaId: string; rotulo: string; nomes: string[] }[] {
  const out: { familiaId: string; rotulo: string; nomes: string[] }[] = [];
  for (const f of familias) {
    const vistos = new Map<string, number>();
    for (const m of f.moradores) vistos.set(chaveNome(m.nome), (vistos.get(chaveNome(m.nome)) ?? 0) + 1);
    const rep = f.moradores.filter((m, i, l) => (vistos.get(chaveNome(m.nome)) ?? 0) > 1 && l.findIndex((x) => chaveNome(x.nome) === chaveNome(m.nome)) === i);
    if (rep.length) out.push({ familiaId: f.id, rotulo: rotuloDe(f), nomes: rep.map((m) => m.nome) });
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

/** Junta os grupos escolhidos. Devolve os dados novos e quantos cartões saíram. */
export function juntarCasasRepetidas(dados: Dados, grupos: GrupoRepetido[]): { dados: Dados; cartoesJuntados: number; pessoasPassadas: number; pessoasRepetidas: number } {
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
      completar(fica, vem, ['prontuario', 'codSbcd', 'colmeia', 'obs', 'atencao', 'local', 'bairro', 'nivel'] as (keyof Familia)[]);
      if (vem.relatosAnteriores?.length) fica.relatosAnteriores = [...(fica.relatosAnteriores ?? []), ...vem.relatosAnteriores];
      for (const m of vem.moradores) {
        const igual = fica.moradores.find((x) => chaveNome(x.nome) === chaveNome(m.nome));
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
  for (const f of resto) {
    const ficam: Morador[] = [];
    for (const m of f.moradores) {
      const igual = ficam.find((x) => chaveNome(x.nome) === chaveNome(m.nome));
      if (!igual) {
        ficam.push(m);
        continue;
      }
      mapa.set(m.id, igual.id);
      completar(igual, m, ['nascimento', 'codSbcd', 'dpp', 'prenatal', 'cadernetaEm', 'receitaEm', 'obs'] as (keyof Morador)[]);
      igual.grupos = [...new Set([...(igual.grupos ?? []), ...(m.grupos ?? [])])];
      pessoasRepetidas++;
    }
    f.moradores = ficam;
  }
  const novo = trocarIds({ ...dados, familias: resto }, mapa) as Dados;
  return { dados: novo, cartoesJuntados: sair.size, pessoasPassadas: pessoas, pessoasRepetidas };
}
