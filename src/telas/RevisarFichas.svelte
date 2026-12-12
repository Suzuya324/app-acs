<script lang="ts">
  import Icone from '../componentes/Icone.svelte';
  import { sugestoesDasVDs, type SugestaoDasVDs } from '../lib/anotacoes';
  import { sugestoesDaCasa, type SugestaoDaCasaAchada } from '../lib/dados-da-casa';
  import { formatarData, hojeISO } from '../lib/datas';
  import { aplicarSugestoesDasVDs, app, enderecoCurto, mostrarAviso, mostrarSugestoesEscondidas } from '../lib/estado.svelte';
  import { ir, voltar } from '../lib/rotas.svelte';
  import type { Familia } from '../lib/tipos';

  const lista = $derived(sugestoesDasVDs(app.familias, app.visitas, app.casos, app.config.sugestoesEscondidas ?? []));
  /** Dados da casa: telefone, situação da casa e pessoa nova para cadastrar. */
  const daCasa = $derived(sugestoesDaCasa(app.familias, app.visitas, app.casos, hojeISO(), app.config.sugestoesEscondidas ?? []));
  const total = $derived(lista.length + daCasa.length);
  /** O que o ACS tocou em cada sugestão: atualizar a ficha ou "não é". */
  let decisao = $state<Record<string, 'sim' | 'nao'>>({});
  let salvando = $state(false);

  const porCasa = $derived.by(() => {
    const mapa = new Map<string, { familia: Familia; itens: SugestaoDasVDs[]; daCasa: SugestaoDaCasaAchada[] }>();
    for (const s of lista) {
      const c = mapa.get(s.familia.id) ?? { familia: s.familia, itens: [], daCasa: [] };
      c.itens.push(s);
      mapa.set(s.familia.id, c);
    }
    for (const s of daCasa) {
      const c = mapa.get(s.familia.id) ?? { familia: s.familia, itens: [], daCasa: [] };
      c.daCasa.push(s);
      mapa.set(s.familia.id, c);
    }
    return [...mapa.values()].sort((a, b) => enderecoCurto(a.familia).localeCompare(enderecoCurto(b.familia), 'pt-BR', { numeric: true }));
  });
  const confirmadas = $derived(lista.filter((s) => decisao[s.chave] === 'sim'));
  const confirmadasCasa = $derived(daCasa.filter((s) => decisao[s.chave] === 'sim' && s.sugestao.tipo !== 'pessoaNova'));
  const naoE = $derived([...lista, ...daCasa].filter((s) => decisao[s.chave] === 'nao').map((s) => s.chave));
  const nConfirmadas = $derived(confirmadas.length + confirmadasCasa.length);
  const escondidas = $derived((app.config.sugestoesEscondidas ?? []).filter((k) => !/\|[prc]-/.test(k)).length);

  function tocar(chave: string, valor: 'sim' | 'nao') {
    if (decisao[chave] === valor) delete decisao[chave];
    else decisao[chave] = valor;
  }

  /** Marca "Atualizar" em todas as sugestões da casa (as marcadas "Não é" ficam como estão). Tocar de novo desmarca. */
  type Item = { chave: string; sugestao: { tipo: string } };
  /** O que dá para marcar "Atualizar" numa casa ("pessoa nova" se faz pelo cadastro, não aqui). */
  const marcaveis = (casa: { itens: SugestaoDasVDs[]; daCasa: SugestaoDaCasaAchada[] }): Item[] =>
    [...casa.daCasa.filter((s) => s.sugestao.tipo !== 'pessoaNova'), ...casa.itens];
  function todasDaCasa(itens: Item[]) {
    const abertas = itens.filter((s) => decisao[s.chave] !== 'nao');
    const todas = abertas.every((s) => decisao[s.chave] === 'sim');
    for (const s of abertas) {
      if (todas) delete decisao[s.chave];
      else decisao[s.chave] = 'sim';
    }
  }
  const todasMarcadas = (itens: Item[]) => itens.filter((s) => decisao[s.chave] !== 'nao').every((s) => decisao[s.chave] === 'sim');

  async function salvar() {
    if (!nConfirmadas && !naoE.length) return;
    salvando = true;
    try {
      const n = new Set([...confirmadas.map((s) => s.morador.id), ...confirmadasCasa.map((s) => s.familia.id)]).size;
      await aplicarSugestoesDasVDs($state.snapshot(confirmadas) as SugestaoDasVDs[], naoE, $state.snapshot(confirmadasCasa) as SugestaoDaCasaAchada[]);
      mostrarAviso(n ? `${n} ${n === 1 ? 'ficha atualizada' : 'fichas atualizadas'} ✓` : 'Pronto ✓');
      decisao = {};
    } finally {
      salvando = false;
    }
  }

  const curto = (t: string, max = 220) => (t.length > max ? `${t.slice(0, max).trimEnd()}…` : t);
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('ajustes')}><Icone nome="voltar" /> Voltar</button>

