/**
 * Entrega um arquivo ao usuário.
 * - "compartilhar": no celular abre o menu Compartilhar (Drive etc.); sem esse menu, baixa.
 * - "baixar": grava direto na pasta Downloads, sem menu.
 * Retorna false se o usuário cancelou.
 */
export async function entregarArquivo(
  nome: string,
  texto: string,
  tipo = 'application/json',
  modo: 'compartilhar' | 'baixar' = 'compartilhar',
): Promise<boolean> {
  const arquivo = new File([texto], nome, { type: tipo });
  if (modo === 'compartilhar' && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nome });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // se o compartilhamento falhar, tenta baixar
    }
  }
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/** Tipos aceitos nas importações de área e de VDs: só texto (.txt) ou planilha (.csv). */
export const ACEITA_TXT_CSV = '.txt,.csv,text/plain,text/csv';

/** O arquivo é .txt ou .csv? (pelo nome; se vier sem extensão, pelo tipo). */
export function ehTxtOuCsv(arquivo: { name: string; type?: string }): boolean {
  const nome = arquivo.name.toLowerCase().trim();
  if (/\.(txt|csv)$/.test(nome)) return true;
  if (/\.[a-z0-9]{1,5}$/.test(nome)) return false;
  return /^text\/(plain|csv)/.test(arquivo.type ?? '');
}

export const AVISO_SO_TXT_CSV = 'Esse arquivo não serve. Escolha um arquivo .txt ou .csv.';
