<script lang="ts">
  // Ajustes → "Abrir com a digital". Só aparece se o celular tem leitor que o navegador deixa usar.
  import { onMount } from 'svelte';
  import { celularTemDigital, SemPrf } from '../lib/digital';
  import { desligarDigital, digitalLigada, ligarDigital, mostrarAviso } from '../lib/estado.svelte';

  let tem = $state(false);
  let ligada = $state(false);
  let pin = $state('');
  let ocupado = $state(false);

  onMount(async () => {
    tem = await celularTemDigital();
    ligada = await digitalLigada();
  });

  async function ligar() {
    ocupado = true;
    try {
      const r = await ligarDigital(pin);
      pin = '';
      if (r === 'pin') return mostrarAviso('O PIN está errado.', 4000);
      ligada = true;
      mostrarAviso('Pronto ✓ Da próxima vez, dá para abrir com a digital.', 4000);
    } catch (e) {
      const msg =
        e instanceof SemPrf
          ? e.message
          : e instanceof DOMException && e.name === 'NotAllowedError'
            ? 'A digital não foi confirmada (cancelou ou demorou). Tente de novo.'
            : `Não deu para ligar: ${e instanceof Error ? e.message : String(e)}`;
      mostrarAviso(msg, 6000);
    } finally {
      ocupado = false;
    }
  }

  async function desligar() {
    await desligarDigital();
    ligada = false;
    mostrarAviso('Digital desligada. Agora só abre com o PIN.', 4000);
  }
</script>

{#if tem || ligada}
  <section class="cartao">
    <details>
      <summary>Abrir com a digital {ligada ? '(ligado)' : ''}</summary>
      <p class="suave pequeno">
        Em vez de digitar o PIN, encoste o dedo (ou use o rosto). A digital fica no celular; o app só recebe um
        código que abre o PIN guardado embaralhado. O PIN continua valendo.
      </p>
      <p class="alerta pequeno">
        Qualquer digital cadastrada neste celular abre o app, e em alguns celulares a senha da tela também serve.
        Se outra pessoa tem a digital ou sabe a senha do seu celular, deixe desligado.
      </p>
      {#if ligada}
        <button class="botao secundario largo" onclick={desligar}>Desligar a digital</button>
      {:else}
        <label class="campo">
          <span>Digite o PIN para ligar</span>
          <input type="password" inputmode="numeric" bind:value={pin} autocomplete="off" />
        </label>
        <button class="botao largo" onclick={ligar} disabled={ocupado || pin.length < 6}>{ocupado ? 'Esperando a digital…' : 'Ligar a digital'}</button>
      {/if}
      <p class="suave pequeno">Ao trocar o PIN, a digital é desligada e precisa ser ligada de novo.</p>
    </details>
  </section>
{/if}
