<script>
  // Level 4 of Fig. 2: one read-write component, where it pushes the decision, and what editing it changes.
  // Real: the example of the paper's Fig. 1 (layer 21, head 11 reads "lake", writes "waterbird"); the component adds
  // σ_c φ_c(x) w_c with φ_c(x) = r_c^T z̄(x); mean ablation replaces φ_c(x) by its mean over 10k CC3M images
  // (Sec. 3.4), zero ablation by 0, which the paper tries and drops (Table 3). The four photos are Waterbirds images
  // (Figs. 3 and 6).
  // Illustrative: every position on the scale (the coefficients, the mean, the rest of the margin), and the linear
  // read-out of the margin, which ignores what ln_post and later blocks do to the component's output.
  import { Tween } from 'svelte/motion';
  import { cubicInOut, linear } from 'svelte/easing';
  import { TARGET, comps, div } from './ov.js';
  let { w, h, narrow } = $props();
  const BASE = import.meta.env.BASE_URL;

  const PHI = { water: 0.9, land: 0.1 }, MEAN = 0.35; // how much it reads on water, on land, on an average image
  const K = 1.3; // σ_c · d_clsᵀ P w_c: how far one unit of φ moves the margin
  // the rest of the margin, from the bird itself
  const REST = { waterbird: -0.29, landbird: -0.8 };
  const PHOTOS = [
    { bird: 'landbird', on: 'water', img: 'wefix/minority-1-photo.jpg' },
    { bird: 'waterbird', on: 'water', img: 'wefix/thumb-waterbird-water.jpg' },
    { bird: 'landbird', on: 'land', img: 'wefix/thumb-landbird-land.jpg' },
    { bird: 'waterbird', on: 'land', img: 'wefix/minority-2-photo.jpg' },
  ];
  let sel = $state(0);
  // zero ablation is an alternative to choose, never a step of the method
  const MODES = [
    { key: 'orig', label: 'As trained' },
    { key: 'mean', label: 'Mean ablation', short: 'Mean', ours: true },
    { key: 'zero', label: 'Zero ablation', short: 'Zero' },
  ];
  let mode = $state('orig');
  const fixed = $derived(mode === 'mean'), edited = $derived(mode !== 'orig');
  const cur = $derived(PHOTOS[sel]);
  const dur = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750;
  // a: how much the reading still follows the photo; c: what replaces it
  const a = new Tween(1, { duration: dur, easing: cubicInOut }), c = new Tween(MEAN, { duration: dur, easing: cubicInOut });
  // A click plays as one chain, so that each step shows what causes the next: the photo leaves the scale for the input,
  // the band fills, and the photo comes out of the component's arrow and slides to its place.
  let prev = $state(0);
  const run = new Tween(1, { duration: dur ? 1700 : 0, easing: linear });
  const phase = (a, b) => cubicInOut(Math.max(0, Math.min(1, (run.current - a) / (b - a))));
  const fly = $derived(phase(0, 0.36)), read = $derived(phase(0.36, 0.6)), push = $derived(phase(0.6, 1));
  function choose(i) {
    prev = sel;
    sel = i;
    run.set(0, { duration: 0 });
    run.set(1);
  }
  $effect(() => {
    a.set(edited ? 0 : 1);
    c.set(mode === 'zero' ? 0 : MEAN);
  });
  const hold = (phi) => a.current * phi + (1 - a.current) * c.current;
  const margin = (p) => REST[p.bird] + K * hold(PHI[p.on]);
  const shown = $derived(fly < 1 ? PHOTOS[prev] : cur); // the photo at the input
  const right = (p) => (REST[p.bird] + K * (mode === 'orig' ? PHI[p.on] : fixed ? MEAN : 0) > 0) === (p.bird === 'waterbird');
  const called = (p) => (right(p) ? p.bird : p.bird === 'landbird' ? 'waterbird' : 'landbird');
  // what happens to the photo at the input, said under that photo
  const PUSH = $derived(mode === 'zero' ? 'The component adds nothing.' : fixed ? 'The component gives its average push.' : shown.on === 'water' ? 'The component reads a lot of water and pushes hard.' : 'The component reads little water and hardly pushes.');
  // what the scale shows, for each choice
  const NOTE = $derived({
    orig: `The rose line is how far water, instead of land, moves the same kind of bird. ${cur.bird === 'landbird' ? 'It carries landbirds over the line.' : 'Waterbirds need it to cross the line.'}`,
    mean: narrow
      ? 'This is the edit WεFix makes. The component acts as if every photo held an average amount of water. The gap closes, and all four photos are right.'
      : 'This is the edit WεFix makes. The push is the same on water and on land, so the gap closes, and all four photos are right.',
    zero: `WεFix doesn’t do this. ${narrow ? 'The component is switched off. ' : ''}The gap closes too, but waterbirds lose a push they need: both are now called landbirds.`,
  }[mode]);
  const phi = $derived(fly < 1 ? hold(PHI[PHOTOS[prev].on]) * (1 - fly) : hold(PHI[cur.on]) * read);

  // ---- geometry, in CSS pixels
  let hdH = $state(90);
  const SH = $derived(narrow ? 420 : h - hdH);
  const G = $derived.by(() => {
    if (!narrow) {
      const ax = Math.max(588, w * 0.545);
      return { cy: 156, ph: 232, px: 24, bx: 306, bw: 240, bh: 232, ax0: ax, ax1: w - 24, ay: 156, th: 70, lane: 44, cell: 7.5, k: 62, cw: 14, in: 24 };
    }
    return { cy: 84, ph: 92, px: 14, bx: 136, bw: w - 150, bh: 148, ax0: 14, ax1: w - 14, ay: 312, th: 40, lane: 26, cell: 4.4, k: 32, cw: 10, in: 14 };
  });
  const X = (m) => (G.ax0 + G.ax1) / 2 + (m * (G.ax1 - G.ax0)) / 2;
  const top = $derived(G.cy - G.bh / 2);
  const sy = $derived(G.cy + (narrow ? 10 : 0)); // the centre of the strips and of the band between them
  const cw = $derived(G.cw), r0 = $derived(G.bx + G.in), w0 = $derived(G.bx + G.bw - G.in - G.cw);
  const band = $derived(G.k * phi * 1.08), bandMean = $derived(G.k * MEAN * 1.08);
  const flow = $derived(Math.min(1, phi * 14)); // nothing leaves a component that is switched off
