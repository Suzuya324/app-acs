<script lang="ts">
  import Desfecho from '../componentes/Desfecho.svelte';
  import Icone from '../componentes/Icone.svelte';
  import MarcarRevisita from '../componentes/MarcarRevisita.svelte';
  import Prioridade from '../componentes/Prioridade.svelte';
  import Etiqueta from '../componentes/Etiqueta.svelte';
  import FotosDocumento from '../componentes/FotosDocumento.svelte';
  import { EDICAO_BASICA } from '../lib/edicao';
  import { fotosDaFamilia } from '../lib/fotos';
  import { etiquetasParaMostrar } from '../lib/prioritarios';
  import { ultimaAnotacao } from '../lib/anotacoes';
  import { idadeTexto } from '../lib/dados-ficticios';
  import { formatarData, formatarDataLonga, hojeISO } from '../lib/datas';
  import {
    app,
    cancelarRevisita,
    enderecoCurto,
    familiaPorId,
    historicoDaFamilia,
    marcarLocalDaCasa,
    mostrarAviso,
    registrarAusencia,
    revisitasAbertas,
  } from '../lib/estado.svelte';
  import { prontuarioIncompleto } from '../lib/pendencias';
  import { PRECISAO_MAXIMA_CASA, pegarPosicao } from '../lib/gps';
  import { NOMES_CATEGORIA_CASO, NOMES_GRUPO, NOMES_SITUACAO_CASA, NOMES_SITUACAO_MORADOR } from '../lib/rotulos';
  import { ir, voltar } from '../lib/rotas.svelte';

  let { id }: { id: string } = $props();
  const hoje = hojeISO();
  const familia = $derived(familiaPorId(id));
  const visitas = $derived(
    app.visitas.filter((v) => v.familiaId === id).sort((a, b) => b.data.localeCompare(a.data)),
  );
  const atuais = $derived(familia?.moradores.filter((m) => m.situacao === 'mora') ?? []);
  const antigos = $derived(familia?.moradores.filter((m) => m.situacao !== 'mora') ?? []);
  const historico = $derived(historicoDaFamilia(id));
  const fotos = $derived(familia && !EDICAO_BASICA ? fotosDaFamilia(app.fotos, familia) : []);
  const prios = $derived(app.prioritarios.filter((p) => p.familiaId === id).sort((a, b) => a.nivel.localeCompare(b.nivel)));
  const casos = $derived(app.casos.filter((c) => c.familiaId === id).sort((a, b) => Number(!!a.resolvidoEm) - Number(!!b.resolvidoEm) || b.atualizadoEm.localeCompare(a.atualizadoEm)));
  let aberta = $state<string | null>(null);
  let confirmandoAusencia = $state(false);
  let marcandoRevisita = $state(false);
  const revisitas = $derived(app.revisitas && revisitasAbertas(id));
  async function cancelar(rid: string, motivo: string) {
    if (!confirm(`Cancelar a revisita “${motivo}”?`)) return;
    await cancelarRevisita(rid);
    mostrarAviso('Revisita cancelada');
  }
  let dataAusencia = $state(hoje);

  async function confirmarAusencia() {
    await registrarAusencia(id, dataAusencia);
    confirmandoAusencia = false;
    dataAusencia = hoje;
    mostrarAviso('Ausência registrada ✓ Vai para “Revisitar” e para a fila do Fast.', 3500);
    app.proximaDepoisDe = id;
  }

  function quando(iso: string): string {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  let marcandoLocal = $state(false);
  async function marcarAqui() {
    if (!familia) return;
    marcandoLocal = true;
    const p = await pegarPosicao();
    marcandoLocal = false;
    if (!p) return mostrarAviso('Não consegui pegar a localização. Veja se o GPS está ligado e se o app tem permissão.', 5000);
    if (p.precisao > PRECISAO_MAXIMA_CASA) return mostrarAviso(`O GPS está impreciso agora (±${p.precisao} m). Tente de novo em lugar aberto.`, 5000);
    await marcarLocalDaCasa(familia.id, p);
    mostrarAviso(`Casa marcada no mapa ✓ (±${p.precisao} m)`, 3500);
  }
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('busca')}><Icone nome="voltar" /> Voltar</button>

