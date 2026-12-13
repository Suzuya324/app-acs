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

/** Valor achado e onde ele está no texto (para tirar do texto livre depois). */
interface Achado {
  valor: string;
  ini: number;
  fim: number;
}
const achar = (re: RegExp, t: string): RegExpExecArray | null => re.exec(t);
const pos = (m: RegExpExecArray, valor: string): Achado => ({ valor, ini: m.index, fim: m.index + m[0].length });

function paAchada(texto: string): Achado | undefined {
  const m = achar(/(?:\bp\.?\s?a\b\.?|\bpressao(?: arterial)?\b)[^0-9.;]{0,20}?(\d{1,3})\s*(?:x|\/|por)\s*(\d{1,3})(?![\d/])/, semAcento(texto));
  if (!m) return undefined;
  let [a, b] = [Number(m[1]), Number(m[2])];
  if (a < 30 && b < 30) [a, b] = [a * 10, b * 10];
  return a >= 60 && a <= 260 && b >= 30 && b <= 160 && a > b ? pos(m, `${a}/${b}`) : undefined;
}
function glicemiaAchada(texto: string): Achado | undefined {
  const m = achar(/\b(?:glicemia|glicose|dextro|destro|hgt)\b[^0-9.;]{0,20}?(\d{2,3})(?![\dx/]|[.,]\d)/, semAcento(texto));
  return m && Number(m[1]) >= 20 && Number(m[1]) <= 600 ? pos(m, m[1]) : undefined;
}
function temperaturaAchada(texto: string): Achado | undefined {
  const t = semAcento(texto);
  const m = achar(/\b(?:temperatura|temp|febre|tax)\b[^0-9.;]{0,15}?(\d{2}(?:[.,]\d)?)(?![\d/])(?:\s*(?:graus|°c|ºc))?/, t) ?? achar(/\b(\d{2}(?:[.,]\d)?)\s*(?:graus|°c|ºc)/, t);
  if (!m || num(m[1]) < 34 || num(m[1]) > 42) return undefined;
  return pos(m, m[1].replace('.', ','));
}
function pesoAchado(texto: string): Achado | undefined {
  const t = semAcento(texto);
  const m = achar(/\b(?:peso|pesa|pesando|pesou)\b[^0-9.;]{0,10}?(\d{1,3}(?:[.,]\d{1,3})?)(?![\d/])(?:\s*(?:kg|quilos?|kilos?)\b)?/, t) ?? achar(/\b(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:kg|quilos?|kilos?)\b/, t);
  if (!m || num(m[1]) < 1 || num(m[1]) > 300) return undefined;
  return pos(m, m[1].replace('.', ','));
}
function alturaAchada(texto: string): Achado | undefined {
  const t = semAcento(texto);
  const m = achar(/\b(?:altura|mede|medindo)\b[^0-9.;]{0,10}?([12][.,]\d{1,2})(?![\d/])(?:\s*(?:m|metros?)\b)?/, t) ?? achar(/\b([12][.,]\d{1,2})\s*(?:m|metros?|de altura)\b/, t);
  return m ? pos(m, m[1].replace('.', ',')) : undefined;
}

/** "pa 130x80", "pressão 13 por 8", "p.a. 120/80" → "130/80". */
export const paDoTexto = (t: string) => paAchada(t)?.valor;
/** "glicemia 110", "dextro 98", "hgt 140" → "110". */
export const glicemiaDoTexto = (t: string) => glicemiaAchada(t)?.valor;
/** "temperatura 37,5", "febre de 38", "38 graus" → "37,5". */
export const temperaturaDoTexto = (t: string) => temperaturaAchada(t)?.valor;
/** "peso 72 kg", "pesa 72,5", "72 quilos" → "72,5". */
export const pesoDoTexto = (t: string) => pesoAchado(t)?.valor;
/** "altura 1,65", "mede 1,65 m", "1,65 de altura" → "1,65". */
export const alturaDoTexto = (t: string) => alturaAchada(t)?.valor;

const LEITORES: [keyof SinaisVitais, (t: string) => Achado | undefined][] = [
  ['pa', paAchada], ['glicemia', glicemiaAchada], ['temperatura', temperaturaAchada], ['peso', pesoAchado], ['altura', alturaAchada],
];

export function sinaisDoTexto(texto: string): SinaisVitais {
  const s: SinaisVitais = {};
  for (const [k, ler] of LEITORES) {
    const a = ler(texto);
    if (a) s[k] = a.valor;
  }
  return s;
}

