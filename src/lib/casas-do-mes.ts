// "Casas do mês": para cada rua, as casas que já foram visitadas (e contam para a meta) e as que ainda faltam.
// É a mesma regra da meta: visita realizada ou ausente realizada conta; ausência completa e recusa não contam.
// Função "pura": só calcula, não salva nada.
import { dentroDoPeriodo, type Periodo } from './calendario';
import { contaParaMeta } from './desfecho';
import { familiasAtivas } from './meta';
import { agruparPorRua } from './roteiro';
import type { Desfecho, Familia, Visita } from './tipos';

export interface CasaDoMes {
  familia: Familia;
  /** Data da última VD que contou no período (só nas visitadas). */
  dataVisita: string | null;
  /** Desfecho da última VD que contou no período (só nas visitadas). */
  desfecho: Desfecho | null;
  /** Nas que faltam: a última tentativa que não contou (ninguém em casa ou recusa), se houve. */
  tentativa: { data: string; desfecho: Desfecho } | null;
}

export interface RuaDoMes {
  rua: string;
  visitadas: CasaDoMes[];
  faltam: CasaDoMes[];
}

export interface ResumoCasasDoMes {
  ruas: RuaDoMes[];
  totalVisitadas: number;
  totalFaltam: number;
}

export function casasDoMes(familias: Familia[], visitas: Visita[], periodo: Periodo, ordemRuas: string[] = []): ResumoCasasDoMes {
  const contou = new Map<string, Visita>();
  const tentou = new Map<string, Visita>();
  for (const v of visitas) {
    if (!dentroDoPeriodo(v.data, periodo)) continue;
    const mapa = contaParaMeta(v.desfecho) ? contou : tentou;
    const atual = mapa.get(v.familiaId);
    if (!atual || v.data > atual.data) mapa.set(v.familiaId, v);
  }

  const ruas: RuaDoMes[] = agruparPorRua(familiasAtivas(familias), ordemRuas).map((g) => {
    const visitadas: CasaDoMes[] = [];
    const faltam: CasaDoMes[] = [];
    for (const familia of g.familias) {
      const feita = contou.get(familia.id);
      if (feita) {
        visitadas.push({ familia, dataVisita: feita.data, desfecho: feita.desfecho, tentativa: null });
      } else {
        const t = tentou.get(familia.id);
        faltam.push({ familia, dataVisita: null, desfecho: null, tentativa: t ? { data: t.data, desfecho: t.desfecho } : null });
      }
    }
    return { rua: g.rua, visitadas, faltam };
  });

  return {
    ruas,
    totalVisitadas: ruas.reduce((s, r) => s + r.visitadas.length, 0),
    totalFaltam: ruas.reduce((s, r) => s + r.faltam.length, 0),
  };
}
