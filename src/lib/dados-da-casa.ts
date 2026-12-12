// Dados da CASA achados no que o ACS já escreveu (VDs, relatos antigos, casos): telefone novo, casa que ficou
// vazia, virou comércio, foi demolida ou está em construção, e bebê ou pessoa nova que precisa ser cadastrada.
// Só procura palavras, no aparelho. Nada muda sem o ACS confirmar. Funções "puras".
import { frases, semAcento, textosDaFamilia } from './anotacoes';
import { diferencaDias } from './datas';
import { NOMES_SITUACAO_CASA } from './rotulos';
import type { Caso, Familia, SituacaoCasa, Visita } from './tipos';

export type SugestaoDaCasa =
  | { tipo: 'telefone'; valor: string }
  | { tipo: 'situacaoCasa'; valor: SituacaoCasa }
  | { tipo: 'pessoaNova' };

export interface SugestaoDaCasaAchada {
  /** familiaId|casa-… (para "Não é" e para não sugerir de novo). */
  chave: string;
  familia: Familia;
  sugestao: SugestaoDaCasa;
  /** O que aparece na tela ("Anotar o telefone da casa: …"). */
  texto: string;
  /** Onde foi lido. */
  provas: { data: string; origem: string; frase: string }[];
}

/** Palavras que mostram que o número é de telefone (na mesma frase). */
const DE_TELEFONE = /\b(tel|telefone|fone|cel|celular|whats\w*|zap|contato|ligar|liga)\b/;
/** (21) 99999-9999 · 21 99999 9999 · 99999-9999 · 3333-4444. Não pega datas, P.A., prontuário nem CNS. */
const TELEFONE = /(?<![\d./])(?:\(?(\d{2})\)?[\s.-]?)?(9?\d{4})[\s.-]?(\d{4})(?![\d/x]|\.\d)/g;

/** O telefone escrito na frase (só com palavra de telefone perto), já arrumado: "(21) 99999-9999". */
export function telefoneDaFrase(frase: string): string {
  const baixo = semAcento(frase);
  if (!DE_TELEFONE.test(baixo)) return '';
  for (const m of baixo.matchAll(TELEFONE)) {
    const [, ddd, a, b] = m;
    if (ddd && a.length === 4 && !/^[2-5]/.test(a)) continue;
    if (!ddd && a.length === 5 && a[0] !== '9') continue;
    return `${ddd ? `(${ddd}) ` : ''}${a}-${b}`;
  }
  return '';
}

const soDigitos = (t: string) => t.replace(/\D/g, '');

/** Situação da casa escrita no texto. ("Casa fechada" fica de fora: na VD quase sempre é "ninguém em casa".) */
const SITUACOES: [RegExp, SituacaoCasa][] = [
  [/\b(casa|imovel|domicilio) (esta |ficou |continua )?(vazi[oa]|desocupad[oa]|abandonad[oa]|para alugar|para vender|a venda)\b|\bninguem mora (mais )?(la|ali|aqui|na casa)\b|\b(a )?familia (toda )?(se )?mudou\b|\btodos (se )?mudaram\b/, 'vazia'],
  [/\b(virou|agora e|agora funciona|funciona (um|uma|como)) (um |uma )?(comercio|loja|bar|mercado|mercadinho|igreja|oficina|salao)\b/, 'comercio'],
  [/\b(casa|imovel) (foi )?(demolid[oa]|derrubad[oa])\b/, 'demolida'],
  [/\b(casa|imovel) (esta )?em construcao\b/, 'construcao'],
  [/\b(nova familia|familia nova|novos moradores|(alguem|gente|uma familia) (veio|voltou a) morar)\b/, 'habitada'],
];

/** Bebê que nasceu ou alguém que veio morar na casa (precisa cadastrar). */
const PESSOA_NOVA = /\b(nasceu|nasceram|recem[- ]nascid\w*|(teve|ganhou) (o|a) (bebe|nenem|crianca|filh\w*)|(veio|vieram|voltou|voltaram) (a )?morar|nov[oa]s? morador\w*|(esta|estao) morando (aqui|na casa|com (ela|ele|eles|a familia)))\b/;
/** Até quantos dias atrás o texto ainda vale para "pessoa nova". */
const DIAS_PESSOA_NOVA = 120;

/** A palavra achada está negada logo antes, no mesmo pedaço da frase ("não se mudou", "ainda não nasceu")? */
function negado(baixo: string, i: number): boolean {
  const antes = baixo.slice(0, i);
  return /\b(nega\w*|nao|nunca|descartad\w*)\b/.test(antes.slice(antes.lastIndexOf(',') + 1));
}

