<script lang="ts">
  // Mapa das casas pela localização (GPS): cada casa marcada vira um ponto, colorido pela situação no mês,
  // e o caminho das VDs de hoje aparece numerado. O desenho das ruas é opcional (usa internet).
  import { untrack } from 'svelte';
  import Icone from '../componentes/Icone.svelte';
  import { periodoDe } from '../lib/calendario';
  import { casasDoMes } from '../lib/casas-do-mes';
  import { formatarData, hojeISO } from '../lib/datas';
  import { app, casosAbertos, enderecoCurto, responsavel, salvarConfig } from '../lib/estado.svelte';
  import { paraPixel, pegarPosicao, TAM_TILE, tilesDaArea, urlTile, zoomQueCabe } from '../lib/gps';
  import { familiasAtivas } from '../lib/meta';
  import { nivelDaFamilia } from '../lib/nivel';
  import { ir, voltar } from '../lib/rotas.svelte';
  import type { Familia, PontoGps } from '../lib/tipos';

  let { foco = '' }: { foco?: string } = $props();

  const hoje = hojeISO();
  const periodo = $derived(periodoDe(hoje, app.config.diaInicioPeriodo));
  const resumo = $derived(casasDoMes(app.familias, app.visitas, periodo, app.config.ruas));
  type Situacao = 'feita' | 'voltar' | 'falta';
  const situacao = $derived.by(() => {
    const m = new Map<string, Situacao>();
    for (const r of resumo.ruas) {
      for (const c of r.visitadas) m.set(c.familia.id, 'feita');
      for (const c of r.faltam) m.set(c.familia.id, c.tentativa ? 'voltar' : 'falta');
    }
    return m;
  });
  const abertos = $derived(casosAbertos());
  const ativas = $derived(familiasAtivas(app.familias));
  const noMapa = $derived(ativas.filter((f): f is Familia & { local: PontoGps } => !!f.local));
  const semLocal = $derived(ativas.length - noMapa.length);
  const ehA = (f: Familia) => nivelDaFamilia(f, hoje, app.prioritarios, abertos).nivel === 'A';
  const trajeto = $derived(
    app.visitas
      .filter((v) => v.data === hoje && v.local)
      .sort((a, b) => (a.criadaEm ?? '').localeCompare(b.criadaEm ?? ''))
      .map((v) => v.local!),
  );

  // ---- tela do mapa (em pixels do zoom z, a mesma conta dos mapas da internet)
  let largura = $state(360);
  const altura = 460;
  let z = $state(17);
  let centro = $state<{ x: number; y: number } | null>(null);
  let eu = $state<PontoGps | null>(null);
  let escolhida = $state<string>(untrack(() => foco));

  function enquadrar() {
    const focada = noMapa.find((f) => f.id === foco);
    if (focada) {
      z = 18;
      centro = paraPixel(focada.local.lat, focada.local.lng, z);
      return;
    }
    const pts = [...noMapa.map((f) => f.local), ...trajeto];
    if (!pts.length) return;
    z = zoomQueCabe(pts, largura, altura);
    const px = pts.map((p) => paraPixel(p.lat, p.lng, z));
    centro = {
      x: (Math.min(...px.map((p) => p.x)) + Math.max(...px.map((p) => p.x))) / 2,
      y: (Math.min(...px.map((p) => p.y)) + Math.max(...px.map((p) => p.y))) / 2,
    };
  }
  $effect(() => {
    if (!centro && noMapa.length + trajeto.length > 0) enquadrar();
  });

  function zoom(d: 1 | -1) {
    const novo = Math.max(3, Math.min(19, z + d));
    if (novo === z || !centro) return;
    const f = 2 ** (novo - z);
    centro = { x: centro.x * f, y: centro.y * f };
    z = novo;
  }

  const area = $derived(centro ? { x: centro.x - largura / 2, y: centro.y - altura / 2, w: largura, h: altura } : null);
  const tiles = $derived(app.config.mapaRuas && area ? tilesDaArea(area, z) : []);
  // Desenha relativo ao canto da tela (números pequenos: o SVG perde precisão com números na casa dos milhões).
  const px = (p: { lat: number; lng: number }) => {
    const q = paraPixel(p.lat, p.lng, z);
    return { x: q.x - (area?.x ?? 0), y: q.y - (area?.y ?? 0) };
  };

  // Arrastar o mapa com o dedo.
  let arrasto: { x: number; y: number; cx: number; cy: number; mexeu: boolean } | null = null;
  function baixou(e: PointerEvent) {
    if (!centro) return;
    arrasto = { x: e.clientX, y: e.clientY, cx: centro.x, cy: centro.y, mexeu: false };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function moveu(e: PointerEvent) {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x;
    const dy = e.clientY - arrasto.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) arrasto.mexeu = true;
    centro = { x: arrasto.cx - dx, y: arrasto.cy - dy };
  }
  function soltou(e: PointerEvent) {
    const foiToque = arrasto && !arrasto.mexeu;
    arrasto = null;
    if (!foiToque || !area) return;
    // Toque: escolhe a casa mais perto (até 28 px).
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const tx = ((e.clientX - r.left) * largura) / r.width;
    const ty = ((e.clientY - r.top) * altura) / r.height;
    let melhor = '';
    let dist = 28;
    for (const f of noMapa) {
      const p = px(f.local);
      const d = Math.hypot(p.x - tx, p.y - ty);
      if (d < dist) {
        dist = d;
        melhor = f.id;
      }
    }
    escolhida = melhor;
  }

  let procurando = $state(false);
  async function ondeEstou() {
    procurando = true;
    eu = await pegarPosicao();
    procurando = false;
    if (eu) centro = paraPixel(eu.lat, eu.lng, z);
  }

  const fEscolhida = $derived(noMapa.find((f) => f.id === escolhida));
  const NOME_SIT: Record<Situacao, string> = { feita: 'visitada no mês', voltar: 'ninguém em casa: voltar', falta: 'falta visitar' };

  function alternar(campo: 'gravarLocal' | 'mapaRuas', valor: boolean) {
    app.config[campo] = valor;
    salvarConfig();
  }