<h1>Atualizar fichas pelas VDs já feitas</h1>
<p class="suave">
  Li o que você já escreveu: as VDs (os relatos trazidos do Sistema de Visitas e as observações das VDs do app), os relatos
  antigos e os casos. Abaixo está o que daria para atualizar na ficha de cada pessoa e da casa (telefone, situação
  da casa, pessoa nova para cadastrar). <strong>Nada muda sem você tocar em
  “Atualizar”.</strong>
</p>

{#if !total}
  <section class="cartao destaque">
    <p><strong>Nada novo para atualizar.</strong> As fichas já estão de acordo com o que foi escrito nas VDs.</p>
  </section>
{:else}
  <section class="cartao destaque">
    <p><strong>{total}</strong> {total === 1 ? 'atualização encontrada' : 'atualizações encontradas'} em {porCasa.length} {porCasa.length === 1 ? 'casa' : 'casas'}.</p>
    <p class="suave pequeno">
      Toque em <strong>Atualizar</strong> no que estiver certo e em <strong>Não é</strong> no que estiver errado (não aparece mais).
      Para aceitar tudo de uma casa, use <strong>Atualizar as N</strong> ao lado do endereço (leia antes: nada é salvo sem
      o botão de baixo). O que você não tocar fica para depois.
    </p>
  </section>

  {#each porCasa as casa (casa.familia.id)}
    <section class="cartao">
      <div class="topo-casa">
        <button class="item-link casa" onclick={() => ir(`familia/${casa.familia.id}`)}>{enderecoCurto(casa.familia)}</button>
        {#if marcaveis(casa).length > 1 && marcaveis(casa).some((s) => decisao[s.chave] !== 'nao')}
          <button class="botao secundario pequeno" aria-pressed={todasMarcadas(marcaveis(casa))} onclick={() => todasDaCasa(marcaveis(casa))}>
            {todasMarcadas(marcaveis(casa)) ? '✓ Todas marcadas' : `Atualizar as ${marcaveis(casa).filter((s) => decisao[s.chave] !== 'nao').length}`}
          </button>
        {/if}
      </div>
      {#each casa.daCasa as s (s.chave)}
        <div class="sugestao" class:sim={decisao[s.chave] === 'sim'} class:nao={decisao[s.chave] === 'nao'}>
          <p class="titulo"><strong>{s.texto}</strong></p>
          {#each s.provas as p (p.frase)}
            <div class="prova">
              <span class="suave pequeno">{p.origem}</span>
              <p>“{curto(p.frase)}”</p>
            </div>
          {/each}
          <div class="linha-botoes">
            {#if s.sugestao.tipo === 'pessoaNova'}
              <button class="botao pequeno" onclick={() => ir(`morador/${s.familia.id}/novo`)}>Cadastrar</button>
            {:else}
              <button class="botao pequeno" class:secundario={decisao[s.chave] !== 'sim'} aria-pressed={decisao[s.chave] === 'sim'} onclick={() => tocar(s.chave, 'sim')}>
                {decisao[s.chave] === 'sim' ? '✓ ' : ''}Atualizar
              </button>
            {/if}
            <button class="botao pequeno" class:secundario={decisao[s.chave] !== 'nao'} aria-pressed={decisao[s.chave] === 'nao'} onclick={() => tocar(s.chave, 'nao')}>
              {decisao[s.chave] === 'nao' ? '✕ ' : ''}Não é
            </button>
          </div>
        </div>
      {/each}
      {#each casa.itens as s (s.chave)}
        <div class="sugestao" class:sim={decisao[s.chave] === 'sim'} class:nao={decisao[s.chave] === 'nao'}>
          <p class="titulo"><strong>{s.sugestao.texto}</strong></p>
          {#each s.provas.slice(0, 2) as p (p.frase)}
            <div class="prova">
              <span class="suave pequeno">{p.origem}{p.data && !p.origem.includes(formatarData(p.data).slice(0, 5)) ? ` · ${formatarData(p.data)}` : ''}</span>
              <p>“{curto(p.frase)}”</p>
              {#if p.trecho.length > p.frase.length + 10}
                <details><summary class="suave pequeno">Ver o texto todo</summary><p class="pequeno">{p.trecho}</p></details>
              {/if}
            </div>
          {/each}
          {#if s.provas.length > 2}<p class="suave pequeno">e em mais {s.provas.length - 2} {s.provas.length - 2 === 1 ? 'texto' : 'textos'}</p>{/if}
          <div class="linha-botoes">
            <button class="botao pequeno" class:secundario={decisao[s.chave] !== 'sim'} aria-pressed={decisao[s.chave] === 'sim'} onclick={() => tocar(s.chave, 'sim')}>
              {decisao[s.chave] === 'sim' ? '✓ ' : ''}Atualizar
            </button>
            <button class="botao pequeno" class:secundario={decisao[s.chave] !== 'nao'} aria-pressed={decisao[s.chave] === 'nao'} onclick={() => tocar(s.chave, 'nao')}>
              {decisao[s.chave] === 'nao' ? '✕ ' : ''}Não é
            </button>
          </div>
        </div>
      {/each}
    </section>
  {/each}

  <div class="rodape">
    <button class="botao largo" disabled={salvando || (!nConfirmadas && !naoE.length)} onclick={salvar}>
      {#if nConfirmadas || naoE.length}
        Salvar ({nConfirmadas} {nConfirmadas === 1 ? 'atualização' : 'atualizações'}{naoE.length ? `, ${naoE.length} “não é”` : ''})
      {:else}
        Toque em Atualizar ou Não é
      {/if}
    </button>
  </div>
{/if}

{#if escondidas}
  <p class="suave pequeno centro">
    {escondidas} {escondidas === 1 ? 'sugestão marcada' : 'sugestões marcadas'} como “não é”.
    <button class="item-link inline" onclick={() => mostrarSugestoesEscondidas()}>Mostrar de novo</button>
  </p>
{/if}

<style>
  .voltar {
    margin-bottom: 12px;
  }
  .casa {
    font-weight: 700;
  }
  .topo-casa {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }
  .sugestao {
    border-top: 1px solid var(--borda);
    padding: 12px 0 4px;
  }
  .sugestao.sim .titulo {
    color: var(--realizada);
  }
  .sugestao.nao {
    opacity: 0.55;
  }
  .titulo {
    margin: 0 0 6px;
  }
  .prova {
    border-left: 3px solid var(--borda);
    padding-left: 10px;
    margin: 6px 0;
  }
  .prova p {
    margin: 2px 0;
  }
  .linha-botoes {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .linha-botoes .botao {
    flex: 1;
  }
  .rodape {
    position: sticky;
    bottom: calc(56px + env(safe-area-inset-bottom));
    padding: 8px 0 22px;
    background: var(--fundo);
  }
  .inline {
    display: inline;
    padding: 0;
    text-decoration: underline;
  }
</style>
