<script lang="ts">
  // Casas repetidas: a mesma família em dois cartões (ou a mesma pessoa duas vezes na casa). Junta em um só.
  import Icone from '../componentes/Icone.svelte';
  import { app, juntarRepetidas, mostrarAviso, responsavel } from '../lib/estado.svelte';
  import { acharCasasRepetidas, acharPessoasRepetidas } from '../lib/repetidas';
  import { voltar } from '../lib/rotas.svelte';

  const histPorFamilia = $derived.by(() => {
    const h: Record<string, number> = {};
    for (const a of app.historico) if (a.familiaId) h[a.familiaId] = (h[a.familiaId] ?? 0) + 1;
    return h;
  });
  const grupos = $derived(acharCasasRepetidas(app.familias, app.visitas, histPorFamilia));
  const pessoas = $derived(acharPessoasRepetidas(app.familias));
  let fora = $state<Set<string>>(new Set());
  const escolhidos = $derived(grupos.filter((g) => !fora.has(g.id)));
  let salvando = $state(false);

  function alternar(id: string) {
    const s = new Set(fora);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    fora = s;
  }

  async function juntar() {
    salvando = true;
    try {
      const r = await juntarRepetidas($state.snapshot(escolhidos) as typeof escolhidos);
      mostrarAviso(`Pronto ✓ ${r.cartoesJuntados} cartões repetidos juntados${r.pessoasRepetidas ? ` e ${r.pessoasRepetidas} pessoas repetidas` : ''}. Se algo ficou errado, toque em Desfazer.`, 7000);
      fora = new Set();
    } catch {
      mostrarAviso('Não consegui juntar. Nada foi mudado.', 5000);
    } finally {
      salvando = false;
    }
  }
  const nomes = (l: { nome: string }[]) => l.map((m) => m.nome).join(', ');
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('ajustes')}><Icone nome="voltar" /> Voltar</button>

<h1>Casas repetidas</h1>

{#if !grupos.length && !pessoas.length}
  <p class="cartao ok">✓ Nenhuma casa nem pessoa repetida.</p>
{:else}
  <p class="suave">
    Achei a mesma família em mais de um cartão (mesmo endereço e as mesmas pessoas). Ao juntar, fica <strong>um cartão só</strong>, com todos
    os moradores, VDs, casos e histórico. Nada se perde, e dá para desfazer logo depois.
  </p>

  {#if grupos.length}
    <h2>{grupos.length} {grupos.length === 1 ? 'casa repetida' : 'casas repetidas'}</h2>
    {#each grupos as g (g.id)}
      <label class="cartao grupo" class:desmarcado={fora.has(g.id)}>
        <input type="checkbox" checked={!fora.has(g.id)} onchange={() => alternar(g.id)} />
        <span class="texto">
          <strong>{g.rotulo}</strong>
          <span class="pequeno">{g.juntar.length + 1} cartões viram 1</span>
          <span class="pequeno">✓ Fica: {responsavel(g.manter)} — {g.manter.moradores.length} pessoas, {g.vds[g.manter.id]} VDs</span>
          {#each g.juntar as j (j.id)}
            <span class="pequeno suave">↳ Junta: {nomes(j.moradores)} — {g.vds[j.id]} VDs</span>
          {/each}
          {#if g.moradoresNovos.length}<span class="pequeno">+ Entram no cartão: {g.moradoresNovos.join(', ')}</span>{/if}
        </span>
      </label>
    {/each}
  {/if}

  {#if pessoas.length}
    <h2>Pessoas repetidas na mesma casa</h2>
    <p class="suave pequeno">Também ficam uma vez só (junto com as casas, ao tocar no botão abaixo).</p>
    <ul class="cartao lista">
      {#each pessoas as p (p.familiaId)}<li><strong>{p.rotulo}:</strong> {p.nomes.join(', ')}</li>{/each}
    </ul>
  {/if}

  <button class="botao largo" disabled={salvando || (!escolhidos.length && !pessoas.length)} onclick={juntar}>
    {salvando ? 'Juntando…' : `Juntar ${escolhidos.length} ${escolhidos.length === 1 ? 'casa' : 'casas'}${pessoas.length ? ' e as pessoas repetidas' : ''}`}
  </button>
{/if}

<style>
  .grupo {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    cursor: pointer;
  }
  .grupo input {
    width: 22px;
    height: 22px;
    margin-top: 2px;
    flex: none;
  }
  .grupo.desmarcado {
    opacity: 0.55;
  }
  .texto {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .lista {
    margin: 0 0 12px;
    padding-left: 30px;
  }
  .ok {
    font-weight: 700;
  }
</style>
