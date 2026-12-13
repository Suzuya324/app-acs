<script lang="ts">
  // "Ditar o dia inteiro": um texto só com as casas do dia ("Acácias 90: … número 92: …"), separado por casa.
  // Cada casa pode ser aberta na Nova VD (já preenchida) ou salva direto na fila do Fast.
  import DicaDitado from '../componentes/DicaDitado.svelte';
  import Icone from '../componentes/Icone.svelte';
  import { diferencaDias, formatarDataLonga, hojeISO } from '../lib/datas';
  import { diaDitado, deixarParaAVD } from '../lib/dia-ditado-estado.svelte';
  import { resumoDaCasa, separarDia, visitaDaCasa, type CasaDoDia } from '../lib/dia-ditado';
  import { frases } from '../lib/anotacoes';
  import { motivoDaFrase } from '../lib/casos-auto';
  import { app, enderecoCurto, mostrarAviso, salvarVisitasDoDia } from '../lib/estado.svelte';
  import { ir, voltar } from '../lib/rotas.svelte';

  const hoje = hojeISO();
  if (!diaDitado.data) diaDitado.data = hoje;

  const dia = $derived(diaDitado.texto.trim() ? separarDia(diaDitado.texto, app.familias) : null);
  /** Já tem VD desta casa neste dia? */
  const jaTem = (fid: string) => app.visitas.some((v) => v.familiaId === fid && v.data === diaDitado.data);
  /** Algo dito que abriria um caso (ferida, P.A. muito alta…): melhor abrir a VD e conferir. */
  function alerta(c: CasaDoDia): string {
    const textos = [...Object.values(c.leitura.anotacoes), c.leitura.observacao];
    for (const t of textos) for (const fr of frases(t)) if (motivoDaFrase(fr)) return fr;
    const pa = Object.values(c.leitura.sinais).map((s) => s.pa).find(Boolean);
    if (pa) {
      const [a, b] = pa.split('/').map(Number);
      if (a >= 180 || b >= 110) return `P.A. ${pa}`;
    }
    return '';
  }
  /** Casas que o ACS tirou do "salvar todas". */
  let tiradas = $state<string[]>([]);
  const paraSalvar = $derived(
    (dia?.casas ?? []).filter((c) => !jaTem(c.familia.id) && !alerta(c) && !tiradas.includes(c.familia.id)),
  );
  let salvando = $state(false);

  function abrir(c: CasaDoDia) {
    deixarParaAVD({ familiaId: c.familia.id, data: diaDitado.data, texto: c.texto });
    ir(`vd/${c.familia.id}`);
  }

  function alternar(fid: string) {
    tiradas = tiradas.includes(fid) ? tiradas.filter((x) => x !== fid) : [...tiradas, fid];
  }

  async function salvarTodas() {
    if (!paraSalvar.length || salvando) return;
    salvando = true;
    try {
      const data = diaDitado.data;
      const vs = paraSalvar.map((c, k) => {
        const anterior = app.visitas
          .filter((v) => v.familiaId === c.familia.id && v.data < data && diferencaDias(v.data, data) <= 30)
          .sort((a, b) => b.data.localeCompare(a.data))[0];
        return visitaDaCasa(c, {
          data,
          motivo: app.config.motivoPadrao,
          motivoPadrao: app.config.motivoPadrao,
          contador: app.visitas.length + k,
          nomeCompleto: app.config.relatoNomeCompleto,
          anterior: anterior ? { data: anterior.data, desfecho: anterior.desfecho } : undefined,
        });
      });
      await salvarVisitasDoDia(vs);
      const sobraram = (dia?.casas.length ?? 0) - vs.length;
      mostrarAviso(`${vs.length} ${vs.length === 1 ? 'VD salva' : 'VDs salvas'} na fila do Fast ✓${sobraram ? ` Faltam ${sobraram} para abrir e conferir.` : ''}`, 4000);
      if (!sobraram && !dia?.semCasa.length) {
        diaDitado.texto = '';
        ir('fila');
      }
    } finally {
      salvando = false;
    }
  }
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('dia')}><Icone nome="voltar" /> Voltar</button>

