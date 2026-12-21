<script>
  // Level 4 of Fig. 2: one read-write component, why it moves the decision, and the fix.
  // Real: the example of the paper's Fig. 1 (layer 21, head 11 reads "lake", writes "waterbird"); the
  // words W+ / W- shown for the attribute are LAION-2B ViT-L/14's (paper, Fig. 3); the component adds
  // σ_c φ_c(x) w_c with φ_c(x) = r_c^T z̄(x); mean ablation replaces φ_c(x) by its mean over 10k CC3M
  // images, zero ablation by 0 (Sec. 3.4, Table 3). The four photos are Waterbirds images (Figs. 3 and 6).
  // Illustrative: every number on the chart (coefficients, the mean, the rest of the margin), and the
  // linear read-out of the margin, which ignores what ln_post and later blocks do to the component's output.
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { TARGET, comps, div } from './ov.js';
  let { w, h, narrow } = $props();
  const BASE = import.meta.env.BASE_URL;

  const PHI_LAND = 0.1, PHI_WATER = 0.9, PHI_MEAN = 0.35; // reading coefficient on land, on water, CC3M mean
  const K = 1.2; // σ_c · d_clsᵀ P w_c: how far one unit of φ moves the margin
  const REST = { water: -0.15, land: -0.75 }; // the rest of the margin, from the bird itself
  const BIRDS = [
    { key: 'water', name: 'waterbirds', imgs: ['wefix/minority-2-photo.jpg', 'wefix/thumb-waterbird-water.jpg'] },
    { key: 'land', name: 'landbirds', imgs: ['wefix/thumb-landbird-land.jpg', 'wefix/minority-1-photo.jpg'] },
  ];
  const MODES = [
    { key: 'orig', label: 'Original', short: 'Original' },
    { key: 'mean', label: 'Mean ablation', short: 'Mean', ours: true },
    { key: 'zero', label: 'Zero ablation', short: 'Zero' },
  ];
  let mode = $state('orig');
  let t = $state(0.85); // background of the probe: 0 = land, 1 = water
  let reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a = how much φ still follows the input, c = what replaces it
  const a = new Tween(1, { duration: reduced ? 0 : 750, easing: cubicInOut });
  const c = new Tween(PHI_MEAN, { duration: reduced ? 0 : 750, easing: cubicInOut });
  $effect(() => {
    a.set(mode === 'orig' ? 1 : 0);
    c.set(mode === 'zero' ? 0 : PHI_MEAN);
  });
  const phiIn = (u) => PHI_LAND + u * (PHI_WATER - PHI_LAND);
  const phi = (u) => a.current * phiIn(u) + (1 - a.current) * c.current;
  const margin = (bird, u) => REST[bird] + K * phi(u);
  const finalMargin = (bird, u) => REST[bird] + K * (mode === 'orig' ? phiIn(u) : mode === 'mean' ? PHI_MEAN : 0);
  const correct = (bird, u) => (bird === 'water' ? finalMargin(bird, u) > 0 : finalMargin(bird, u) < 0);
  const nCorrect = $derived([0, 1].reduce((n, u) => n + BIRDS.filter((b) => correct(b.key, u)).length, 0));

  // ---- chart geometry, in CSS pixels
  let hdH = $state(90);
  const SH = $derived(h - hdH);
  const CW = $derived(narrow ? w - 16 : w - 24 - 400);
  const CH = $derived(narrow ? 214 : SH - 96);
  const P = { l: 54, r: 148, t: 18, b: 40 };
  const PN = { l: 44, r: 44, t: 14, b: 34 };
  const pad = $derived(narrow ? PN : P);
  const YD = [-1.05, 1.25];
  const X = (u) => pad.l + u * (CW - pad.l - pad.r);
  const Y = (m) => pad.t + (1 - (m - YD[0]) / (YD[1] - YD[0])) * (CH - pad.t - pad.b);
  const tMean = (PHI_MEAN - PHI_LAND) / (PHI_WATER - PHI_LAND);
  const TH = $derived(narrow ? 30 : 40); // thumbnail size

  let svgEl;
  let dragging = false;
  function setFromEvent(e) {
    const rct = svgEl.getBoundingClientRect();
    t = Math.max(0, Math.min(1, (e.clientX - rct.left - pad.l) / (CW - pad.l - pad.r)));
  }
  const down = (e) => { dragging = true; svgEl.setPointerCapture(e.pointerId); setFromEvent(e); };
  const move = (e) => { if (dragging) setFromEvent(e); };
  const up = () => (dragging = false);
  function key(e) {
    const step = e.shiftKey ? 0.2 : 0.05;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { t = Math.max(0, t - step); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { t = Math.min(1, t + step); e.preventDefault(); }
    if (e.key === 'Home') { t = 0; e.preventDefault(); }
    if (e.key === 'End') { t = 1; e.preventDefault(); }
  }
  const fmt = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
  const NOTE = {
    orig: 'The more water in the background, the more the component reads, and the harder it pushes toward “waterbird”: on water, the landbird crosses the line.',
    mean: 'The reading coefficient φ is replaced by its mean φ̄ over 10k general CC3M images. The component keeps its average push but no longer follows the background. Both lines flatten. Each stays on the correct side of zero.',
    zero: 'The reading coefficient φ is set to 0. The background no longer matters, but the average push is gone too, so waterbirds drop below the line. In the paper this costs 12.5 points of worst‑group accuracy.',
  };
</script>

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">One component: reads <span class="kc">lake</span>, writes <span class="kb">waterbird</span></span>
    <span class="sub">{narrow ? 'Drag the background, then fix the component.' : 'What it reads is the attribute; where it writes is the class decision. Drag the background along the chart, then fix the component.'}</span>
  </div>

  <div class="body">
    <div class="anat">
      <div class="rw">
        <span class="k" data-in="0.48">reads</span>
        <span class="vec" data-m="r">{#each comps[TARGET].r as v}<i style:background={div(v, 1)}></i>{/each}</span>
        <span class="eq" data-in="0.5"><i>P r</i><sub>c</sub> ≈ {narrow ? 'attribute' : 'attribute direction'}</span>
      </div>
      {#if !narrow}
        <p class="words" data-in="0.53">the attribute WεFix named: <span class="wc">swimming, flooded, drowning, flooding, sea, lake</span> against <span class="wg">hedge, ivy, trees, tree, shrubs, orchard</span></p>
      {/if}
      <div class="rw">
        <span class="k" data-in="0.55">writes</span>
        <span class="vec" data-m="w">{#each comps[TARGET].w as v}<i style:background={div(v, 1)}></i>{/each}</span>
        <span class="eq" data-in="0.58"><i>P w</i><sub>c</sub> along <i>d</i><sub>cls</sub>{narrow ? '' : ', toward “waterbird”'}</span>
      </div>
      {#if !narrow}
        <p class="form" data-in="0.63">It adds <i>σ<sub>c</sub> φ<sub>c</sub>(x) w<sub>c</sub></i> to the stream, with reading coefficient <i>φ<sub>c</sub>(x) = r<sub>c</sub><sup>⊤</sup>z̄(x)</i>, so it moves the margin by about <i>σ<sub>c</sub> φ<sub>c</sub>(x) · d<sub>cls</sub><sup>⊤</sup>P w<sub>c</sub></i>.</p>
      {/if}
      <div class="seg fix" data-in="0.71" role="group" aria-label="Fix the component">
        {#each MODES as m}<button aria-pressed={mode === m.key} aria-label={m.label} class:ours={m.ours} onclick={() => (mode = m.key)}>{narrow ? m.short : m.label}</button>{/each}
      </div>
      <p class="note" data-in="0.76" aria-live="polite">{NOTE[mode]}</p>
    </div>

    <div class="chart">
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg bind:this={svgEl} width={CW} height={CH} role="img" aria-label="Margin against background for waterbirds and landbirds, {MODES.find((m) => m.key === mode).label.toLowerCase()}: {nCorrect} of 4 examples correct."
        onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
        <g data-in="0.36" data-fx="right" data-d="0.2">
        <rect x={pad.l} y={pad.t} width={CW - pad.l - pad.r} height={Y(0) - pad.t} class="half wb" />
        <rect x={pad.l} y={Y(0)} width={CW - pad.l - pad.r} height={CH - pad.b - Y(0)} class="half lb" />
        <text x={pad.l + 8} y={pad.t + 16} class="cap">called “waterbird”</text>
        <text x={pad.l + 8} y={CH - pad.b - 8} class="cap">called “landbird”</text>
        <line x1={pad.l} x2={CW - pad.r} y1={Y(0)} y2={Y(0)} class="zero" />
        <text x={pad.l - 8} y={pad.t + 10} class="cap" text-anchor="end">m(x)</text>
        <text x={X(0)} y={CH - pad.b + 18} class="cap ink" text-anchor="middle">land</text>
        <text x={X(1)} y={CH - pad.b + 18} class="cap ink" text-anchor="middle">water</text>
        <text x={(X(0) + X(1)) / 2} y={CH - pad.b + 18} class="cap" text-anchor="middle">background →</text>
        </g>
        <g data-in="0.83" data-fx="down">
        <!-- the CC3M mean: the pivot of mean ablation -->
        <line x1={X(tMean)} x2={X(tMean)} y1={pad.t + 22} y2={CH - pad.b - 22} class="meanl" />
        <text x={X(tMean) + 4} y={pad.t + 30} class="cap faint">φ̄<tspan class="sb" dy="2">c</tspan><tspan dy="-2">: CC3M mean</tspan></text>
        </g>

        {#if mode !== 'orig'}
          {#each BIRDS as b}<path d="M{X(0)} {Y(REST[b.key] + K * PHI_LAND)} L{X(1)} {Y(REST[b.key] + K * PHI_WATER)}" class="ghost" data-in="0.64" data-fx="right" data-d="0.18" />{/each}
        {/if}
        {#each BIRDS as b}
          <path d="M{X(0)} {Y(margin(b.key, 0))} L{X(1)} {Y(margin(b.key, 1))}" class="ln" class:dash={b.key === 'land'} data-in={b.key === 'land' ? 0.64 : 0.6} data-fx="right" data-d="0.18" />
          {#each [0, 1] as u}
            {@const ok = correct(b.key, u)}
            {@const yy = Y(margin(b.key, u))}
            <g data-in={(u ? 0.76 : 0.57) + (b.key === 'land' ? 0.04 : 0)}>
            <image href={BASE + b.imgs[u]} x={u ? X(1) + 12 : X(0) - TH - 12} y={yy - TH / 2} width={TH} height={TH} preserveAspectRatio="xMidYMid slice" class="thumb" clip-path="inset(0 round 6px)" />
            <circle cx={X(u)} cy={yy} r="6" class="end" class:ok class:bad={!ok} data-m={b.key === 'land' && u ? 'ring' : undefined} />
            </g>
          {/each}
          <text x={X(1) + TH + 18} y={Y(margin(b.key, 1)) + 4} class="cap ink" data-in="0.83">{narrow ? '' : b.name}</text>
        {/each}

        <!-- the probe -->
        <line x1={X(t)} x2={X(t)} y1={pad.t + (narrow ? 0 : 24)} y2={CH - pad.b} class="probe" data-in="0.55" data-fx="up" />
        <g data-in="0.81">{#each BIRDS as b}<circle cx={X(t)} cy={Y(margin(b.key, t))} r="4" class="pdot" />{/each}</g>
        <g class="handle" data-in="0.5" role="slider" tabindex="0" data-ownkeys aria-label="Background, from land to water" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(t * 100)} aria-valuetext="{Math.round(t * 100)}% water" onkeydown={key}>
          <circle cx={X(t)} cy={CH - pad.b} r="13" fill="transparent" />
          <circle cx={X(t)} cy={CH - pad.b} r="7" class="knob" />
        </g>
        <!-- the decision line; with the component set to zero, a line runs just below it -->
        <text x={X(0) + 14} y={Y(0) + (mode === 'zero' ? -6 : 14)} class="cap ink halo" class:wide={mode === 'zero'} data-in="0.66">{narrow ? 'm = 0' : 'm(x) = 0'}</text>
        {#if !narrow}
          <text x={CW - pad.r - 8} y={pad.t + 16} class="cap ink halo" text-anchor="end" data-in="0.83">
            {#if CW - pad.l - pad.r > 430}φ<tspan class="sb" dy="2">c</tspan><tspan dy="-2">(x) = {phi(t).toFixed(2)}{mode !== 'orig' ? ' (fixed)' : ''} ·&nbsp;</tspan>{/if}push on m(x): {fmt(K * phi(t))}</text>
        {/if}
      </svg>
      <div class="groups" data-in="0.83">
        {#each BIRDS as b}{#each [1, 0] as u}
          {@const ok = correct(b.key, u)}
          <span class="grp" class:bad={!ok}><b>{ok ? '✓' : '✗'}</b> {b.key === 'water' ? 'waterbird' : 'landbird'} on {u ? 'water' : 'land'}</span>
        {/each}{/each}
        <span class="tally num">{nCorrect} of 4 examples correct</span>
      </div>
    </div>
  </div>
</div>

<style>
  .kc { color: var(--coral-ink); }
  .kb { color: var(--blue); }
  .body { flex: 1; min-height: 0; display: grid; grid-template-columns: 372px 1fr; gap: 28px; padding: 12px 24px 14px; }
  .anat { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .rw { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .k { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); width: 50px; }
  .vec { display: inline-flex; border-radius: 2px; overflow: hidden; }
  .vec i { width: 5.25px; height: 14px; display: block; }
  .eq { font-size: 14px; color: var(--ink-2); }
  .eq sub, .form sub { font-size: 70%; }
  .words { margin: -2px 0 4px 60px; font-size: 13.5px; line-height: 1.4; color: var(--muted); }
  .wc { color: var(--coral-ink); font-style: italic; }
  .wg { font-style: italic; color: var(--ink-2); }
  .form { margin: 4px 0 6px; font-size: 14.5px; line-height: 1.45; color: var(--ink-2); }
  .fix { align-self: flex-start; margin-top: 4px; }
  .fix button { padding: 8px 12px; min-height: 38px; font-size: 11px; }
  .fix button.ours[aria-pressed='true'] { background: var(--blue); }
  .note { margin: 4px 0 0; font-size: 14.5px; line-height: 1.45; font-style: italic; color: var(--ink-2); min-height: 6em; }
  .chart { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .chart svg { display: block; overflow: visible; touch-action: none; cursor: ew-resize; }
  .half.wb { fill: #f4f1ea; }
  .half.lb { fill: var(--bg); }
  .zero { stroke: var(--ink-2); stroke-width: 1; }
  .meanl { stroke: var(--faint); stroke-dasharray: 2 3; }
  .ln { stroke: var(--ink); stroke-width: 2; fill: none; }
  .ln.dash { stroke-dasharray: 6 4; }
  .ghost { stroke: var(--faint); stroke-width: 1; stroke-dasharray: 1 3; fill: none; }
  .end { stroke-width: 2; }
  .end.ok { fill: var(--blue); stroke: var(--surface); }
  .end.bad { fill: var(--surface); stroke: var(--coral); stroke-width: 2.5; }
  .thumb { pointer-events: none; }
  .probe { stroke: var(--ink); stroke-width: 1; stroke-dasharray: 3 3; }
  .pdot { fill: var(--ink); }
  .knob { fill: var(--ink); stroke: var(--surface); stroke-width: 2; }
  .handle { cursor: ew-resize; outline: none; }
  .handle:focus-visible .knob { stroke: var(--blue); stroke-width: 3; }
  .halo { paint-order: stroke; stroke: rgba(250, 248, 243, 0.85); stroke-width: 3px; stroke-linejoin: round; }
  .halo.wide { stroke: #f3f0e9; stroke-width: 7px; }
  .groups { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-family: var(--mono); font-size: 11px; color: var(--ink-2); padding-left: 54px; }
  .grp b { color: var(--blue); font-weight: 500; }
  .grp.bad { color: var(--coral-ink); }
  .grp.bad b { color: var(--coral-ink); }
  .tally { margin-left: auto; color: var(--ink); }
  :global(.ez.narrow) .body { grid-template-columns: 1fr; gap: 8px; padding: 8px 8px 10px; }
  :global(.ez.narrow) .note { min-height: 0; font-size: 13px; }
  :global(.ez.narrow) .eq { font-size: 13.5px; }
  :global(.ez.narrow) .anat { gap: 4px; }
  :global(.ez.narrow) .vec i { width: 4px; height: 12px; }
  :global(.ez.narrow) .fix button { padding: 6px 12px; min-height: 34px; }
  :global(.ez.narrow) .groups { padding-left: 0; font-size: 10.5px; gap: 4px 10px; }
  :global(.ez.narrow) .tally { margin-left: 0; }
</style>
