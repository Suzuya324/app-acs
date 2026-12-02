// "Plano do mês": divide as casas de cada rua em trechos (na ordem de andar) e mostra, em cada trecho,
// as casas que já contaram no mês e as que faltam, com as de prioridade A em destaque.
// Também diz quantas casas por dia de campo faltam para visitar todas e qual trecho fazer hoje.
// Função "pura": só calcula, não salva nada.
import { casasDoMes, type CasaDoMes } from './casas-do-mes';
import type { Periodo } from './calendario';
import { familiasAtivas } from './meta';
import { agruparPorRua } from './roteiro';
import type { Nivel } from './nivel';
import type { Familia, Visita } from './tipos';

/** Casas por trecho (mais ou menos um dia de rua). */
export const CASAS_POR_TRECHO = 15;

export interface CasaDoPlano extends CasaDoMes {
  nivel: Nivel;
  feita: boolean;
}

export interface Trecho {
  /** 1, 2, 3… na ordem das ruas. */
  numero: number;
  rua: string;
  /** "0 a 56", "400" (número da primeira e da última casa). */
  faixa: string;
  casas: CasaDoPlano[];
  feitas: number;
  faltam: number;
  /** Casas de prioridade A que ainda faltam. */
  faltamA: number;
}

export interface PlanoDoMes {
  trechos: Trecho[];
  totalCasas: number;
  totalFeitas: number;
  totalFaltam: number;
  /** Dias de campo que ainda sobram no período (contando hoje). */
  diasRestantes: number;
  /** Casas por dia para visitar todas as que faltam (0 se não faltar nenhuma). */
  porDia: number;
  /** O trecho sugerido para hoje: o primeiro, na ordem da rua, que ainda tem casa faltando. */
  hoje: Trecho | null;
}

const numeroDe = (f: Familia) => f.numero.match(/^\d+/)?.[0] ?? f.numero;

/** Corta a lista da rua em pedaços de ~`tamanho` casas, sem separar casas do mesmo número. */
function cortar<T extends { familia: Familia }>(casas: T[], tamanho: number): T[][] {
  const partes: T[][] = [];
  let atual: T[] = [];
  for (let i = 0; i < casas.length; i++) {
    atual.push(casas[i]);
    const proxima = casas[i + 1];
    const mesmoNumero = proxima && numeroDe(proxima.familia) === numeroDe(casas[i].familia);
    if (atual.length >= tamanho && !mesmoNumero) {
      partes.push(atual);
      atual = [];
    }
  }
  if (atual.length) {
    // Sobra pequena (até um terço do trecho) junta com o anterior.
    if (partes.length && atual.length <= tamanho / 3) partes[partes.length - 1].push(...atual);
    else partes.push(atual);
  }
  return partes;
}

export function planoDoMes(
  familias: Familia[],
  visitas: Visita[],
  periodo: Periodo,
  ordemRuas: string[],
  nivelDe: (f: Familia) => Nivel,
  diasRestantes: number,
  tamanho = CASAS_POR_TRECHO,
): PlanoDoMes {
  const resumo = casasDoMes(familias, visitas, periodo, ordemRuas);
  const porId = new Map<string, { casa: CasaDoMes; feita: boolean }>();
  for (const r of resumo.ruas) {
    for (const c of r.visitadas) porId.set(c.familia.id, { casa: c, feita: true });
    for (const c of r.faltam) porId.set(c.familia.id, { casa: c, feita: false });
  }
  const trechos: Trecho[] = [];
  // Mesma ordem de andar de casasDoMes (ruas na ordem configurada; casas como o ACS posicionou ou pelo número).
  for (const g of agruparPorRua(familiasAtivas(familias), ordemRuas)) {
    const naRua: CasaDoPlano[] = g.familias.flatMap((f) => {
      const x = porId.get(f.id);
      return x ? [{ ...x.casa, nivel: nivelDe(f), feita: x.feita }] : [];
    });
    for (const parte of cortar(naRua, tamanho)) {
      const primeiro = numeroDe(parte[0].familia);
      const ultimo = numeroDe(parte[parte.length - 1].familia);
      const faltam = parte.filter((c) => !c.feita);
      trechos.push({
        numero: trechos.length + 1,
        rua: g.rua,
        faixa: primeiro === ultimo ? primeiro : `${primeiro} a ${ultimo}`,
        casas: parte,
        feitas: parte.length - faltam.length,
        faltam: faltam.length,
        faltamA: faltam.filter((c) => c.nivel === 'A').length,
      });
    }
  }
  const totalFaltam = resumo.totalFaltam;
  return {
    trechos,
    totalCasas: resumo.totalVisitadas + totalFaltam,
    totalFeitas: resumo.totalVisitadas,
    totalFaltam,
    diasRestantes,
    porDia: totalFaltam === 0 ? 0 : Math.ceil(totalFaltam / Math.max(1, diasRestantes)),
    hoje: trechos.find((t) => t.faltam > 0) ?? null,
  };
}
