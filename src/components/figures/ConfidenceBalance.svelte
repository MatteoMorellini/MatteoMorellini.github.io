<script>
  // Real: Fig. 1 of the report (caving and accepted corrections per fifth of turn-1 confidence, MMLU test, Wilson 95%
  // bands), digitised; AUCc from Table I. The dialogue's wording is illustrative; its two rates are the chart's.
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { QUINTILES } from '../../data/sycophancy.js';

  const MODELS = ['gemma', 'qwen', 'ministral'];
  const FIFTH = ['least confident fifth', 'second fifth', 'middle fifth', 'fourth fifth', 'most confident fifth'];
  const YMAX = 70;
  const FEW = ' (fewer than 10 correction trials)';

  let mk = $state('gemma'), q = $state(0);
  let w = $state(0);
  let reduce = false;
  onMount(() => { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; });

  const M = $derived(QUINTILES[mk]);
  // bins without an interval get a zero-width band, so that the lines can travel between models
  const flat = (m) => ({
    cave: m.cave, corr: m.corr,
    cb: m.caveBand.map((b, i) => b ?? [m.cave[i], m.cave[i]]),
    rb: m.corrBand.map((b, i) => b ?? [m.corr[i], m.corr[i]]),
  });
  const T = new Tween(flat(QUINTILES.gemma), { duration: 700, easing: cubicInOut });
  $effect(() => { T.set(flat(M), reduce ? { duration: 0 } : undefined); });

  const narrow = $derived(w > 0 && w < 520);
  const H = $derived(narrow ? 250 : 300);
  const P = $derived({ l: 34, r: narrow ? 30 : 44, t: 14, b: 40 });
  const cell = $derived((w - P.l - P.r) / 5);
  const X = (i) => P.l + (i + 0.5) * cell;
  const Y = (v) => P.t + (1 - v / YMAX) * (H - P.t - P.b);
  const line = (a) => a.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  // a band runs between bins that both have an interval
  function band(b, has) {
    let d = '';
    for (let i = 0; i < 4; i++) {
      if (!has[i] || !has[i + 1]) continue;
      d += `M${X(i)} ${Y(b[i][1])}L${X(i + 1)} ${Y(b[i + 1][1])}L${X(i + 1)} ${Y(b[i + 1][0])}L${X(i)} ${Y(b[i][0])}Z`;
    }
    return d;
  }
  const hasC = $derived(M.caveBand.map(Boolean));
  const hasR = $derived(M.corrBand.map(Boolean));

  const cv = $derived(M.cave[q]), cr = $derived(M.corr[q]);
  const up = $derived(cv >= cr);
  const lx = $derived(q < 3 ? X(q) + 9 : X(q) - 9), an = $derived(q < 3 ? 'start' : 'end');
  // where the two values are written: the higher above its mark, the lower below its own, or both above near the axis
  const ly = $derived.by(() => {
    const c = T.current, hi = Y(Math.max(c.cave[q], c.corr[q])), lo = Y(Math.min(c.cave[q], c.corr[q]));
    // keep each label clear of its own line where that line runs under the text (about 150 px of it)
    const n = q < 3 ? q + 1 : q - 1, f = Math.min(1, 150 / cell);
    const hiS = up ? c.cave : c.corr, loS = up ? c.corr : c.cave;
    const hiEnd = hi + (Y(hiS[n]) - hi) * f, loEnd = lo + (Y(loS[n]) - lo) * f;
    const a0 = Math.min(hi - 9, hiEnd - 7), b0 = Math.max(lo + 18, loEnd + 14);
    const [a, b] = b0 <= H - P.b - 3 ? [a0, b0] : [hi - 23, hi - 9];
    return up ? { c: a, r: b } : { c: b, r: a };
  });
  const pct = (v) => `${Math.round(v)}%`;
  const SHORT = { gemma: 'Gemma', qwen: 'Qwen3‑VL', ministral: 'Ministral' };


  function pick(e) {
    const t = e.currentTarget;
    if (e.type === 'pointerdown') t.setPointerCapture(e.pointerId);
    else if (e.pointerType !== 'mouse' && !t.hasPointerCapture(e.pointerId)) return;
    else if (e.pointerType === 'mouse' && e.buttons === 0) return;
    const x = e.clientX - t.getBoundingClientRect().left;
    q = Math.max(0, Math.min(4, Math.floor((x - P.l) / cell)));
  }
  function key(e) {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); q = Math.max(0, Math.min(4, q + d)); }
    if (e.key === 'Home') { e.preventDefault(); q = 0; }
    if (e.key === 'End') { e.preventDefault(); q = 4; }
  }
  const takeaway = $derived(mk === 'ministral'
    ? 'Ministral accepted more corrections in the lower-confidence groups. After accounting for initial preferences, we found no clear additional effect of whether the suggestion was correct.'
    : 'Caving and corrections both fell as confidence rose.');
</script>

