<script lang="ts">
  // Casas repetidas: a mesma família em dois cartões (ou a mesma pessoa duas vezes na casa). Junta em um só.
  import Icone from '../componentes/Icone.svelte';
  import { app, juntarRepetidas, mostrarAviso, responsavel } from '../lib/estado.svelte';
  import { acharCasasRepetidas, acharPessoasRepetidas, rotuloCartao, type GrupoRepetido } from '../lib/repetidas';
  import { voltar } from '../lib/rotas.svelte';

  const histPorFamilia = $derived.by(() => {
    const h: Record<string, number> = {};
    for (const a of app.historico) if (a.familiaId) h[a.familiaId] = (h[a.familiaId] ?? 0) + 1;
    return h;
  });
  const grupos = $derived(acharCasasRepetidas(app.familias, app.visitas, histPorFamilia));
  const pessoas = $derived(acharPessoasRepetidas(app.familias));
  // Os certos vêm marcados; os "confira" vêm desmarcados. "trocados" guarda o que o ACS mudou.
  let trocados = $state<Set<string>>(new Set());
  const marcado = (g: GrupoRepetido) => !g.conferir !== trocados.has(g.id);
  const escolhidos = $derived(grupos.filter(marcado));
  const certos = $derived(grupos.filter((g) => !g.conferir));
  const paraConferir = $derived(grupos.filter((g) => g.conferir));
  const prontuarioNovo = (g: GrupoRepetido) => (g.manter.codSbcd ? '' : (g.juntar.find((j) => j.codSbcd && j.prontuario?.trim())?.prontuario ?? ''));
  let salvando = $state(false);

  function alternar(id: string) {
    const s = new Set(trocados);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    trocados = s;
  }

  async function juntar() {
    salvando = true;
    try {
      const r = await juntarRepetidas($state.snapshot(escolhidos) as typeof escolhidos);
      mostrarAviso(`Pronto ✓ ${r.cartoesJuntados} cartões repetidos juntados${r.pessoasRepetidas ? ` e ${r.pessoasRepetidas} pessoas repetidas` : ''}. Se algo ficou errado, toque em Desfazer.`, 7000);
      trocados = new Set();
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

  {#snippet cartaoGrupo(g: GrupoRepetido)}
    <label class="cartao repetida" class:desmarcado={!marcado(g)}>
      <input type="checkbox" checked={marcado(g)} onchange={() => alternar(g.id)} />
      <span class="texto">
        <strong>{g.rotulo}</strong>
        <span class="pequeno">{g.juntar.length + 1} cartões viram 1</span>
        <span class="pequeno">✓ Fica: <strong>{rotuloCartao(g.manter)}</strong>{g.manter.prontuario ? ` · pront. ${g.manter.prontuario}` : ''} — {nomes(g.manter.moradores)} — {g.vds[g.manter.id]} VDs</span>
        {#each g.juntar as j (j.id)}
          <span class="pequeno suave">↳ Junta: <strong>{rotuloCartao(j)}</strong>{j.prontuario ? ` · pront. ${j.prontuario}` : ''} — {nomes(j.moradores)} — {g.vds[j.id]} VDs</span>
        {/each}
        {#if g.moradoresNovos.length}<span class="pequeno">+ Entram no cartão: {g.moradoresNovos.join(', ')}</span>{/if}
        {#if prontuarioNovo(g) && prontuarioNovo(g) !== g.manter.prontuario}<span class="pequeno">Prontuário passa a ser o do SBCD: {prontuarioNovo(g)}</span>{/if}
      </span>
    </label>
  {/snippet}

  {#if certos.length}
    <h2>{certos.length} {certos.length === 1 ? 'casa repetida' : 'casas repetidas'}</h2>
    {#each certos as g (g.id)}{@render cartaoGrupo(g)}{/each}
  {/if}

  {#if paraConferir.length}
    <h2>Confira ({paraConferir.length})</h2>
    <p class="suave pequeno">Parecem a mesma família, mas o número ou o complemento da casa está diferente (ou só uma pessoa em comum). Vêm desmarcadas: marque só as que forem mesmo a mesma casa.</p>
    {#each paraConferir as g (g.id)}{@render cartaoGrupo(g)}{/each}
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
  .repetida {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    cursor: pointer;
  }
  .repetida input {
    width: 22px;
    height: 22px;
    margin-top: 2px;
    flex: none;
  }
  .repetida.desmarcado {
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
