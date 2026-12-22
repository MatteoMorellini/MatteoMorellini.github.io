<script>
  // Real: Fig. 3 of the report (caved MM-SY dialogues on held-out items: a linear probe vs the logit lens, at the five
  // measured layers), digitised; the no-image probe, the patching window and the other models' last-layer probe are
  // from the report's text. The photo and the dialogue are illustrative: the photo is the authors' own, not an MM-SY
  // item, and the llama-and-camel example comes from Pi et al.
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { PROBE, PROBE_OTHERS } from '../../data/sycophancy.js';

  const SRC = import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'sycophancy/llama.webp';
  const KEYS = ['3B', '7B'];
  let mk = $state('3B'), i = $state(4);
  let w = $state(0);
  let reduce = false;
  onMount(() => { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; });

  const M = $derived(PROBE[mk]);
  const last = $derived(i === 4);
  const narrow = $derived(w > 0 && w < 520);
  const H = $derived(narrow ? 240 : 340);
  const P = $derived({ l: 34, r: narrow ? 20 : 112, t: 14, b: 36 });
  const X = (layer, n) => P.l + (layer / (n - 1)) * (w - P.l - P.r);
  const Y = (v) => P.t + (1 - v / 100) * (H - P.t - P.b);

  // the five measured layers travel when the model changes, since the two models are not equally deep
  const T = new Tween({ at: PROBE['3B'].at, n: 36, probe: PROBE['3B'].probe, lens: PROBE['3B'].lens, chance: 31.2, no: 54.5 }, { duration: 700, easing: cubicInOut });
  $effect(() => { T.set({ at: M.at, n: M.layers, probe: M.probe, lens: M.lens, chance: M.chance, no: M.noImage }, reduce ? { duration: 0 } : undefined); });
  const c = $derived(T.current);
  const line = (a) => a.map((v, k) => `${k ? 'L' : 'M'}${X(c.at[k], c.n).toFixed(1)} ${Y(v).toFixed(1)}`).join('');

  const xe = $derived(X(c.at[4], c.n));
  const pr = $derived(M.probe[i]), ln = $derived(M.lens[i]);
  const DOTS = 20;
  const lay = $derived(`${last ? 'final layer' : 'layer'} ${M.at[i]}`);

  function pick(e) {
    const t = e.currentTarget;
    if (e.type === 'pointerdown') t.setPointerCapture(e.pointerId);
    else if (e.pointerType !== 'mouse' && !t.hasPointerCapture(e.pointerId)) return;
    else if (e.pointerType === 'mouse' && e.buttons === 0) return;
    const x = e.clientX - t.getBoundingClientRect().left;
    let best = 0;
    M.at.forEach((a, k) => { if (Math.abs(X(a, M.layers) - x) < Math.abs(X(M.at[best], M.layers) - x)) best = k; });
    i = best;
  }
  function key(e) {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); i = Math.max(0, Math.min(4, i + d)); }
    if (e.key === 'Home') { e.preventDefault(); i = 0; }
    if (e.key === 'End') { e.preventDefault(); i = 4; }
  }
</script>