/** O que daria para atualizar em cada casa, pelo que já foi escrito. */
export function sugestoesDaCasa(familias: Familia[], visitas: Visita[], casos: Caso[], hoje: string, escondidas: Iterable<string> = []): SugestaoDaCasaAchada[] {
  const fora = new Set(escondidas);
  const lista: SugestaoDaCasaAchada[] = [];
  const porFamilia = new Map<string, Visita[]>();
  for (const v of visitas) porFamilia.set(v.familiaId, [...(porFamilia.get(v.familiaId) ?? []), v]);
  for (const f of familias) {
    const textos = textosDaFamilia(f, porFamilia.get(f.id) ?? [], casos)
      .filter((t) => t.data && !t.encerrado)
      .sort((a, b) => b.data.localeCompare(a.data));
    let telefone: SugestaoDaCasaAchada | null = null;
    let situacao: SugestaoDaCasaAchada | null = null;
    let nova: SugestaoDaCasaAchada | null = null;
    for (const t of textos) {
      for (const frase of frases(t.texto)) {
        const baixo = semAcento(frase);
        const prova = { data: t.data, origem: t.origem, frase };
        if (!telefone) {
          const tel = telefoneDaFrase(frase);
          if (tel) {
            telefone = { chave: `${f.id}|casa-tel-${soDigitos(tel)}`, familia: f, sugestao: { tipo: 'telefone', valor: tel }, texto: '', provas: [prova] };
          }
        }
        if (!situacao) {
          for (const [re, valor] of SITUACOES) {
            const x = baixo.match(re);
            if (x && !negado(baixo, x.index ?? 0)) {
              situacao = { chave: `${f.id}|casa-sit-${valor}-${t.data}`, familia: f, sugestao: { tipo: 'situacaoCasa', valor }, texto: '', provas: [prova] };
              break;
            }
          }
        }
        if (!nova && diferencaDias(t.data, hoje) <= DIAS_PESSOA_NOVA) {
          const x = baixo.match(PESSOA_NOVA);
          if (x && !negado(baixo, x.index ?? 0)) {
            nova = { chave: `${f.id}|casa-nova-${t.data}`, familia: f, sugestao: { tipo: 'pessoaNova' }, texto: '', provas: [prova] };
          }
        }
      }
    }
    // Telefone: só se for diferente do que já está na ficha (o mais recente escrito vale).
    if (telefone && telefone.sugestao.tipo === 'telefone' && soDigitos(telefone.sugestao.valor) !== soDigitos(f.telefone ?? '').slice(-soDigitos(telefone.sugestao.valor).length)) {
      telefone.texto = f.telefone ? `Trocar o telefone da casa para ${telefone.sugestao.valor} (hoje: ${f.telefone})` : `Anotar o telefone da casa: ${telefone.sugestao.valor}`;
      lista.push(telefone);
    }
    // Situação: só se mudou, e só se nenhuma VD realizada depois mostrou a casa com gente (para "vazia" e afins).
    if (situacao && situacao.sugestao.tipo === 'situacaoCasa' && situacao.sugestao.valor !== f.situacaoCasa) {
      const desde = situacao.provas[0].data;
      const valor = situacao.sugestao.valor;
      const comGenteDepois = (porFamilia.get(f.id) ?? []).some((v) => v.data > desde && (v.desfecho === 'realizada' || v.desfecho === 'ausente_realizada'));
      if (valor === 'habitada' || !comGenteDepois) {
        situacao.texto = `Mudar a situação da casa para “${NOMES_SITUACAO_CASA[valor]}” (hoje: ${NOMES_SITUACAO_CASA[f.situacaoCasa]})`;
        lista.push(situacao);
      }
    }
    // Pessoa nova: se já cadastrou alguém (ou nasceu alguém) desde o texto, não lembra mais.
    if (nova) {
      const desde = nova.provas[0].data;
      const jaCadastrou = f.moradores.some((m) => (m.situacaoDesde && m.situacaoDesde >= desde) || (m.nascimento && diferencaDias(m.nascimento, desde) <= 60));
      if (!jaCadastrou) {
        nova.texto = 'Cadastrar pessoa nova na casa (o texto fala de bebê ou de alguém que veio morar)';
        lista.push(nova);
      }
    }
  }
  return lista.filter((s) => !fora.has(s.chave));
}
