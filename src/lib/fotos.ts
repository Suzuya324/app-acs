// Fotos de documento (cartão do SUS, receita…) guardadas no app, trancadas pelo PIN.
// Decisão do usuário (16/12/2026): as fotos ficam SÓ NESTE APARELHO. Não entram no backup nem na
// sincronização. Cada foto é diminuída, criptografada com a chave do PIN e gravada à parte; apagar
// apaga de verdade (não vai para a lixeira). Só existe na edição completa (a do ACS).

export type TipoDocumento = 'sus' | 'receita' | 'identidade' | 'exame' | 'outro';

export const NOMES_DOCUMENTO: Record<TipoDocumento, string> = {
  sus: 'Cartão do SUS',
  receita: 'Receita',
  identidade: 'Documento com foto (RG/CNH)',
  exame: 'Exame / laudo',
  outro: 'Outro',
};

export interface FotoDoc {
  id: string;
  familiaId: string;
  /** De qual morador é o documento (vazio = da casa). */
  moradorId: string;
  tipo: TipoDocumento;
  /** Texto livre curto (ex.: "receita do posto, março"). */
  nota: string;
  /** Quando a foto foi tirada (ISO). */
  criadaEm: string;
  /** Tamanho da foto guardada, em bytes. */
  bytes: number;
  largura: number;
  altura: number;
}

/** Lado maior da foto guardada (em pixels): dá para ler o documento e ocupa pouco espaço. */
export const LADO_MAXIMO = 1600;
/** Qualidade do JPEG guardado (0 a 1). */
export const QUALIDADE_JPEG = 0.72;

/** Medida da foto reduzida, mantendo a proporção. Nunca aumenta uma foto pequena. */
export function medidaReduzida(largura: number, altura: number, max = LADO_MAXIMO): { largura: number; altura: number } {
  if (largura <= 0 || altura <= 0) return { largura: 0, altura: 0 };
  const escala = Math.min(1, max / Math.max(largura, altura));
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

/**
 * Fotos de uma família, as mais novas primeiro. Também aparecem as fotos de quem mora nela hoje, mesmo que
 * tiradas na casa antiga (a pessoa mudou de casa e o documento vai junto).
 */
export function fotosDaFamilia(fotos: FotoDoc[], familia: { id: string; moradores: { id: string; situacao: string }[] }): FotoDoc[] {
  const daqui = new Set(familia.moradores.filter((m) => m.situacao === 'mora').map((m) => m.id));
  return fotos
    .filter((f) => f.familiaId === familia.id || (f.moradorId && daqui.has(f.moradorId)))
    .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
}

/** Fotos que não aparecem em nenhuma ficha (ex.: a casa foi para a lixeira). Ficam em Ajustes. */
export function fotosSemCasa(fotos: FotoDoc[], familias: { id: string; moradores: { id: string; situacao: string }[] }[]): FotoDoc[] {
  const ids = new Set(familias.map((f) => f.id));
  const moram = new Set(familias.flatMap((f) => f.moradores.filter((m) => m.situacao === 'mora').map((m) => m.id)));
  return fotos.filter((f) => !ids.has(f.familiaId) && !(f.moradorId && moram.has(f.moradorId)));
}

export function espacoTotal(fotos: FotoDoc[]): number {
  return fotos.reduce((s, f) => s + (f.bytes || 0), 0);
}

/** "350 KB", "1,2 MB". */
export function textoTamanho(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/** Nome do documento para mostrar ("Receita · Ana"). */
export function tituloFoto(f: FotoDoc, nomeMorador?: string): string {
  const base = NOMES_DOCUMENTO[f.tipo] ?? 'Documento';
  return nomeMorador ? `${base} · ${nomeMorador}` : base;
}

/**
 * Diminui a foto tirada pela câmera e devolve um JPEG novo. Redesenhar a imagem também tira os dados
 * escondidos do arquivo original (como o lugar onde a foto foi tirada). Só roda no navegador.
 */
export async function reduzirFoto(arquivo: Blob): Promise<{ bytes: Uint8Array; largura: number; altura: number }> {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const m = medidaReduzida(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = m.largura;
  canvas.height = m.altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não consegui preparar a foto.');
  ctx.drawImage(img, 0, 0, m.largura, m.altura);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', QUALIDADE_JPEG));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('Não consegui preparar a foto.');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), largura: m.largura, altura: m.altura };
}

/** Bytes do JPEG guardado → endereço de imagem para mostrar na tela (fica só na memória). */
export function enderecoDaFoto(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/jpeg;base64,${btoa(s)}`;
}
