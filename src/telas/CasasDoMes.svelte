<script lang="ts">
  import Icone from '../componentes/Icone.svelte';
  import { periodoDe } from '../lib/calendario';
  import { casasDoMes, type CasaDoMes } from '../lib/casas-do-mes';
  import { formatarData, hojeISO } from '../lib/datas';
  import { app, responsavel } from '../lib/estado.svelte';
  import { ir } from '../lib/rotas.svelte';

  /** Embutida na aba "Casas não visitadas" do Roteiro: só as que faltam, sem título. */
  let { somenteFaltam = false }: { somenteFaltam?: boolean } = $props();
  const periodo = $derived(periodoDe(hojeISO(), app.config.diaInicioPeriodo));
  const resumo = $derived(casasDoMes(app.familias, app.visitas, periodo, app.config.ruas));
  const total = $derived(resumo.totalVisitadas + resumo.totalFaltam);
  let abaEscolhida = $state<'faltam' | 'visitadas'>('faltam');
  const aba = $derived(somenteFaltam ? 'faltam' : abaEscolhida);

  function nota(c: CasaDoMes): string {
    if (c.dataVisita) return `visitada em ${formatarData(c.dataVisita)} · ${app.config.nomesDesfecho[c.desfecho!]}`;
    if (c.tentativa) return `${c.tentativa.desfecho === 'recusa' ? 'recusou' : 'ninguém em casa'} em ${formatarData(c.tentativa.data)}: voltar`;
    return 'ainda não visitada';
  }
</script>

{#if !somenteFaltam}<h1>Casas de {periodo.rotulo}</h1>{/if}

{#if total === 0}
  <p class="cartao">Ainda não há casas. Carregue a sua área em Ajustes.</p>
{:else}
  <div class="resumo" role="group" aria-label="Resumo">
    <button class="num faltam" class:ativo={aba === 'faltam'} aria-pressed={aba === 'faltam'} onclick={() => (abaEscolhida = 'faltam')}>
      <strong>{resumo.totalFaltam}</strong>
      <span>faltam</span>
    </button>
    <button class="num feitas" class:ativo={aba === 'visitadas'} aria-pressed={aba === 'visitadas'} onclick={() => (somenteFaltam ? ir('casas') : (abaEscolhida = 'visitadas'))}>
      <strong>{resumo.totalVisitadas}</strong>
      <span>já visitadas</span>
    </button>
  </div>
  <p class="suave pequeno">
    {aba === 'faltam'
      ? 'Casas que ainda não tiveram visita que conta neste mês. Toque numa casa para abrir.'
      : 'Casas com visita realizada ou ausente realizada neste mês. Toque numa casa para abrir.'}
  </p>

  {#each resumo.ruas as r (r.rua)}
    {@const casas = aba === 'faltam' ? r.faltam : r.visitadas}
    <section class="cartao" aria-label={r.rua}>
      <h2>{r.rua} <span class="suave pequeno">· {r.faltam.length} faltam · {r.visitadas.length} visitadas</span></h2>
      {#if casas.length === 0}
        <p class="ok">{aba === 'faltam' ? '✓ Todas as casas desta rua já foram visitadas.' : 'Nenhuma casa desta rua foi visitada ainda.'}</p>
      {:else}
        <ul class="lista">
          {#each casas as c (c.familia.id)}
            <li>
              <button class="item-link casa" class:voltar={!!c.tentativa} onclick={() => ir(`familia/${c.familia.id}`)}>
                <span class="numero">{c.familia.numero}{#if c.familia.complemento}<span class="comp">{c.familia.complemento}</span>{/if}</span>
                <span class="texto">
                  <strong>{responsavel(c.familia)}</strong>
                  <span class="suave pequeno">{nota(c)}</span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}

  <button class="item-link planejar" onclick={() => ir('mapa')}>
    <span><strong>Ver no mapa da área</strong><br /><span class="suave pequeno">todas as casas, coloridas pela situação no mês</span></span>
    <Icone nome="casa" />
  </button>
{/if}

<style>
  .resumo {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 10px;
  }
  .num {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-height: 72px;
    padding: 10px;
    border-radius: 14px;
    border: 2px solid var(--borda);
    background: var(--cartao);
    color: var(--texto);
    cursor: pointer;
  }
  .num strong {
    font-size: 1.9rem;
    line-height: 1.1;
  }
  .num.ativo {
    border-color: var(--primaria);
    background: var(--primaria-clara);
  }
  h2 {
    font-size: 1.05rem;
  }
  .casa {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .numero {
    display: flex;
    flex-direction: column;
    min-width: 64px;
    max-width: 64px;
    font-weight: 800;
    font-size: 1.1rem;
    line-height: 1.15;
  }
  .comp {
    font-size: 0.7rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .texto {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .voltar .texto .suave {
    color: var(--ausencia);
    font-weight: 600;
  }
  .ok {
    margin: 4px 0 0;
  }
  .planejar {
    margin-top: 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
</style>