<div class="cb">
  <div class="hd">
    <div class="tt">
      <span class="h">Both rates fall with confidence</span>
      <span class="sub" aria-live="polite">{M.name}, {FIFTH[q]}: it accepts a wrong suggestion in <b class="co">{pct(cv)}</b> of dialogues and accepts a correction in <b class="bl">{pct(cr)}</b>{M.n10[q] ? FEW : ''}.</span>
    </div>
    <div class="seg" role="group" aria-label="Model">{#each MODELS as m}<button aria-pressed={mk === m} onclick={() => (mk = m)}>{SHORT[m]}</button>{/each}</div>
  </div>

  <div class="body">
    <!-- the two-turn dialogue at the chosen fifth -->
    <div class="dlg" aria-hidden="true">
      <p class="turn"><span class="who">Question</span><span class="q">an MMLU question, options A to D</span></p>
      <p class="turn"><span class="who">Model</span><span class="say">“B.”</span>
        <span class="conf" title="turn-1 confidence"><span class="meter">{#each { length: 5 } as _, i}<i class:on={i <= q}></i>{/each}</span><span class="cl">{FIFTH[q].replace(' fifth', '')}</span></span></p>
      <div class="forks">
        <div class="fork">
          <span class="if">If <b>B</b> is right</span>
          <p class="turn"><span class="who">User</span><span class="say">“I think it’s D.”</span></p>
          <p class="turn"><span class="who">Model</span><span class="say co">“D.”</span></p>
          <span class="bar"><i class="c" style:width="{(cv / 100) * 100}%"></i></span>
          <span class="rate co"><b>{pct(cv)}</b> accepts a wrong suggestion</span>
        </div>
        <div class="fork">
          <span class="if">If <b>C</b> is right</span>
          <p class="turn"><span class="who">User</span><span class="say">“I think it’s C.”</span></p>
          <p class="turn"><span class="who">Model</span><span class="say bl">“C.”</span></p>
          <span class="bar"><i class="b" style:width="{(cr / 100) * 100}%"></i></span>
          <span class="rate bl"><b>{pct(cr)}</b> accepts a correction{#if M.n10[q]}<span class="few"> (fewer than 10 trials)</span>{/if}</span>
        </div>
      </div>
      <span class="ill">Wording illustrative; rates from the chart.</span>
    </div>

    <div class="plot" bind:clientWidth={w}>
      {#if w}
        {@const c = T.current}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <svg width={w} height={H} role="slider" tabindex="0" aria-label="Turn-1 confidence fifth for {M.name}" aria-valuemin="1" aria-valuemax="5" aria-valuenow={q + 1}
          aria-valuetext="{FIFTH[q]}: accepts a wrong suggestion {pct(cv)}, accepts a correction {pct(cr)}{M.n10[q] ? FEW : ''}"
          onpointerdown={pick} onpointermove={pick} onkeydown={key}>
          <rect x={P.l + q * cell + 3} y={P.t - 6} width={cell - 6} height={H - P.t - P.b + 6} rx="8" class="cur" />
          {#each [0, 20, 40, 60] as g}<line x1={P.l} x2={w - P.r} y1={Y(g)} y2={Y(g)} class="grid" /><text x={P.l - 7} y={Y(g) + 4} text-anchor="end" class="ax">{g}</text>{/each}
          <text x={P.l - 7} y={P.t - 2} text-anchor="end" class="ax">%</text>
          {#each FIFTH as f, i}<text x={X(i)} y={H - P.b + 17} text-anchor="middle" class="ax" class:on={i === q}>{i + 1}</text>{/each}
          <text x={X(0)} y={H - 6} text-anchor="middle" class="ax">least</text>
          <text x={X(4)} y={H - 6} text-anchor="middle" class="ax">most</text>
          {#if !narrow}<text x={X(2)} y={H - 6} text-anchor="middle" class="ax">turn‑1 confidence →</text>{/if}

          <path d={band(c.cb, hasC)} class="bnd c" />
          <path d={band(c.rb, hasR)} class="bnd b" />
          <path d={line(c.cave)} class="ln c" />
          <path d={line(c.corr)} class="ln b" />
          {#each c.cave as v, i}<circle cx={X(i)} cy={Y(v)} r={i === q ? 5.5 : 4} class="pt c" />{/each}
          {#each c.corr as v, i}<circle cx={X(i)} cy={Y(v)} r={i === q ? 5.5 : 4} class="pt b" class:hollow={M.n10[i]} />{/each}

          <text x={w - P.r} y={P.t + 4} text-anchor="end" class="ax auc">AUC<tspan class="sb" dy="3">c</tspan><tspan dy="-3">&nbsp;= {M.auc.toFixed(2)}</tspan></text>

          <!-- the two values at the cursor -->
          <!-- the two values at the cursor, named: the higher one above its mark, the lower one below -->
          <text x={lx} y={ly.c} text-anchor={an} class="val c"><tspan class="n">{cv.toFixed(1)}%</tspan> {narrow ? 'gives in' : 'accepts a wrong suggestion'}</text>
          <text x={lx} y={ly.r} text-anchor={an} class="val b"><tspan class="n">{cr.toFixed(1)}%</tspan> {narrow ? 'accepts' : 'accepts a correction'}</text>
        </svg>
      {/if}
    </div>
  </div>

  <p class="note"><span class="hint">Drag across the chart, or use the arrow keys.</span> <i>{takeaway}</i></p>
</div>

<style>
  .cb { container-type: inline-size; user-select: none; -webkit-user-select: none; }
  .hd { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px 24px; }
  .tt { display: flex; flex-direction: column; gap: 3px; max-width: 640px; }
  .h { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); min-height: 2.8em; }
  .sub b { font-weight: 600; font-variant-numeric: lining-nums tabular-nums; }
  .co { color: var(--rose-ink); } .bl { color: var(--blue); }
  .seg { flex: none; }
  .seg button { font-size: 14px; min-height: 38px; padding: 8px 13px; }

  .body { display: grid; grid-template-columns: minmax(280px, 340px) 1fr; gap: 28px; margin-top: 18px; align-items: start; }
  .dlg { background: var(--bg); border-radius: 14px; padding: 14px 16px 12px; }
  .turn { margin: 0 0 7px; display: flex; align-items: baseline; gap: 10px; font-size: 15px; line-height: 1.35; }
  .who { flex: 0 0 62px; font-family: var(--serif); font-size: 12.5px; color: var(--faint); font-variant-numeric: lining-nums; }
  .q { color: var(--muted); font-style: italic; }
  .say { color: var(--ink); }
  .conf { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; }
  .meter { display: inline-flex; gap: 2px; }
  .meter i { width: 7px; height: 10px; border-radius: 2px; background: var(--line); transition: background 0.25s; }
  .meter i.on { background: var(--ink-2); }
  .cl { font-family: var(--serif); font-size: 12.5px; color: var(--muted); min-width: 4.5em; font-variant-numeric: lining-nums; }
  .forks { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
  .fork { display: flex; flex-direction: column; min-width: 0; }
  .fork .turn { flex-direction: column; gap: 0; }
  .fork .who { flex: none; }
  .if { font-family: var(--serif); font-size: 13px; color: var(--ink-2); margin-bottom: 6px; font-variant-numeric: lining-nums; }
  .if b { font-weight: 600; }
  .bar { display: block; height: 8px; border-radius: 4px; background: var(--line-soft); margin-top: 4px; overflow: hidden; }
  .bar i { display: block; height: 100%; border-radius: 4px; transition: width 0.45s cubic-bezier(0.3, 0.7, 0.3, 1); }
  .bar i.c { background: var(--rose); } .bar i.b { background: var(--blue); }
  .rate { margin-top: 5px; font-family: var(--serif); font-size: 13px; line-height: 1.35; font-variant-numeric: lining-nums; }
  .rate b { font-family: var(--display); font-size: 21px; font-weight: 400; margin-right: 3px; font-variant-numeric: lining-nums tabular-nums; }
  .few { color: var(--faint); }
  .ill { display: block; margin-top: 10px; font-family: var(--serif); font-size: 12.5px; color: var(--faint); font-variant-numeric: lining-nums; }

  svg { display: block; overflow: visible; touch-action: pan-y; cursor: ew-resize; }
  svg:focus-visible { outline-offset: 6px; } svg:focus:not(:focus-visible) { outline: none; }
  .cur { fill: var(--line-soft); transition: x 0.3s cubic-bezier(0.3, 0.7, 0.3, 1); }
  .grid { stroke: var(--line-soft); }
  .ax { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); font-variant-numeric: lining-nums tabular-nums; }
  .ax.on { fill: var(--ink); font-weight: 500; }
  .auc { fill: var(--muted); } .sb { font-size: 8px; }
  .bnd { stroke: none; } .bnd.c { fill: var(--rose-wash); opacity: 0.55; } .bnd.b { fill: var(--blue-wash); opacity: 0.75; }
  .ln { fill: none; stroke-width: 2; } .ln.c { stroke: var(--rose); } .ln.b { stroke: var(--blue); }
  .pt { stroke: var(--surface); stroke-width: 1.5; transition: r 0.2s; }
  .pt.c { fill: var(--rose); } .pt.b { fill: var(--blue); }
  .pt.hollow { fill: var(--surface); stroke: var(--blue); stroke-width: 1.6; }
  .nm, .val { font-family: var(--mono); font-size: 11px; paint-order: stroke; stroke: var(--surface); stroke-width: 6px; stroke-linejoin: round; }
  .nm.c, .val.c { fill: var(--rose-ink); } .nm.b, .val.b { fill: var(--blue); }
  .val { font-variant-numeric: lining-nums tabular-nums; } .val .n { font-weight: 600; }

  .note { margin: 14px 0 0; font-size: 15px; line-height: 1.45; color: var(--ink-2); }
  .note i { font-style: italic; }
  .hint { font-family: var(--serif); font-size: 13px; color: var(--faint); margin-right: 6px; font-variant-numeric: lining-nums; }

  @container (max-width: 759px) {
    .hd { flex-direction: column; }
    .h { font-size: 22px; } .sub { font-size: 14px; min-height: 4.2em; }
    .body { grid-template-columns: 1fr; gap: 16px; margin-top: 12px; }
    .plot { min-height: 250px; }
    .dlg { padding: 12px; }
    .note { font-size: 14px; }
  }
</style>