/** Tira do texto os sinais vitais já postos nos campos (para o relato não repetir "pressão 13 por 8"). */
export function semSinais(texto: string): string {
  let t = texto;
  for (const [, ler] of LEITORES) {
    const a = ler(t);
    if (!a) continue;
    // Leva junto o "com"/"de" de antes ("Ana com pressão 13 por 8").
    const antes = /\s(?:(?:esta|estava)\s+)?(?:com|de|e)\s*$/.exec(semAcento(t.slice(0, a.ini)));
    t = `${t.slice(0, antes ? antes.index : a.ini)} ${t.slice(a.fim)}`;
  }
  return t
    .replace(/\s+([,.;])/g, '$1')
    .replace(/([,;])\s*(?=[,.;]|$)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;.]+/, '')
    .replace(/\.\s*\./g, '.')
    .trim();
}

const vazio = (s: SinaisVitais) => !Object.values(s).some(Boolean);

/** Começo de frase que fala da casa ou do que o agente fez: "Orientei…", "Entreguei…", "Família…". */
const DA_CASA = /^(?:eu\s+)?(?:[a-z]{3,}ei\b|(?:a\s+)?familia\b|(?:a\s+)?casa\b|todos\b|todas\b|foi orientad|foram orientad)/;

const PALAVRAS_DE_ORIENTAR = new Set(['eu', 'orientei', 'orientado', 'orientada', 'orientados', 'orientadas', 'orientacao', 'orientacoes', 'foi', 'foram', 'feita', 'feito', 'sobre', 'quanto', 'a', 'o', 'as', 'os', 'ao', 'aos', 'da', 'do', 'das', 'dos', 'de', 'e', 'com', 'para', 'familia', 'todos', 'cuidados', 'cuidado', 'prevencao', 'importancia', 'combate', 'uso', 'correto', 'tomar', 'em', 'dia']);
const TEMA_PALAVRA = /^(?:dengue|foco\w*|criadouro\w*|agua|parada|mosquito|aedes|larva\w*|vacin\w*|caderneta|imuniza\w*|medica\w*|remedio\w*|exame\w*|preventivo|mamografia|consulta\w*|alimenta\w*|dieta)$/;

/** Frase que só diz que orientou sobre os temas ("Orientei sobre dengue e vacinas"). */
function soOrientacao(frase: string): boolean {
  const palavras = semAcento(frase).split(/[^a-z]+/).filter(Boolean);
  return palavras.some((p) => p.startsWith('orient')) && palavras.every((p) => PALAVRAS_DE_ORIENTAR.has(p) || TEMA_PALAVRA.test(p));
}

/** A primeira frase é da pessoa; as seguintes também, a não ser que falem da casa. */
function frasesDaPessoa(trecho: string): string[] {
  const frases = trecho.split(/(?<=[.!?;])\s+|\n+/).filter((x) => x.trim());
  const r: string[] = [];
  for (const [k, fr] of frases.entries()) {
    if (k > 0 && DA_CASA.test(semAcento(fr.trim()))) break;
    r.push(fr.trim());
  }
  return r;
}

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
    // Frases como "Orientei sobre a dengue" ou "Família bem" depois do nome são da casa, não da pessoa.
    const dela = trechos.flatMap((t) => frasesDaPessoa(t)).join(' ').trim();
    usados.push(...trechos.flatMap((t) => frasesDaPessoa(t)));
    const s = sinaisDoTexto(dela);
    if (!vazio(s)) sinais[id] = s;
    // Começa pelo nome ("Maria toma losartana…"); o relato já sabe lidar com isso. Os sinais já vão nos campos.
    const nota = semSinais(dela).replace(/[\s,;]+$/, '');
    if (semAcento(nota).replace(/[^a-z]/g, '').length > semAcento(m.nome.split(' ')[0]).length + 2) anotacoes[id] = nota;
  }
  // O que sobrou (antes do primeiro nome, ou o texto todo se ninguém foi citado) é da família.
  let resto = limpo;
  for (const t of usados) resto = resto.replace(t, ' ');
  resto = resto.replace(/\s+/g, ' ').replace(/^[\s,.;-]+|[\s,;-]+$/g, '').trim();
  // Uma pessoa só em casa: sinais ditos sem nome são dela.
  if (presentes.length === 1 && resto) {
    const s = sinaisDoTexto(resto);
    if (!vazio(s)) {
      sinais[presentes[0]] = { ...s, ...(sinais[presentes[0]] ?? {}) };
      resto = semSinais(resto);
    }
  }
  const temas = temasDoRelato(limpo);
  // "Orientei sobre a dengue" já vai nas orientações; a frase não precisa repetir na observação.
  if (temas) resto = resto.split(/(?<=[.!?;])\s+/).filter((fr) => !soOrientacao(fr)).join(' ').trim();
  return {
    presentes,
    anotacoes,
    sinais,
    temas: temas ? temas.split(', ') : [],
    observacao: resto.length >= 3 ? resto : '',
    desfecho,
  };
}
