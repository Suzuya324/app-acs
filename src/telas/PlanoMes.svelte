<script lang="ts">
  // "Plano do mês": as casas divididas em trechos, com o que já foi feito e o que falta, e o trecho de hoje.
  import Icone from '../componentes/Icone.svelte';
  import { periodoDe } from '../lib/calendario';
  import { formatarData, hojeISO } from '../lib/datas';
  import { app, opcoesPainel, responsavel } from '../lib/estado.svelte';
  import { calcularPainel } from '../lib/meta';
  import { nivelDaFamilia } from '../lib/nivel';
  import { planoDoMes, type CasaDoPlano, type Trecho } from '../lib/plano-mes';
  import { ir, voltar } from '../lib/rotas.svelte';

  const hoje = hojeISO();
  const periodo = $derived(periodoDe(hoje, app.config.diaInicioPeriodo));
  const painel = $derived(calcularPainel(app.familias, app.visitas, hoje, app.config.metaMensal, opcoesPainel()));
  const casosAbertos = $derived(app.casos.filter((c) => !c.resolvidoEm));
  const plano = $derived(
    planoDoMes(
      app.familias,
      app.visitas,
      periodo,
      app.config.ruas,
      (f) => nivelDaFamilia(f, hoje, app.prioritarios, casosAbertos).nivel,
      painel.diasUteisRestantes,
    ),
  );
  let aberto = $state<number | null>(null);
  const abrir = (t: Trecho) => (aberto = aberto === t.numero ? null : t.numero);

  /** As que faltam primeiro (A antes), depois as feitas. */
  const ordemDasCasas = (t: Trecho) =>
    [...t.casas].sort((a, b) => Number(a.feita) - Number(b.feita) || Number(b.nivel === 'A') - Number(a.nivel === 'A'));

  function nota(c: CasaDoPlano): string {
    if (c.feita && c.dataVisita) return `feita em ${formatarData(c.dataVisita)}`;
    if (c.tentativa) return `${c.tentativa.desfecho === 'recusa' ? 'recusou' : 'ninguém em casa'} em ${formatarData(c.tentativa.data)}: voltar`;
    return 'falta';
  }
  const pct = (t: Trecho) => Math.round((t.feitas / Math.max(1, t.casas.length)) * 100);
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('inicio')}><Icone nome="voltar" /> Voltar</button>

<h1>Plano de {periodo.rotulo}</h1>
<button class="link-simples pequeno" onclick={() => ir('mapa-gps')}>🗺️ Ver as casas no mapa pelo GPS ›</button>

{#if plano.totalCasas === 0}
  <p class="cartao">Ainda não há casas. Carregue a sua área em Ajustes.</p>
{:else}
  <section class="cartao resumo" aria-label="Resumo do mês">
    <p>
      <strong>{plano.totalFeitas}</strong> de <strong>{plano.totalCasas}</strong> casas já visitadas ·
      <strong>{plano.totalFaltam}</strong> faltam
    </p>
    {#if plano.totalFaltam > 0}
      <p class="suave pequeno">
        {plano.diasRestantes} {plano.diasRestantes === 1 ? 'dia de campo' : 'dias de campo'} até o fim do mês ·
        <strong>~{plano.porDia} casas por dia</strong> para passar em todas
      </p>
    {:else}
      <p class="ok">✓ Todas as casas já tiveram visita que conta neste mês.</p>
    {/if}
  </section>

  {#if plano.hoje}
    <button class="cartao hoje" onclick={() => (aberto = plano.hoje!.numero)}>
      <span class="rotulo-hoje">Trecho de hoje</span>
      <strong>T{plano.hoje.numero} · {plano.hoje.rua}, nº {plano.hoje.faixa}</strong>
      <span class="pequeno">
        {plano.hoje.faltam} {plano.hoje.faltam === 1 ? 'casa falta' : 'casas faltam'}{#if plano.hoje.faltamA}, <span class="a">{plano.hoje.faltamA} de prioridade A</span> (comece por elas){/if}
      </span>
    </button>
  {/if}

  <p class="suave pequeno">
    Cada trecho tem mais ou menos um dia de rua, na ordem em que você anda. Toque num trecho para ver as casas.
  </p>

  {#each plano.trechos as t (t.numero)}
    <section class="cartao trecho" class:pronto={t.faltam === 0} class:eh-hoje={plano.hoje?.numero === t.numero}>
      <button class="cabeca" aria-expanded={aberto === t.numero} onclick={() => abrir(t)}>
        <span class="titulo">
          <strong>T{t.numero} · nº {t.faixa}</strong>
          <span class="suave pequeno">{t.rua}</span>
        </span>
        <span class="placar">
          {#if t.faltam === 0}
            <span class="ok">✓ feito</span>
          {:else}
            <strong>{t.faltam}</strong> <span class="pequeno">faltam</span>
            {#if t.faltamA}<span class="selo-a" title="Prioridade A que falta">A {t.faltamA}</span>{/if}
          {/if}
        </span>
      </button>
      <div class="barra" aria-label={`${t.feitas} de ${t.casas.length} feitas`}><span style={`width:${pct(t)}%`}></span></div>
      {#if aberto === t.numero}
        <ul class="lista">
          {#each ordemDasCasas(t) as c (c.familia.id)}
            <li>
              <button class="item-link casa" class:feita={c.feita} class:voltar={!!c.tentativa && !c.feita} onclick={() => ir(`familia/${c.familia.id}`)}>
                <span class="numero">{c.familia.numero}{#if c.familia.complemento}<span class="comp">{c.familia.complemento}</span>{/if}</span>
                <span class="texto">
                  <strong>{responsavel(c.familia)}{#if c.nivel === 'A' && !c.feita} <span class="selo-a">A</span>{/if}</strong>
                  <span class="suave pequeno">{c.feita ? '✓ ' : ''}{nota(c)}</span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}
{/if}

<style>
  .resumo p {
    margin: 0 0 4px;
  }
  .hoje {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    text-align: left;
    border: 2px solid var(--primaria);
    background: var(--primaria-clara);
    color: var(--texto);
    cursor: pointer;
  }
  .rotulo-hoje {
    font-size: 0.75rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--primaria);
  }
  .a {
    font-weight: 700;
  }
  .trecho {
    padding-bottom: 10px;
  }
  .trecho.eh-hoje {
    border-color: var(--primaria);
  }
  .trecho.pronto {
    opacity: 0.75;
  }
  .cabeca {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    width: 100%;
    background: none;
    border: 0;
    padding: 0;
    color: var(--texto);
    text-align: left;
    cursor: pointer;
    min-height: 48px;
  }
  .titulo {
    display: flex;
    flex-direction: column;
  }
  .placar {
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
  .placar strong {
    font-size: 1.4rem;
  }
  .selo-a {
    display: inline-block;
    margin-left: 4px;
    vertical-align: 2px;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--perigo);
    color: #fff;
    font-size: 0.75rem;
    font-weight: 800;
  }
  .barra {
    height: 6px;
    border-radius: 3px;
    background: var(--borda);
    overflow: hidden;
    margin-top: 6px;
  }
  .barra span {
    display: block;
    height: 100%;
    background: var(--primaria);
  }
  .lista {
    list-style: none;
    padding: 0;
    margin: 10px 0 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .casa {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .casa.feita {
    opacity: 0.6;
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
    color: var(--realizada);
    font-weight: 700;
  }
</style>
