import { pessoasCitadas, semAcento, trechosDaPessoa } from './anotacoes';
import { desfechoDoRelato, temasDoRelato } from './importar-vds-texto';
import type { Desfecho, Familia, SinaisVitais } from './tipos';

/** O que um texto ditado (ou escrito) sobre a VD preenche sozinho. Tudo é só sugestão: a tela mostra para conferir. */
export interface LeituraDoDitado {
  presentes: string[];
  /** O que foi dito de cada pessoa (vira a anotação "sobre cada pessoa"). */
  anotacoes: Record<string, string>;
  sinais: Record<string, SinaisVitais>;
  temas: string[];
  /** O que não fala de ninguém em especial (vira a observação). */
  observacao: string;
  desfecho: Desfecho;
}

const num = (t: string) => Number(t.replace(',', '.'));

/** "pa 130x80", "pressão 13 por 8", "p.a. 120/80" → "130/80". */
export function paDoTexto(texto: string): string | undefined {
  const m = /(?:\bp\.?\s?a\b\.?|\bpressao(?: arterial)?\b)[^0-9.;]{0,20}?(\d{1,3})\s*(?:x|\/|por)\s*(\d{1,3})(?![\d/])/.exec(semAcento(texto));
  if (!m) return undefined;
  let [a, b] = [Number(m[1]), Number(m[2])];
  if (a < 30 && b < 30) [a, b] = [a * 10, b * 10];
  return a >= 60 && a <= 260 && b >= 30 && b <= 160 && a > b ? `${a}/${b}` : undefined;
}

/** "glicemia 110", "dextro 98", "hgt 140" → "110". */
export function glicemiaDoTexto(texto: string): string | undefined {
  const m = /\b(?:glicemia|glicose|dextro|destro|hgt)\b[^0-9.;]{0,20}?(\d{2,3})(?![\dx/]|[.,]\d)/.exec(semAcento(texto));
  return m && Number(m[1]) >= 20 && Number(m[1]) <= 600 ? m[1] : undefined;
}

/** "temperatura 37,5", "febre de 38", "38 graus" → "37,5". */
export function temperaturaDoTexto(texto: string): string | undefined {
  const t = semAcento(texto);
  const m = /\b(?:temperatura|temp|febre|tax)\b[^0-9.;]{0,15}?(\d{2}(?:[.,]\d)?)(?![\d/])/.exec(t) ?? /\b(\d{2}(?:[.,]\d)?)\s*(?:graus|°c|ºc)/.exec(t);
  if (!m || num(m[1]) < 34 || num(m[1]) > 42) return undefined;
  return m[1].replace('.', ',');
}

/** "peso 72 kg", "pesa 72,5", "72 quilos" → "72,5". */
export function pesoDoTexto(texto: string): string | undefined {
  const t = semAcento(texto);
  const m = /\b(?:peso|pesa|pesando|pesou)\b[^0-9.;]{0,10}?(\d{1,3}(?:[.,]\d{1,3})?)(?![\d/])/.exec(t) ?? /\b(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:kg|quilos?|kilos?)\b/.exec(t);
  if (!m || num(m[1]) < 1 || num(m[1]) > 300) return undefined;
  return m[1].replace('.', ',');
}

/** "altura 1,65", "mede 1,65 m", "1,65 de altura" → "1,65". */
export function alturaDoTexto(texto: string): string | undefined {
  const t = semAcento(texto);
  const m = /\b(?:altura|mede|medindo)\b[^0-9.;]{0,10}?([12][.,]\d{1,2})(?![\d/])/.exec(t) ?? /\b([12][.,]\d{1,2})\s*(?:m|metros?|de altura)\b/.exec(t);
  return m ? m[1].replace('.', ',') : undefined;
}

export function sinaisDoTexto(texto: string): SinaisVitais {
  const s: SinaisVitais = {};
  const pa = paDoTexto(texto);
  if (pa) s.pa = pa;
  const gl = glicemiaDoTexto(texto);
  if (gl) s.glicemia = gl;
  const tp = temperaturaDoTexto(texto);
  if (tp) s.temperatura = tp;
  const ps = pesoDoTexto(texto);
  if (ps) s.peso = ps;
  const al = alturaDoTexto(texto);
  if (al) s.altura = al;
  return s;
}

const vazio = (s: SinaisVitais) => !Object.values(s).some(Boolean);

/**
 * Lê o que o agente ditou ou escreveu sobre a VD: quem estava (pelo nome), o que foi dito de cada um, P.A.,
 * glicemia, temperatura, peso e altura de quem foi citado, os temas de orientação e o desfecho. Só palavras,
 * no aparelho; nada sai dele.
 */
export function lerDitado(texto: string, f: Familia): LeituraDoDitado {
  const limpo = texto.trim();
  const desfecho = desfechoDoRelato(limpo);
  const presentes = desfecho === 'realizada' || desfecho === 'ausente_realizada' ? pessoasCitadas(limpo, f) : [];
  const anotacoes: Record<string, string> = {};
  const sinais: Record<string, SinaisVitais> = {};
  const usados: string[] = [];
  for (const id of presentes) {
    const m = f.moradores.find((x) => x.id === id)!;
    const trechos = trechosDaPessoa(limpo, m, f);
    if (!trechos.length) continue;
    const dela = trechos.join(' ').trim();
    usados.push(...trechos);
    // Começa pelo nome ("Maria toma losartana…"); o relato já sabe lidar com isso.
    if (dela.length >= 3) anotacoes[id] = dela.replace(/[\s,;]+$/, '');
    const s = sinaisDoTexto(dela);
    if (!vazio(s)) sinais[id] = s;
  }
  // O que sobrou (antes do primeiro nome, ou o texto todo se ninguém foi citado) é da família.
  let resto = limpo;
  for (const t of usados) resto = resto.replace(t, ' ');
  resto = resto.replace(/\s+/g, ' ').replace(/^[\s,.;-]+|[\s,;-]+$/g, '').trim();
  // Uma pessoa só em casa: sinais ditos sem nome são dela.
  if (presentes.length === 1 && resto) {
    const s = { ...sinaisDoTexto(resto), ...(sinais[presentes[0]] ?? {}) };
    if (!vazio(s)) sinais[presentes[0]] = s;
  }
  const temas = temasDoRelato(limpo);
  return {
    presentes,
    anotacoes,
    sinais,
    temas: temas ? temas.split(', ') : [],
    observacao: resto.length >= 3 ? resto : '',
    desfecho,
  };
}