</script>

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">Component 7</span>
    <span class="sub">{#if narrow}Tap a photo to send it through, then edit.{:else}It reads <i>lake</i> and writes “waterbird”. Click a photo to send it through, then try an edit. Mean ablation makes the component act as if every photo held an average amount of water. Zero ablation switches it off.{/if}</span>
  </div>

  <svg width={w} height={SH} role="group" aria-label="Component 7 reads lake and writes waterbird. {PHOTOS.filter(right).length} of 4 photos are on the right side.">
    <!-- the photo it is looking at -->
    <g data-in="0.4">
      <image href={BASE + shown.img} x={G.px} y={G.cy - G.ph / 2} width={G.ph} height={G.ph} preserveAspectRatio="xMidYMid slice" class="photo" />
    </g>

    <!-- the component: what it reads, how much, what it writes -->
    <rect x={G.bx} y={top} width={G.bw} height={G.bh} rx="10" class="box" data-in="0.36" />
    <line x1={G.px + G.ph + 8} x2={r0 - 5} y1={sy} y2={sy} class="arrow" data-in="0.46" data-fx="right" />
    {#if !narrow}<text x={(G.px + G.ph + G.bx) / 2 + 1} y={sy - 9} class="m sm" text-anchor="middle" data-in="0.5">z̄(x)</text>{/if}
    <g data-in="0.5">
      {#if narrow}
        <text x={r0} y={top + 19} class="say">reads<tspan x={r0} dy="17" class="rose">lake</tspan></text>
        <text x={w0 + cw} y={top + 19} text-anchor="end" class="say">writes<tspan x={w0 + cw} dy="17" class="blue">waterbird</tspan></text>
      {:else}
        <text x={r0} y={top + 38} class="say">reads <tspan class="rose">lake</tspan></text>
        <text x={w0 + cw} y={top + 38} text-anchor="end" class="say">writes <tspan class="blue">waterbird</tspan></text>
      {/if}
    </g>
    <g data-in="0.56" data-fx="right">
      <rect x={r0 + cw + 3} y={sy - band / 2} width={w0 - r0 - cw - 6} height={band} class="band" class:fixed />
      <rect x={r0 + cw + 3} y={sy - bandMean / 2} width={w0 - r0 - cw - 6} height={bandMean} class="avg" class:fixed={edited} />
    </g>
    <g data-m="r">{#each comps[TARGET].r as v, i}<rect x={r0} y={sy + (i - 8) * G.cell} width={cw} height={G.cell + 0.2} fill={div(v, 1)} />{/each}</g>
    <g data-m="w">{#each comps[TARGET].w as v, i}<rect x={w0} y={sy + (i - 8) * G.cell} width={cw} height={G.cell + 0.2} fill={div(v, 1)} />{/each}</g>
    <text x={(r0 + w0 + cw) / 2} y={sy + (narrow ? 31 : 54)} text-anchor="middle" class="cap" data-in="0.62">{mode === 'zero' ? 'switched off' : fixed ? (narrow ? 'average' : 'always the average') : narrow ? 'how much' : 'how much it reads'}</text>

    <!-- the move between levels sets a transform on data-in parts, so the position goes on the inner group -->
    <g data-in="0.64"><g transform="translate({(r0 + w0 + cw) / 2} {sy + (narrow ? 48 : 71)})" class="key" class:fixed={edited}>
      <line x1="-31" x2="-15" y1="-3.5" y2="-3.5" class="avg" /><text x="-10" class="cap">average</text>
    </g></g>

    <!-- what it adds, on its way to the decision -->
    <g data-in="0.62" data-fx={narrow ? 'down' : 'right'}><g opacity={flow}>
      {#if narrow}
        <path d="M{w0 + cw / 2} {sy + 8 * G.cell + 3} V{top + G.bh + 34} H{G.ax0 + 6} V{G.ay - 18}" class="arrow {fixed ? 'blue' : 'rose'}" style:stroke-width={1.4 + 3 * phi} style:marker-end="none" />
        <path d="M{G.ax0} {G.ay - 20} l6 10 l6 -10 z" class="tip" class:fixed />
      {:else}
        <line x1={w0 + cw + 4} x2={G.ax0 - 10} y1={sy} y2={sy} class="arrow {fixed ? 'blue' : 'rose'}" style:stroke-width={1.4 + 3 * phi} style:marker-end="none" />
        <path d="M{G.ax0 - 13} {sy - 6} l10 6 l-10 6 z" class="tip" class:fixed />
      {/if}
    </g></g>

    <!-- the decision, on the scale of Fig. 0: photos on water above it, on land below -->
    <g data-in="0.66" data-fx="right" data-d="0.18">
      <line x1={G.ax0} x2={G.ax1} y1={G.ay} y2={G.ay} class="axis" />
      <line x1={X(0)} x2={X(0)} y1={G.ay - G.lane - G.th - 4} y2={G.ay + G.lane + G.th + 4} class="line" />
      <text x={G.ax0} y={G.ay + G.lane + G.th + (narrow ? 26 : 30)} class="pole">← landbird</text>
      <text x={G.ax1} y={G.ay + G.lane + G.th + (narrow ? 26 : 30)} text-anchor="end" class="pole">waterbird →</text>
      {#if !narrow}
        <text x={X(0)} y={G.ay - G.lane - G.th - 12} class="cap" text-anchor="middle">m(x) = 0</text>
      {/if}
    </g>
    <g data-in="0.74">
      <!-- the same kind of bird on land and on water: the gap is what the background adds, and the edit closes it -->
      {#each [PHOTOS[2], PHOTOS[3]] as p (p.bird)}
        {@const a = X(margin(p))}
        <g class="gap" class:off={cur.bird !== p.bird}>
          <line x1={a} x2={X(margin({ bird: p.bird, on: 'water' }))} y1={G.ay} y2={G.ay} class="push" />
          <text x={a} y={G.ay - 12} class="moved halo" class:gone={edited}>moved by the water</text>
        </g>
      {/each}
    </g>
    {#each PHOTOS as p, i}
      {@const x = i === sel && run.current < 1 ? G.ax0 + (X(margin(p)) - G.ax0) * push : X(margin(p))}
      {@const up = p.on === 'water'}
      {@const y = up ? G.ay - G.lane - G.th : G.ay + G.lane}
      <g class="ph" class:on={sel === i} class:back={cur.bird !== p.bird && !edited} style:opacity={i === sel && run.current < 1 ? Math.min(1, push * 6) : null} class:bad={!right(p)} role="button" tabindex="0" aria-pressed={sel === i} aria-label="{p.bird} on {p.on}, called {called(p)}"
        onclick={() => choose(i)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); } }} data-in={0.72 + 0.03 * i}>
        <line x1={x} x2={x} y1={G.ay} y2={up ? y + G.th : y} class="stem" />
        <image href={BASE + p.img} {x} {y} width={G.th} height={G.th} transform="translate({-G.th / 2} 0)" preserveAspectRatio="xMidYMid slice" class="thumb" />
        <rect x={x - G.th / 2} {y} width={G.th} height={G.th} rx="7" class="rim" />
        <circle cx={x} cy={G.ay} r={sel === i ? 6.5 : 4} class="dot" data-m={i === 0 ? 'ring' : undefined} />
      </g>
    {/each}
    {#if fly < 1}
      {@const y0 = cur.on === 'water' ? G.ay - G.lane - G.th : G.ay + G.lane}
      {@const size = G.th + (G.ph - G.th) * fly}
      <image href={BASE + cur.img} x={X(margin(cur)) - G.th / 2 + (G.px - X(margin(cur)) + G.th / 2) * fly} y={y0 + (G.cy - G.ph / 2 - y0) * fly} width={size} height={size} preserveAspectRatio="xMidYMid slice" class="photo flying" />
    {/if}
  </svg>

  <p class="what" class:wrong={!right(shown)} data-in="0.5" style:left="{G.px}px" style:top="{hdH + G.cy + G.ph / 2 + (narrow ? 6 : 10)}px" style:width={narrow ? null : `${G.ph + 8}px`}>
    <b>{shown.bird === 'landbird' ? 'Landbird' : 'Waterbird'} on {shown.on}</b><br />{narrow ? '' : `${PUSH} `}<span>{narrow ? 'called' : 'Called'} a {called(shown)}{narrow ? '' : '.'}</span>
  </p>
  <div class="foot">
    <div class="seg pick" role="group" aria-label="Edit the component" data-in="0.8">
      {#each MODES as m}<button aria-pressed={mode === m.key} aria-label={m.label} class:ours={m.ours} onclick={() => (mode = m.key)}>{narrow ? (m.short ?? m.label) : m.label}</button>{/each}
    </div>
    <p class="pnote" data-in="0.84" aria-live="polite">{NOTE}</p>
  </div>
</div>

<style>
  .photo { clip-path: inset(0 round 8px); }
  .say { font-family: var(--serif); font-size: 15.5px; fill: var(--muted); }
  .say .rose { fill: var(--rose-ink); font-style: italic; }
  .say .blue { fill: var(--blue); font-style: italic; }
  .band { fill: var(--rose); transition: fill 0.4s; }
  .band.fixed, .tip.fixed { fill: var(--blue); }
  .tip { fill: var(--rose); transition: fill 0.4s; }
  .avg { fill: none; stroke: var(--ink-2); stroke-width: 1; stroke-dasharray: 2 3; transition: opacity 0.3s; }
  .avg.fixed { opacity: 0; }
  .halo.gone { opacity: 0; }
  .halo { transition: opacity 0.3s; }
  .key { transition: opacity 0.3s; }
  .key.fixed { opacity: 0; }
  .halo { paint-order: stroke; stroke: var(--bg); stroke-width: 4px; stroke-linejoin: round; }
  .axis { stroke: var(--line); stroke-width: 3; }
  .line { stroke: var(--ink-2); stroke-width: 1; stroke-dasharray: 3 3; }
  .pole { font-family: var(--serif); font-size: 15px; fill: var(--ink-2); }
  .push { stroke: var(--rose); stroke-width: 4; }
  .gap { transition: opacity 0.4s; }
  .gap.off { opacity: 0; }
  .ph { cursor: pointer; outline: none; }
  .ph .thumb, .ph .stem { transition: opacity 0.3s; }
  .ph.back .thumb, .ph.back .stem, .ph.back .dot { opacity: 0.5; }
  .ph.back:hover .thumb { opacity: 1; }
  .ph:hover .rim { stroke: var(--faint); }
  .thumb { clip-path: inset(0 round 7px); }
  .rim { fill: transparent; stroke: transparent; stroke-width: 2; }
  .ph.on .rim { stroke: var(--ink); }
  .ph:focus-visible .rim { stroke: var(--blue); stroke-width: 3; }
  .stem { stroke: var(--faint); stroke-width: 1; }
  .dot { fill: var(--blue); stroke: var(--bg); stroke-width: 2; }
  .ph .dot { transition: fill 0.3s, r 0.2s, opacity 0.3s; }
  .ph.bad .dot { fill: var(--rose); }
  .moved { font-family: var(--serif); font-size: 14px; font-style: italic; fill: var(--rose-ink); }
  .what { position: absolute; margin: 0; font-size: 14.5px; line-height: 1.4; color: var(--ink-2); }
  .what b { font-weight: 500; color: var(--ink); }
  .what span { color: var(--blue); }
  .what.wrong span { color: var(--rose-ink); }
  .foot { position: absolute; left: 24px; right: 24px; bottom: 20px; display: flex; align-items: center; gap: 28px; }
  .pick { flex: none; flex-wrap: nowrap; background: var(--surface); }
  .pick button { white-space: nowrap; min-height: 40px; padding: 8px 15px; }
  .pick button.ours[aria-pressed='true'] { background: var(--blue); }
  .flying { pointer-events: none; }
  .pnote { margin: 0; max-width: 500px; text-wrap: balance; font-size: 15px; line-height: 1.45; font-style: italic; color: var(--ink-2); }
  :global(.ez.narrow) .lvl > svg { flex: none; }
  :global(.ez.narrow) .foot { position: static; display: block; padding: 6px 14px 0; }
  :global(.ez.narrow) .pick { display: flex; }
  :global(.ez.narrow) .pick button { flex: 1; padding: 8px 6px; font-size: 14px; }
  :global(.ez.narrow) .pnote { margin-top: 10px; font-size: 14px; }
  :global(.ez.narrow) .what { font-size: 14px; white-space: nowrap; }
</style>
