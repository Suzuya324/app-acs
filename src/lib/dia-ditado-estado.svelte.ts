// Guarda, só na memória (some ao trancar), o texto do dia que está sendo ditado e o pedaço de uma casa que vai
// abrir na Nova VD. Não grava nada no aparelho.

/** O texto do dia (para não perder ao abrir uma casa e voltar). */
export const diaDitado = $state({ texto: '', data: '' });

let paraAVD: { familiaId: string; data: string; texto: string } | null = null;

/** Deixa o que foi dito de uma casa para a Nova VD preencher sozinha ao abrir. */
export function deixarParaAVD(p: { familiaId: string; data: string; texto: string }) {
  paraAVD = p;
}

/** A Nova VD pega (uma vez só) o que foi deixado para esta casa. */
export function pegarDitadoDaVD(familiaId: string): { data: string; texto: string } | null {
  if (paraAVD?.familiaId !== familiaId) return null;
  const p = paraAVD;
  paraAVD = null;
  return { data: p.data, texto: p.texto };
}

/** Ao trancar: esquece tudo. */
export function esquecerDitadoDoDia() {
  diaDitado.texto = '';
  diaDitado.data = '';
  paraAVD = null;
}
