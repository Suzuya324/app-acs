<script lang="ts">
  // Fotos de documento da casa (cartão do SUS, receita…). Ficam SÓ NESTE APARELHO, trancadas pelo PIN:
  // não vão para o backup nem para a sincronização. As imagens só são abertas quando tocadas em "Ver".
  import { NOMES_DOCUMENTO, textoTamanho, tituloFoto, enderecoDaFoto, type FotoDoc, type TipoDocumento } from '../lib/fotos';
  import { abrindoCamera, apagarFotosDoc, app, guardarFotoDoc, lerFotoDoc, mostrarAviso } from '../lib/estado.svelte';
  import { formatarData } from '../lib/datas';
  import type { Familia } from '../lib/tipos';

  let { familia, fotos }: { familia: Familia; fotos: FotoDoc[] } = $props();

  const atuais = $derived(familia.moradores.filter((m) => m.situacao === 'mora'));
  let tipo = $state<TipoDocumento>('sus');
  let moradorId = $state('');
  let nota = $state('');
  let guardando = $state(false);

  let vendo = $state<{ foto: FotoDoc; url: string } | null>(null);
  let ampliada = $state(false);

  function nomeDoMorador(id: string): string {
    if (!id) return '';
    for (const f of [familia, ...app.familias]) {
      const m = f.moradores.find((x) => x.id === id);
      if (m) return m.nome.split(' ')[0];
    }
    return '';
  }

  async function escolhido(e: Event & { currentTarget: HTMLInputElement }) {
    const arquivo = e.currentTarget.files?.[0];
    e.currentTarget.value = ''; // o arquivo original não fica preso no campo
    if (!arquivo) return;
    guardando = true;
    try {
      await guardarFotoDoc(familia.id, arquivo, tipo, moradorId, nota);
      nota = '';
      mostrarAviso('Foto guardada e trancada ✓ Se a câmera salvou uma cópia na galeria, apague de lá.', 4500);
    } catch (err) {
      console.error(err);
      mostrarAviso('Não consegui guardar a foto. Tente de novo.', 4500);
    } finally {
      guardando = false;
    }
  }

  async function ver(f: FotoDoc) {
    const bytes = await lerFotoDoc(f.id);
    if (!bytes) return mostrarAviso('Não consegui abrir esta foto.', 3500);
    vendo = { foto: f, url: enderecoDaFoto(bytes) };
    bytes.fill(0);
    ampliada = false;
  }

  function fechar() {
    vendo = null;
  }

  async function apagar(f: FotoDoc) {
    if (!confirm(`Apagar a foto “${tituloFoto(f, nomeDoMorador(f.moradorId))}”? Ela é apagada de verdade e não vai para a lixeira.`)) return;
    await apagarFotosDoc([f.id]);
    vendo = null;
    mostrarAviso('Foto apagada');
  }
</script>

<section class="cartao fotos">
  <h2>Documentos ({fotos.length})</h2>
  <p class="suave pequeno">🔒 Ficam só neste aparelho, trancadas pelo PIN. Não vão para o backup nem para os outros aparelhos.</p>

  {#if fotos.length}
    <ul class="lista">
      {#each fotos as f (f.id)}
        <li class="foto">
          <span>
            <strong>{tituloFoto(f, nomeDoMorador(f.moradorId))}</strong><br />
            <span class="suave pequeno">{formatarData(f.criadaEm.slice(0, 10))} · {textoTamanho(f.bytes)}{f.nota ? ` · ${f.nota}` : ''}</span>
          </span>
          <button class="botao secundario pequeno" onclick={() => ver(f)}>Ver</button>
        </li>
      {/each}
    </ul>
  {/if}

  <details>
    <summary>📷 Guardar foto de documento</summary>
    <label class="campo">
      <span>Documento</span>
      <select bind:value={tipo}>
        {#each Object.entries(NOMES_DOCUMENTO) as [valor, nome] (valor)}
          <option value={valor}>{nome}</option>
        {/each}
      </select>
    </label>
    <label class="campo">
      <span>De quem</span>
      <select bind:value={moradorId}>
        <option value="">Da casa (de ninguém em especial)</option>
        {#each atuais as m (m.id)}
          <option value={m.id}>{m.nome}</option>
        {/each}
      </select>
    </label>
    <label class="campo">
      <span>Nota (opcional)</span>
      <input type="text" maxlength="80" bind:value={nota} placeholder="ex.: receita de março" />
    </label>
    <p class="suave pequeno">Peça a autorização do paciente antes de fotografar.</p>
    <div class="linha-botoes">
      <label class="botao" class:desligado={guardando}>
        {guardando ? 'Guardando…' : '📷 Tirar foto'}
        <input class="escondido" type="file" accept="image/*" capture="environment" disabled={guardando} onclick={abrindoCamera} onchange={escolhido} />
      </label>
      <label class="botao secundario" class:desligado={guardando}>
        Escolher da galeria
        <input class="escondido" type="file" accept="image/*" disabled={guardando} onclick={abrindoCamera} onchange={escolhido} />
      </label>
    </div>
  </details>
</section>

{#if vendo}
  <div class="visor" role="dialog" aria-modal="true" aria-label="Foto do documento">
    <div class="topo">
      <span><strong>{tituloFoto(vendo.foto, nomeDoMorador(vendo.foto.moradorId))}</strong><br /><span class="pequeno">{formatarData(vendo.foto.criadaEm.slice(0, 10))}</span></span>
      <button class="botao pequeno" onclick={fechar}>Fechar</button>
    </div>
    <div class="imagem" class:ampliada>
      <button class="sem-estilo" onclick={() => (ampliada = !ampliada)} aria-label={ampliada ? 'Diminuir' : 'Ampliar'}>
        <img src={vendo.url} alt="Documento" width={vendo.foto.largura} height={vendo.foto.altura} />
      </button>
    </div>
    <div class="baixo">
      <span class="pequeno">{ampliada ? 'Toque para diminuir' : 'Toque na foto para ampliar'}</span>
      <button class="botao perigo secundario pequeno" onclick={() => vendo && apagar(vendo.foto)}>Apagar foto</button>
    </div>
  </div>
{/if}

<style>
  .foto {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
  }
  details summary {
    cursor: pointer;
    font-weight: 600;
    padding: 8px 0;
  }
  select,
  input[type='text'] {
    width: 100%;
  }
  label.botao {
    position: relative;
    cursor: pointer;
  }
  .desligado {
    opacity: 0.6;
    pointer-events: none;
  }
  .escondido {
    position: absolute;
    inset: 0;
    opacity: 0;
    width: 100%;
    cursor: pointer;
  }
  .visor {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    background: #000;
    color: #fff;
    padding: calc(10px + env(safe-area-inset-top)) 12px calc(10px + env(safe-area-inset-bottom));
  }
  .topo,
  .baixo {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
  }
  .imagem {
    flex: 1;
    overflow: auto;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .imagem.ampliada {
    display: block;
  }
  .sem-estilo {
    background: none;
    border: 0;
    padding: 0;
    margin: 0;
  }
  .imagem img {
    display: block;
    max-width: 100%;
    max-height: calc(100dvh - 150px);
    width: auto;
    height: auto;
  }
  .imagem.ampliada img {
    max-width: none;
    max-height: none;
  }
</style>