<h1>Ditar o dia inteiro</h1>

<section class="cartao">
  <p class="suave pequeno">
    Fale as casas do dia em um texto só. Para cada casa, diga a <strong>rua e o número</strong> e depois a visita. Para a
    próxima casa da mesma rua, basta dizer <strong>"número 92"</strong>.
  </p>
  <p class="suave pequeno exemplo">Ex.: "Acácias 90: Maria pressão 13 por 8, tomando a losartana. Número 92, casa fechada. Ipê 15: família bem, orientei sobre a dengue."</p>
  <label class="campo">
    <span>Data das visitas</span>
    <input type="date" bind:value={diaDitado.data} max={hoje} />
  </label>
  {#if diaDitado.data && diaDitado.data !== hoje}<p class="alerta">Atenção: {formatarDataLonga(diaDitado.data, true)}, não é hoje.</p>{/if}
  <textarea rows="7" bind:value={diaDitado.texto} placeholder="Fale ou escreva aqui as casas do dia"></textarea>
  <DicaDitado />
</section>

{#if dia}
  {#if dia.casas.length}
    <section class="cartao">
      <h2>{dia.casas.length} {dia.casas.length === 1 ? 'casa' : 'casas'}</h2>
      <ul class="lista casas">
        {#each dia.casas as c (c.familia.id)}
          {@const ja = jaTem(c.familia.id)}
          {@const al = alerta(c)}
          <li>
            <strong>{enderecoCurto(c.familia)}</strong>
            <span class="pequeno">{resumoDaCasa(c)}</span>
            {#if ja}
              <span class="pequeno suave">Já tem VD desta casa neste dia.</span>
            {:else if al}
              <span class="pequeno alerta">Abra e confira: “{al}” pode virar caso.</span>
            {/if}
            <div class="linha-botoes">
              <button class="botao secundario pequeno" onclick={() => abrir(c)}>Abrir e conferir</button>
              {#if !ja && !al}
                <label class="pequeno marcar">
                  <input type="checkbox" checked={!tiradas.includes(c.familia.id)} onchange={() => alternar(c.familia.id)} />
                  Salvar direto
                </label>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
      {#if paraSalvar.length}
        <button class="botao largo" disabled={salvando} onclick={salvarTodas}>
          {salvando ? 'Salvando…' : `Salvar ${paraSalvar.length} ${paraSalvar.length === 1 ? 'VD' : 'VDs'} na fila do Fast`}
        </button>
        <p class="suave pequeno">O relato é montado como na Nova VD. Dá para corrigir cada uma depois, na Fila. Desfaz com “Desfazer”.</p>
      {/if}
    </section>
  {/if}
  {#if dia.semCasa.length}
    <section class="cartao">
      <h2>Não achei a casa destes pedaços</h2>
      <p class="suave pequeno">Confira a rua e o número (como estão no app). Se o número tem mais de uma casa, fale o complemento logo depois, ex.: "número 7 casa 2".</p>
      <ul class="lista">
        {#each dia.semCasa as t, k (k)}<li class="pequeno">{t.length > 160 ? `${t.slice(0, 160)}…` : t}</li>{/each}
      </ul>
    </section>
  {/if}
  {#if !dia.casas.length && !dia.semCasa.length}
    <p class="suave">Ainda não achei nenhuma casa. Fale a rua e o número de cada casa.</p>
  {/if}
{/if}

<style>
  textarea {
    width: 100%;
    margin-top: 8px;
  }
  .exemplo {
    font-style: italic;
  }
  .casas li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 0;
    border-bottom: 1px solid var(--borda);
  }
  .linha-botoes {
    display: flex;
    gap: 12px;
    align-items: center;
    flex-wrap: wrap;
  }
  .marcar {
    display: flex;
    gap: 6px;
    align-items: center;
  }
</style>