</script>

<button class="botao secundario pequeno voltar" onclick={() => voltar('mapa')}><Icone nome="voltar" /> Voltar</button>

<h1>Mapa das casas (GPS)</h1>

<section class="cartao opcoes">
  <label class="opcao">
    <input type="checkbox" checked={!!app.config.gravarLocal} onchange={(e) => alternar('gravarLocal', e.currentTarget.checked)} />
    <span><strong>Gravar a localização nas VDs</strong><br /><span class="suave pequeno">Ao abrir uma VD, o app pega o GPS e marca a casa no mapa. O ponto fica só no seu celular, trancado com o PIN.</span></span>
  </label>
  <label class="opcao">
    <input type="checkbox" checked={!!app.config.mapaRuas} onchange={(e) => alternar('mapaRuas', e.currentTarget.checked)} />
    <span><strong>Mostrar as ruas por baixo</strong> (usa internet)<br /><span class="suave pequeno">Baixa o desenho das ruas do OpenStreetMap. O site só fica sabendo a região que está na tela; nenhum nome ou dado de paciente sai do celular.</span></span>
  </label>
</section>

<p class="suave pequeno">
  <strong>{noMapa.length}</strong> de {ativas.length} casas no mapa{#if semLocal} · {semLocal} sem local ainda (marque na VD ou na ficha da casa){/if}.
</p>

{#if noMapa.length + trajeto.length === 0}
  <p class="cartao">
    Nenhuma casa marcada ainda. Ligue <strong>Gravar a localização nas VDs</strong> acima: a cada VD a casa entra no mapa. Ou abra a ficha
    de uma casa, na porta dela, e toque em <strong>Marcar a casa aqui</strong>.
  </p>
{:else}
  <div class="mapa" bind:clientWidth={largura}>
    {#if area}
      <svg
        viewBox="0 0 {area.w} {area.h}"
        width="100%"
        height={altura}
        role="img"
        aria-label="Mapa das casas"
        onpointerdown={baixou}
        onpointermove={moveu}
        onpointerup={soltou}
        onpointercancel={() => (arrasto = null)}
      >
        <rect x="0" y="0" width={area.w} height={area.h} class="fundo" />
        {#each tiles as t (`${t.z}/${t.x}/${t.y}`)}
          <image href={urlTile(t)} x={t.x * TAM_TILE - area.x} y={t.y * TAM_TILE - area.y} width={TAM_TILE} height={TAM_TILE} />
        {/each}
        {#if trajeto.length > 1}
          <polyline class="trajeto" points={trajeto.map((p) => { const q = px(p); return `${q.x},${q.y}`; }).join(' ')} />
        {/if}
        {#each noMapa as f (f.id)}
          {@const p = px(f.local)}
          {@const s = situacao.get(f.id) ?? 'falta'}
          {#if ehA(f) && s !== 'feita'}<circle cx={p.x} cy={p.y} r="13" class="anel-a" />{/if}
          <circle cx={p.x} cy={p.y} r={f.id === escolhida ? 10 : 8} class="ponto {s}" class:escolhida={f.id === escolhida} />
        {/each}
        {#each trajeto as t, i (i)}
          {@const q = px(t)}
          <circle cx={q.x} cy={q.y - 18} r="9" class="num-fundo" />
          <text x={q.x} y={q.y - 14} class="num">{i + 1}</text>
        {/each}
        {#if eu}
          {@const q = px(eu)}
          <circle cx={q.x} cy={q.y} r="7" class="eu" />
        {/if}
      </svg>
    {/if}
    <div class="botoes-mapa">
      <button class="botao secundario pequeno" aria-label="Aproximar" onclick={() => zoom(1)}>+</button>
      <button class="botao secundario pequeno" aria-label="Afastar" onclick={() => zoom(-1)}>−</button>
    </div>
    {#if tiles.length}<p class="credito">© colaboradores do OpenStreetMap</p>{/if}
  </div>
  <div class="linha-mapa">
    <button class="botao secundario pequeno" onclick={enquadrar}>Ver todas as casas</button>
    <button class="botao secundario pequeno" disabled={procurando} onclick={ondeEstou}>{procurando ? 'Procurando…' : '📍 Onde estou'}</button>
  </div>

  <ul class="legenda pequeno">
    <li><span class="bola falta"></span> falta visitar</li>
    <li><span class="bola voltar"></span> voltar (ninguém em casa)</li>
    <li><span class="bola feita"></span> visitada no mês</li>
    <li><span class="bola anel"></span> prioridade A que falta</li>
    {#if trajeto.length}<li><span class="bola num-l">1</span> caminho das VDs de hoje</li>{/if}
  </ul>

  {#if fEscolhida}
    {@const s = situacao.get(fEscolhida.id) ?? 'falta'}
    <section class="cartao escolhida-cartao">
      <strong>{enderecoCurto(fEscolhida)}</strong>
      <span>{responsavel(fEscolhida)}</span>
      <span class="suave pequeno">{NOME_SIT[s]}{ehA(fEscolhida) ? ' · prioridade A' : ''} · marcada em {formatarData(fEscolhida.local.em.slice(0, 10))} (±{fEscolhida.local.precisao} m)</span>
      <button class="botao pequeno" onclick={() => ir(`familia/${fEscolhida!.id}`)}>Abrir a casa</button>
    </section>
  {:else}
    <p class="suave pequeno">Arraste para mover. Toque num ponto para ver a casa.</p>
  {/if}
{/if}

<style>
  .opcoes {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mapa {
    position: relative;
    border-radius: var(--raio);
    overflow: hidden;
    border: 1px solid var(--borda);
    margin: 8px 0;
  }
  svg {
    display: block;
    touch-action: none;
    cursor: grab;
  }
  .fundo {
    fill: var(--fundo);
  }
  .ponto {
    stroke: var(--cartao);
    stroke-width: 2.5;
  }
  .ponto.falta {
    fill: var(--texto-suave);
  }
  .ponto.voltar {
    fill: var(--ausencia);
  }
  .ponto.feita {
    fill: var(--realizada);
  }
  .ponto.escolhida {
    stroke: var(--texto);
    stroke-width: 3;
  }
  .anel-a {
    fill: none;
    stroke: var(--perigo);
    stroke-width: 3;
  }
  .trajeto {
    fill: none;
    stroke: var(--ausente-realizada);
    stroke-width: 3;
    stroke-dasharray: 6 5;
  }
  .num-fundo {
    fill: var(--ausente-realizada);
  }
  .num {
    fill: #fff;
    font-size: 11px;
    font-weight: 800;
    text-anchor: middle;
  }
  .eu {
    fill: #1a73e8;
    stroke: #fff;
    stroke-width: 3;
  }
  .botoes-mapa {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .botoes-mapa .botao {
    width: 48px;
    min-height: 44px;
    padding: 0;
    font-size: 1.4rem;
    background: var(--cartao);
  }
  .linha-mapa {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }
  .credito {
    position: absolute;
    bottom: 0;
    right: 0;
    margin: 0;
    padding: 2px 6px;
    font-size: 0.7rem;
    background: var(--cartao);
    color: var(--texto);
  }
  .legenda {
    list-style: none;
    padding: 0;
    margin: 4px 0 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
  }
  .bola {
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    vertical-align: -2px;
  }
  .bola.falta {
    background: var(--texto-suave);
  }
  .bola.voltar {
    background: var(--ausencia);
  }
  .bola.feita {
    background: var(--realizada);
  }
  .bola.anel {
    border: 3px solid var(--perigo);
  }
  .bola.num-l {
    background: var(--ausente-realizada);
    color: #fff;
    font-size: 0.65rem;
    font-weight: 800;
    text-align: center;
    line-height: 14px;
  }
  .escolhida-cartao {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .escolhida-cartao .botao {
    align-self: flex-start;
    margin-top: 6px;
  }
</style>