{#if !familia}
  <p>Família não encontrada.</p>
{:else}
  <section class="cartao">
    <div class="cabecalho">
      <h1>{familia.rua}, {familia.numero}</h1>
      <button class="botao secundario pequeno" onclick={() => ir(`editar-familia/${familia.id}`)}>Editar</button>
    </div>
    {#if familia.complemento}<p class="suave">{familia.complemento}</p>{/if}
    <dl class="dados">
      <div><dt>Prontuário</dt><dd>{familia.prontuario || '—'}</dd></div>
      <div><dt>Colmeia</dt><dd>{familia.colmeia || '—'}</dd></div>
      <div><dt>Casa</dt><dd>{NOMES_SITUACAO_CASA[familia.situacaoCasa]}</dd></div>
    </dl>
    {#if !familia.prontuario}
      <p class="alerta">Prontuário em branco: completar quando possível.</p>
    {:else if prontuarioIncompleto(familia.prontuario)}
      <p class="alerta">Prontuário incompleto: completar quando possível.</p>
    {/if}
    {#if familia.referencia}<p class="pequeno">📍 {familia.referencia}</p>{/if}
    {#if familia.telefone || familia.melhorHorario}
      <p class="contato pequeno">
        {#if familia.telefone}📞 {#each familia.telefone.split(/[;,/]|\s{2,}/).map((t) => t.trim()).filter(Boolean) as tel, i (i)}{#if i} · {/if}{#if tel.replace(/\D/g, '').length >= 8}<a href="tel:{tel.replace(/[^\d+]/g, '')}">{tel}</a>{:else}{tel}{/if}{/each}{/if}
        {#if familia.melhorHorario}{familia.telefone ? ' · ' : ''}🕒 {familia.melhorHorario}{/if}
      </p>
    {/if}
    {#if familia.obs}<p class="obs"><strong>Obs.:</strong> {familia.obs}</p>{/if}
    {#if familia.atencao}<p class="alerta atencao"><strong>Atenção:</strong> {familia.atencao}</p>{/if}
    <div class="local-casa">
      {#if familia.local}
        <span class="pequeno">🗺️ No mapa desde {formatarData(familia.local.em.slice(0, 10))} (±{familia.local.precisao} m)</span>
        <button class="link-simples pequeno" onclick={() => ir(`mapa-gps/${familia!.id}`)}>ver no mapa</button>
      {/if}
      <button class="link-simples pequeno" disabled={marcandoLocal} onclick={marcarAqui}>
        {marcandoLocal ? 'pegando o GPS…' : familia.local ? 'marcar de novo aqui' : '📍 Marcar a casa aqui (estou na porta)'}
      </button>
    </div>
  </section>

  {#if prios.length}
    <section class="cartao prios">
      <h2>Prioritários desta casa</h2>
      <ul class="lista">
        {#each prios as p (p.id)}
          <li>
            <button class="item-link prio" onclick={() => ir(`prioritarios/${p.id}`)}>
              <span class="bola nivel-{p.nivel}" aria-label="Nível {p.nivel}"></span>
              <span>
                <strong>{p.nome.split(' ')[0]}</strong> <span class="suave pequeno">· nível {p.nivel}</span>
                {#if p.obito}<span class="obito"> · óbito a confirmar</span>{/if}<br />
                <span class="etqs">{#each etiquetasParaMostrar(p, hoje) as e (e)}<Etiqueta {e} />{/each}</span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if familia.situacaoCasa === 'habitada'}<Prioridade {familia} />{/if}

  <section class="cartao">
    <div class="cabecalho">
      <h2>Casos ({casos.filter((c) => !c.resolvidoEm).length})</h2>
      <button class="botao secundario pequeno" onclick={() => ir(`caso/${familia.id}`)}>Abrir caso</button>
    </div>
    {#if casos.length === 0}
      <p class="suave pequeno">Nenhum caso. Use para situações que precisam de acompanhamento (urgente, importante, social/cadastro ou para levar à equipe).</p>
    {/if}
    <ul class="lista">
      {#each casos as c (c.id)}
        <li>
          <button class="item-link caso-fam" class:resolvido={!!c.resolvidoEm} onclick={() => ir(`caso/${familia.id}/${c.id}`)}>
            <strong>{NOMES_CATEGORIA_CASO[c.categoria]}{c.resolvidoEm ? ' (resolvido)' : ''}:</strong> {c.titulo}<br />
            <span class="suave pequeno">{c.texto.slice(0, 140)}{c.texto.length > 140 ? '…' : ''}</span>
          </button>
        </li>
      {/each}
    </ul>
  </section>

  {#if familia.situacaoCasa === 'habitada'}
    <button class="botao largo grande" onclick={() => ir(`vd/${familia.id}`)}>
      <Icone nome="mais" /> {app.rascunho?.familiaId === familia.id && !app.rascunho.visitaId ? 'Continuar visita' : 'Registrar visita'}
    </button>
    <button class="botao secundario largo sem-novidade" onclick={() => ir(`vd-rapida/${familia.id}`)}>⚡ VD sem novidade (rápida)</button>
    {#if !confirmandoAusencia}
      <button class="botao secundario largo ausencia" onclick={() => (confirmandoAusencia = true)}>Ninguém em casa</button>
    {:else}
      <section class="cartao confirmar-ausencia">
        <p><strong>Registrar “{app.config.nomesDesfecho.ausencia_completa}”</strong> em {enderecoCurto(familia)}?</p>
        <label class="campo">
          <span>Data</span>
          <input type="date" bind:value={dataAusencia} max={hoje} />
        </label>
        <p class="data-aus">{dataAusencia ? formatarDataLonga(dataAusencia, true) : ''}{dataAusencia === hoje ? ' (hoje)' : ''}</p>
        <div class="linha-botoes">
          <button class="botao secundario" onclick={() => (confirmandoAusencia = false)}>Cancelar</button>
          <button class="botao" onclick={confirmarAusencia} disabled={!dataAusencia}>Confirmar</button>
        </div>
      </section>
    {/if}
  {/if}

  <section class="cartao">
    <h2>Revisitas marcadas ({revisitas.length})</h2>
    {#each revisitas as r (r.id)}
      {@const atrasada = r.ate < hoje}
      <div class="revisita" class:atrasada>
        <span>
          <strong>{r.motivo}</strong><br />
          <span class="pequeno">{atrasada ? 'atrasada: era até' : r.ate === hoje ? 'hoje,' : 'até'} {formatarDataLonga(r.ate)}</span>
        </span>
        <button class="botao secundario pequeno" onclick={() => cancelar(r.id, r.motivo)}>Cancelar</button>
      </div>
    {/each}
    {#if revisitas.length}
      <p class="suave pequeno">Ao registrar a visita, marque “feito nesta visita”.</p>
    {/if}
    {#if marcandoRevisita}
      <MarcarRevisita familiaId={familia.id} aoTerminar={() => (marcandoRevisita = false)} />
    {:else}
      <button class="botao secundario largo" onclick={() => (marcandoRevisita = true)}><Icone nome="mais" /> Marcar revisita</button>
    {/if}
  </section>

  <section class="cartao">
    <h2>Moradores ({atuais.length})</h2>
    <ul class="lista">
      {#each atuais as m (m.id)}
        {@const ult = ultimaAnotacao(m.id, familia.id, app.visitas)}
        <li>
          <button class="morador" onclick={() => ir(`pessoa/${familia.id}/${m.id}`)}>
            <span class="nome">
              <Icone nome="pessoa" tamanho={20} />
              <strong>{m.nome}</strong>
              {#if m.id === familia.responsavelId}<span class="resp">responsável</span>{/if}
            </span>
            <span class="suave pequeno">
              {m.sexo === 'F' ? 'Feminino' : m.sexo === 'M' ? 'Masculino' : 'Sexo não informado'} ·
              {#if m.nascimento}{idadeTexto(m, hoje)} ({formatarData(m.nascimento)}){:else}<span class="falta-dado">sem data de nascimento</span>{/if}
            </span>
            {#if m.grupos.length}
              <span>{#each m.grupos as g (g)}<span class="grupo">{NOMES_GRUPO[g]}</span>{/each}</span>
            {/if}
            {#if ult}<span class="ult pequeno">📝 {formatarData(ult.data).slice(0, 5)}: {ult.texto.length > 90 ? `${ult.texto.slice(0, 90)}…` : ult.texto}</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
    {#if atuais.length === 0}<p class="suave">Nenhum morador.</p>{/if}
    <button class="botao secundario largo" onclick={() => ir(`morador/${familia.id}/novo`)}><Icone nome="mais" /> Adicionar morador</button>

    {#if antigos.length}
      <details class="antigos">
        <summary>Não moram mais aqui ({antigos.length})</summary>
        <ul class="lista">
          {#each antigos as m (m.id)}
            <li>
              <button class="morador inativo" onclick={() => ir(`morador/${familia.id}/${m.id}`)}>
                <strong>{m.nome}</strong>
                <span class="suave pequeno">
                  {NOMES_SITUACAO_MORADOR[m.situacao]}{m.situacaoDesde ? ` desde ${formatarData(m.situacaoDesde)}` : ''}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  </section>

  {#if !EDICAO_BASICA}
    <FotosDocumento {familia} {fotos} />
  {/if}

  <section class="cartao">
    <h2>Visitas ({visitas.length})</h2>
    {#if visitas.length === 0}
      <p class="suave">Nenhuma visita registrada.</p>
    {/if}
    <ul class="lista">
      {#each visitas.slice(0, 10) as v (v.id)}
        <li class="visita">
          <button class="cab-visita" onclick={() => (aberta = aberta === v.id ? null : v.id)} aria-expanded={aberta === v.id}>
            <span><strong>{formatarData(v.data)}</strong></span>
            <Desfecho valor={v.desfecho} />
          </button>
          {#if aberta === v.id}
            {#if v.relato}<p class="relato">{v.relato}</p>{:else}<p class="suave">(sem relato)</p>{/if}
            {#if v.observacao && !v.relato}<p class="suave pequeno">{v.observacao}</p>{/if}
            <p class="suave pequeno">Motivo: {v.motivo} · {v.lancadaNoFast ? 'lançada no Fast' : 'pendente no Fast'}</p>
            <button class="botao secundario pequeno corrigir" onclick={() => ir(`vd/${familia.id}/${v.id}`)}>Corrigir esta VD</button>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  {#if familia.relatosAnteriores?.length}
    {@const relatos = [...familia.relatosAnteriores].sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''))}
    <section class="cartao">
      <details open={relatos.length <= 3}>
        <summary>Relatos anteriores ({relatos.length})</summary>
        <p class="suave pequeno">Trazidos do {relatos[0].origem}. Só para consulta: não contam como VD.</p>
        <ul class="lista">
          {#each relatos as r (r.id)}
            <li class="relato-ant"><strong>{r.titulo}</strong><p class="relato">{r.texto}</p></li>
          {/each}
        </ul>
      </details>
    </section>
  {/if}

  <section class="cartao">
    <details>
      <summary>Histórico de alterações ({historico.length})</summary>
      {#if historico.length === 0}
        <p class="suave">Nenhuma alteração registrada.</p>
      {/if}
      <ul class="lista historico">
        {#each historico as h (h.id)}
          <li><span class="suave pequeno">{quando(h.quando)}</span><br />{h.texto}</li>
        {/each}
      </ul>
    </details>
  </section>
{/if}

<style>
  .voltar {
    margin-bottom: 12px;
  }
  .atencao {
    margin-top: 8px;
  }
  .ult {
    color: var(--texto-suave);
    overflow-wrap: anywhere;
  }
  .prio {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .bola {
    flex: 0 0 14px;
    height: 14px;
    margin-top: 5px;
    border-radius: 50%;
    background: var(--borda);
  }
  .bola.nivel-A {
    background: var(--perigo);
  }
  .bola.nivel-B {
    background: var(--ausencia);
  }
  .etqs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 4px;
  }
  .obito {
    color: var(--perigo);
    font-weight: 800;
  }
  .caso-fam.resolvido {
    opacity: 0.6;
  }
  .relato-ant {
    padding: 10px 0;
    border-bottom: 1px solid var(--borda);
  }
  .relato-ant .relato {
    margin: 4px 0 0;
    white-space: pre-wrap;
  }
  .cabecalho {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
  }
  .dados {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin: 8px 0;
  }
  .dados dt {
    font-size: 0.8rem;
    color: var(--texto-suave);
  }
  .dados dd {
    margin: 0;
    font-weight: 700;
  }
  .obs {
    margin-top: 8px;
  }
  .grande {
    min-height: 64px;
    font-size: 1.2rem;
    margin-bottom: 10px;
  }
  .revisita {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px solid var(--borda);
  }
  .revisita.atrasada strong,
  .revisita.atrasada .pequeno {
    color: var(--perigo);
  }
  .sem-novidade {
    margin-top: 10px;
  }
  .ausencia {
    margin-bottom: 14px;
  }
  .confirmar-ausencia {
    border: 2px solid var(--ausencia);
  }
  .data-aus {
    font-weight: 700;
    margin-top: -6px;
  }
  .corrigir {
    margin: 4px 0 12px;
  }
  .morador {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    text-align: left;
    background: none;
    border: 0;
    border-bottom: 1px solid var(--borda);
    padding: 12px 0;
    cursor: pointer;
    min-height: 56px;
  }
  .morador.inativo {
    opacity: 0.75;
  }
  .nome {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .resp {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 1px 8px;
    border-radius: 999px;
    border: 2px solid var(--primaria);
    color: var(--primaria);
  }
  .falta-dado {
    color: var(--ausencia);
    font-weight: 700;
  }
  .antigos {
    margin-top: 14px;
  }
  .visita {
    border-bottom: 1px solid var(--borda);
  }
  .visita:last-child {
    border-bottom: 0;
  }
  .cab-visita {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    min-height: 52px;
    background: none;
    border: 0;
    padding: 6px 0;
    cursor: pointer;
    gap: 8px;
  }
  .historico li {
    padding: 8px 0;
    border-bottom: 1px solid var(--borda);
  }
  .local-casa {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    margin-top: 6px;
  }
</style>