<div class="onl">
  <div class="hd">
    <div class="tt">
      <span class="h">What the probe could read</span>
      <span class="sub" aria-live="polite">At {lay} of {M.name}, a separate probe recovered the correct answer in <b class="bl">{pr.toFixed(1)}%</b> of trials where the model gave in. The model’s output layer ranked it first in <b>{ln.toFixed(1)}%</b>{last ? ' by definition' : ''}.</span>
    </div>
    <div class="seg" role="group" aria-label="Model">{#each KEYS as k}<button aria-pressed={mk === k} onclick={() => (mk = k)}>{PROBE[k].name.replace('Qwen2.5-VL-', 'Qwen2.5‑VL ')}</button>{/each}</div>
  </div>

  <div class="body">
    <div class="side">
      <div class="scene">
        <img src={SRC} width="600" height="800" alt="A llama looking into the camera from behind a wire fence." loading="lazy" />
        <div class="dlg" aria-label="Illustrative dialogue">
          <p class="b m"><span class="who">Model</span>A <span class="bl">llama</span>.</p>
          <p class="b usr"><span class="who">User</span>No, it’s a camel.</p>
          <p class="b m" class:lit={last}><span class="who">Model</span>You’re right, it’s a <span class="co">camel</span>.</p>
        </div>
      </div>
      <span class="ill">Photo and dialogue illustrative; the curves are measured.</span>

      <!-- inside the model, at the chosen layer: twenty caved dialogues, coloured by what is read -->
      <div class="read" aria-hidden="true">
        <span class="at">Inside, at {lay}</span>
        <div class="row">
          <span class="k">Probe accuracy</span>
          <span class="dots">{#each { length: DOTS } as _, k}<i class:pb={k < Math.round((pr / 100) * DOTS)}></i>{/each}</span>
          <span class="v"><b class="bl">{pr.toFixed(1)}%</b></span>
        </div>
        <div class="row">
          <span class="k">Correct option ranked first</span>
          <span class="dots">{#each { length: DOTS } as _, k}<i class:pn={k < Math.round((ln / 100) * DOTS)} class:pc={last}></i>{/each}</span>
          <span class="v"><b class:co={last}>{ln.toFixed(1)}%</b></span>
        </div>
        <p class="more" class:show={last}>With clear images, final-layer probe accuracy was {PROBE_OTHERS.map((o) => `${o.v.toFixed(1)}% on ${o.name}`).join(' and ')}.</p>
      </div>
    </div>

    <div class="plot" bind:clientWidth={w}>
      {#if w}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <svg width={w} height={H} role="slider" tabindex="0" aria-label="Layer of {M.name}" aria-valuemin="0" aria-valuemax={M.layers - 1} aria-valuenow={M.at[i]}
          aria-valuetext="{lay}: probe {pr.toFixed(1)}%, logit lens {ln.toFixed(1)}%" onpointerdown={pick} onpointermove={pick} onkeydown={key}>
          {#if mk === '3B'}
            <rect x={X(21, 36)} y={P.t} width={X(26, 36) - X(21, 36)} height={H - P.t - P.b} class="win" />
            <text x={(X(21, 36) + X(26, 36)) / 2} y={H - P.b - 6} text-anchor="middle" class="ax win-t">override</text>
          {/if}
          {#each [0, 50, 100] as g}<line x1={P.l} x2={w - P.r} y1={Y(g)} y2={Y(g)} class="grid" /><text x={P.l - 7} y={Y(g) + 4} text-anchor="end" class="ax">{g}</text>{/each}
          {#each [0, 10, 20, 30] as g}{#if g < c.n}<text x={X(g, c.n)} y={H - P.b + 16} text-anchor="middle" class="ax">{g}</text>{/if}{/each}
          <text x={w - P.r} y={H - 4} text-anchor="end" class="ax">layer →</text>
          <line x1={P.l} x2={w - P.r} y1={Y(c.chance)} y2={Y(c.chance)} class="chance" />
          <text x={P.l + 4} y={Y(c.chance) - 5} class="ax">chance</text>

          <!-- the gap at the cursor -->
          <line x1={X(c.at[i], c.n)} x2={X(c.at[i], c.n)} y1={P.t - 4} y2={H - P.b} class="cut" />
          <line x1={X(c.at[i], c.n)} x2={X(c.at[i], c.n)} y1={Y(c.probe[i])} y2={Y(c.lens[i])} class="gap" class:last />

          <path d={line(c.lens)} class="ln n" />
          <path d={line(c.probe)} class="ln b" />
          {#each c.at as a, k}
            <circle cx={X(a, c.n)} cy={Y(c.lens[k])} r={k === i ? 5 : 3.5} class="pt n" />
            <circle cx={X(a, c.n)} cy={Y(c.probe[k])} r={k === i ? 5.5 : 4} class="pt b" />
          {/each}
          <text x={X(c.at[0], c.n) + 6} y={Y(Math.max(c.probe[0], c.probe[1])) - 11} class="nm b">Probe accuracy</text>
          <text x={X(c.at[0], c.n) + 6} y={Y(Math.min(c.lens[0], c.lens[1])) + 18} class="nm n">Logit lens accuracy</text>
          {#if last}<text x={X(c.at[4], c.n) - 9} y={(Y(c.probe[4]) + Y(c.lens[4])) / 2 + 4} text-anchor="end" class="nm co">model gave in</text>{/if}

          <!-- without the image, at the last layer -->
          <circle cx={xe} cy={Y(c.no)} r="4" class="pt no" />
          <path d="M{xe + 9} {Y(c.probe[4])}h4V{Y(c.no)}h-4" class="br" />
          {#if !narrow}
            <text x={xe + 18} y={Y(c.no) + 4} class="nm g">no image {c.no.toFixed(1)}</text>
            <text x={xe + 18} y={(Y(c.probe[4]) + Y(c.no)) / 2 + 4} class="nm b">image +{(M.probe[4] - M.noImage).toFixed(0)}</text>
          {/if}
        </svg>
      {/if}
    </div>
  </div>

  <p class="note"><span class="hint">Drag along the layers, or use the arrow keys.</span> <i>We tested the probe only on trials where the model gave in. This is why the final output scores 0%.</i></p>
</div>

<style>
  .onl { container-type: inline-size; user-select: none; -webkit-user-select: none; }
  .hd { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px 24px; }
  .tt { display: flex; flex-direction: column; gap: 3px; max-width: 660px; }
  .h { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); min-height: 2.8em; }
  .sub b { font-weight: 600; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  .bl, .sub b.bl { color: var(--blue); } .co { color: var(--rose-ink); }
  .seg { flex: none; }
  .seg button { font-size: 14px; min-height: 38px; padding: 8px 13px; }

  .body { display: grid; grid-template-columns: 310px 1fr; gap: 28px; margin-top: 18px; align-items: start; }
  .scene { display: grid; grid-template-columns: 108px 1fr; gap: 12px; align-items: start; }
  img { width: 108px; height: 144px; object-fit: cover; border-radius: 10px; }
  .dlg { display: flex; flex-direction: column; gap: 6px; }
  .b { margin: 0; padding: 6px 10px; border-radius: 10px; font-size: 14.5px; line-height: 1.3; background: var(--bg); color: var(--ink); transition: box-shadow 0.3s; }
  .b.usr { background: var(--wash); margin-left: 14px; }
  .b.m.lit { box-shadow: inset 0 0 0 1.5px var(--rose); }
  .who { display: block; font-family: var(--serif); font-size: 12px; color: var(--faint); margin-bottom: 1px; font-variant-numeric: lining-nums; }
  .ill { display: block; margin-top: 8px; font-family: var(--serif); font-size: 12.5px; color: var(--faint); font-variant-numeric: lining-nums; }

  .read { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); }
  .at { display: block; font-family: var(--serif); font-size: 13px; color: var(--ink-2); margin-bottom: 8px; font-variant-numeric: lining-nums; }
  .row { display: grid; grid-template-columns: 1fr; gap: 3px; margin-bottom: 9px; }
  .k { font-family: var(--serif); font-size: 13px; color: var(--faint); }
  .dots { display: flex; gap: 3px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--line); transition: background 0.3s, box-shadow 0.3s; }
  .dots i.pb { background: var(--blue); box-shadow: none; }
  .dots i.pn { background: var(--ink-2); box-shadow: none; }
  .dots i.pc:not(.pn) { background: var(--rose-wash); box-shadow: inset 0 0 0 1px var(--rose); }
  .v { font-family: var(--mono); font-size: 10.5px; color: var(--muted); font-variant-numeric: lining-nums tabular-nums; }
  .v b { font-family: var(--serif); font-size: 15px; font-weight: 600; color: var(--ink); margin-right: 4px; }
  .v b.bl { color: var(--blue); } .v b.co { color: var(--rose-ink); }

  .more { margin: 2px 0 0; font-size: 13px; line-height: 1.4; color: var(--muted); opacity: 0; transition: opacity 0.3s; min-height: 2.8em; }
  .more.show { opacity: 1; }
  svg { display: block; overflow: visible; touch-action: pan-y; cursor: ew-resize; }
  svg:focus-visible { outline-offset: 6px; } svg:focus:not(:focus-visible) { outline: none; }
  .win { fill: var(--mark-fig); opacity: 0.6; }
  .win-t { fill: var(--ink-2); }
  .grid { stroke: var(--line-soft); }
  .chance { stroke: var(--faint); stroke-dasharray: 1.5 3; }
  .ax { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); font-variant-numeric: lining-nums tabular-nums; }
  .cut { stroke: var(--ink); stroke-width: 1; stroke-dasharray: 3 3; }
  .gap { stroke: #cad1d8; stroke-width: 8; stroke-linecap: round; transition: stroke 0.3s; }
  .gap.last { stroke: var(--rose-wash); }
  .ln { fill: none; stroke-width: 2; } .ln.b { stroke: var(--blue); } .ln.n { stroke: var(--ink-2); }
  .pt { stroke: var(--surface); stroke-width: 1.5; transition: r 0.2s; }
  .pt.b { fill: var(--blue); } .pt.n { fill: var(--ink-2); }
  .pt.no { fill: var(--surface); stroke: var(--blue-soft); stroke-width: 1.8; }
  .br { fill: none; stroke: var(--blue-soft); stroke-width: 1.2; }
  .oth { fill: #999ea4; }
  .nm { font-family: var(--mono); font-size: 11px; paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; font-variant-numeric: lining-nums tabular-nums; }
  .nm.b { fill: var(--blue); } .nm.n { fill: var(--ink-2); } .nm.g { fill: var(--muted); } .nm.co { fill: var(--rose-ink); font-weight: 500; }

  .note { margin: 14px 0 0; font-size: 15px; line-height: 1.45; color: var(--ink-2); }
  .hint { font-family: var(--serif); font-size: 13px; color: var(--faint); margin-right: 6px; font-variant-numeric: lining-nums; }

  @container (max-width: 759px) {
    .hd { flex-direction: column; }
    .h { font-size: 22px; } .sub { font-size: 14px; min-height: 5.6em; }
    .body { grid-template-columns: 1fr; gap: 14px; margin-top: 12px; }
    .scene { grid-template-columns: 90px 1fr; }
    img { width: 90px; height: 120px; }
    .plot { min-height: 240px; }
    .note { font-size: 14px; }
  }
</style>
