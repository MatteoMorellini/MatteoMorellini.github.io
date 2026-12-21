<script>
  // Level 3 of Fig. 2: the OV matrix of head 11, split by the singular value decomposition.
  // Real: W_OV z̄ = Σ_c σ_c (r_c^T z̄) w_c over at most 64 components (Sec. 3.3 of the paper); the
  // reconstruction from the top-k components is exact at k = 64.
  // Illustrative: a synthetic rank-64 matrix (its 16 x 16 corner), its spectrum and the coefficients.
  import { TARGET, comps, CUM, mMax, div } from './ov.js';
  let { w, h, narrow, zoom } = $props();
  let hdH = $state(90);
  const SH = $derived(h - hdH);
  const act = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  let keep = $state(64);
  let hover = $state(null);
  const cMax = Math.max(...comps.map((c) => Math.abs(c.s * c.phi)));
  const sel = $derived(hover ?? TARGET);
  // the large matrix is always the sum; a hovered component shows in the small outer product next to it
  const lbl = $derived(keep === 64 ? 'all 64 components: exact' : `top ${keep} component${keep > 1 ? 's' : ''}`);
  const leave = (e) => { if (e.pointerType !== 'touch') hover = null; }; // on touch, a tap stays

  const G = $derived.by(() => {
    if (!narrow) {
      const cell = Math.min(11, (SH - 120) / 16);
      const bx = Math.round(Math.max(470, w * 0.43)), bw = (w - 30 - bx) / 64;
      return { cell, mx: 24, my: 34, bx, bw, sy: 160, sh: 110, cy: SH - 124, ch: 58 };
    }
    const cell = 8.5;
    const bw = (w - 28) / 64;
    return { cell, mx: 14, my: 8, bx: 14, bw, sy: 8 + 16 * 8.5 + 136, sh: 70, cy: SH - 60, ch: 46 };
  });
  const tx = $derived(G.bx + (TARGET + 0.5) * G.bw); // the component to zoom into: centre, hit width, height
  const hit = $derived(narrow ? 32 : G.bw + 14);
  const th = $derived((comps[TARGET].s / 1.8) * G.sh);
</script>

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">Head 11’s OV matrix, taken apart</span>
    <span class="sub">The singular value decomposition splits W<sub>OV</sub> into 64 rank‑one components: each reads one direction, scales it, and writes another. Drag the slider; {narrow ? 'tap' : 'hover'} a bar; {narrow ? 'tap' : 'click'} the coral one.</span>
  </div>

  <svg width={w} height={SH} role="img" aria-label="W_OV equals the sum over 64 components of sigma times w times r transposed. Top: the singular values; bottom: how much each component writes for this photo.">
    <!-- the matrix, rebuilt from the components kept -->
    <g data-m="ov">
    {#each CUM[keep - 1] as row, i}{#each row as v, j}
      <rect x={G.mx + j * G.cell} y={G.my + i * G.cell} width={G.cell + 0.2} height={G.cell + 0.2} fill={div(v, mMax)} class="c" />
    {/each}{/each}
    <rect x={G.mx} y={G.my} width={16 * G.cell} height={16 * G.cell} class="frame f" />
    </g>
    <text x={G.mx} y={G.my + 16 * G.cell + 16} class="cap ink" data-in="0.48">{narrow ? 'corner of ' : '16 × 16 corner of '}W<tspan class="sb" dy="2">OV</tspan></text>
    <text x={G.mx} y={G.my + 16 * G.cell + 30} data-in="0.5" class="cap">{lbl}</text>

    <!-- = Σ σ w rᵀ, with the selected component's outer product -->
    <g data-in="0.45" data-fx="right" data-d="0.18">
    {@render formula(narrow ? G.mx + 16 * G.cell + 18 : G.mx + 16 * G.cell + 30, narrow ? G.my + 20 : G.my + 52)}
    </g>

    <!-- spectrum -->
    <text x={G.bx} y={G.sy - G.sh - 18} class="lbl" data-in="0.53" data-x><tspan class="nocase">σ</tspan><tspan class="sb nocase" dy="2">c</tspan><tspan dy="-2">&nbsp;· singular values</tspan></text>
    {#each comps as c, k}
      {@const bh = (c.s / 1.8) * G.sh}
      {#if k !== TARGET}<g data-in={0.54 + k * 0.0036} data-fx="up" data-d="0.16">
        <g class="bar" class:off={k >= keep} class:on={hover === k} role="presentation" onpointerenter={() => (hover = k)} onpointerleave={leave}>
          <rect x={G.bx + k * G.bw} y={G.sy - G.sh} width={G.bw} height={G.sh + (G.cy - G.sy) + G.ch} class="hit" />
          <rect x={G.bx + k * G.bw} y={G.sy - bh} width={Math.max(1.5, G.bw - 1.4)} height={bh} rx="1" class="b" />
        </g>
      </g>{/if}
    {/each}
    <!-- the target last, so that its hit area is not covered by its neighbours -->
    <g data-in={0.54 + TARGET * 0.0036} data-fx="up" data-d="0.16">
      <g class="bar target zt" class:off={TARGET >= keep} role="button" tabindex="0" aria-label="Zoom into component {TARGET + 1}"
        onclick={zoom} onkeydown={act(zoom)} onpointerenter={() => (hover = TARGET)} onpointerleave={leave}>
        <rect x={tx - hit / 2} y={G.sy - G.sh - 4} width={hit} height={G.sh + 8} class="hit" />
        <rect x={G.bx + TARGET * G.bw} y={G.sy - th} width={Math.max(1.5, G.bw - 1.4)} height={th} rx="1" class="b" />
        <rect x={G.bx + TARGET * G.bw - 3} y={G.sy - th - 3} width={G.bw + 4.6} height={th + 6} rx="2" class="pulse" />
      </g>
    </g>
    <rect x={tx - hit / 2} y={G.cy - G.ch - 4} width={hit} height={2 * G.ch} class="lowhit" role="presentation"
      onclick={zoom} onpointerenter={() => (hover = TARGET)} onpointerleave={leave} />
    <line x1={G.bx} x2={G.bx + 64 * G.bw} y1={G.sy} y2={G.sy} class="axis" data-in="0.53" data-fx="right" data-d="0.2" />
    <line x1={G.bx + keep * G.bw - 0.7} x2={G.bx + keep * G.bw - 0.7} y1={G.sy - G.sh} y2={G.sy + 4} class="kline" data-in="0.83" data-fx="down" />
    <text x={G.bx} y={G.sy + 14} class="cap" data-in="0.55">1</text>
    <text x={G.bx + 64 * G.bw} y={G.sy + 14} class="cap" text-anchor="end" data-in="0.78">64</text>
    <foreignObject x={G.bx - 2} y={G.sy + 18} width={64 * G.bw + 4} height="40" data-in="0.73" data-x>
      <label class="kk"><span>keep top <b class="num">{keep}</b></span>
        <input type="range" min="1" max="64" step="1" bind:value={keep} aria-label="Number of components kept in the reconstruction" />
      </label>
    </foreignObject>

    <!-- what each component writes on this photo: σ_c φ_c(x), with φ_c(x) = r_cᵀ z̄(x) -->
    <text x={G.bx} y={G.cy - G.ch - 14} class="lbl" data-in="0.65" data-x><tspan class="nocase">σ</tspan><tspan class="sb nocase" dy="2">c</tspan><tspan class="nocase" dy="-2">&nbsp;φ</tspan><tspan class="sb nocase" dy="2">c</tspan><tspan class="nocase" dy="-2">(x)</tspan><tspan>&nbsp;· {narrow ? 'on this photo' : 'what each writes on this photo'}</tspan></text>
    {#each comps as c, k}
      {@const v = (c.s * c.phi) / cMax}
      <g data-in={0.68 + k * 0.0032} data-fx={v >= 0 ? 'up' : 'down'} data-d="0.11">
      <rect x={G.bx + k * G.bw} y={v >= 0 ? G.cy - v * G.ch : G.cy} width={Math.max(1.5, G.bw - 1.4)} height={Math.abs(v) * G.ch} rx="1"
        class="cb" class:target={k === TARGET} class:on={hover === k} class:neg={v < 0} class:off={k >= keep} />
      </g>
    {/each}
    <line x1={G.bx} x2={G.bx + 64 * G.bw} y1={G.cy} y2={G.cy} class="axis" data-in="0.65" data-fx="right" data-d="0.2" />
    {#if !narrow}
      <text x={G.bx - 8} y={G.cy + 4} class="cap" text-anchor="end" data-in="0.65">0</text>
      <text x="24" y={SH - 34} class="note" data-in="0.83" data-x>On this photo, component {TARGET + 1} has a large reading coefficient φ<tspan class="sb" dy="3">c</tspan><tspan dy="-3">(x) = r</tspan><tspan class="sb" dy="3">c</tspan><tspan dy="-9" class="up">⊤</tspan><tspan dy="6">z̄(x), so it contributes strongly here. Values are illustrative.</tspan></text>
      <text x="24" y={SH - 14} class="note" data-in="0.86" data-x>WεFix scores every component of the heads in the last four layers: 4 × 16 × 64 = 4096 on ViT‑L/14.</text>
    {/if}
  </svg>
</div>

{#snippet formula(x, y)}
  {@const c = comps[sel]}
  {@const k = narrow ? 3.4 : 5}
  <text {x} y={y + 2} class="m" style:font-size={narrow ? '22px' : '28px'} style:font-style="normal">=</text>
  <text x={x + (narrow ? 18 : 28)} {y} class="m">Σ<tspan class="sb" dy="4">c</tspan><tspan dy="-4">&nbsp;σ</tspan><tspan class="sb" dy="4">c</tspan><tspan dy="-4">&nbsp;w</tspan><tspan class="sb" dy="4">c</tspan><tspan dy="-4">&nbsp;r</tspan><tspan class="sb" dy="4">c</tspan><tspan dy="-10" class="up">⊤</tspan></text>
  <g transform="translate({x + (narrow ? 22 : 34)} {y + (narrow ? 30 : 30)})">
    {#each c.w as wv, i}<rect x="0" y={i * k} width={k + 1} height={k} fill={div(wv, 1)} data-m="w" />{/each}
    {#each c.r as rv, j}<rect x={k + 6 + j * k} y={-k - 3} width={k} height={k + 1} fill={div(rv, 1)} data-m="r" />{/each}
    {#each c.w as wv, i}{#each c.r as rv, j}<rect x={k + 6 + j * k} y={i * k} width={k + 0.1} height={k + 0.1} fill={div(wv * rv, 1)} />{/each}{/each}
    <text x={-4} y={8 * k + 4} class="cap faint" text-anchor="end">w</text>
    <text x={k + 6 + 8 * k} y={-k - 8} class="cap faint" text-anchor="middle">r<tspan class="up" dy="-4">⊤</tspan></text>
    <text x={k + 6 + 8 * k} y={16 * k + 16} class="cap" class:coral={sel === TARGET} text-anchor="middle">component {sel + 1}</text>
    {#if !narrow}
      <text x={k + 6 + 8 * k} y={16 * k + 30} class="cap faint" text-anchor="middle">σ = {c.s.toFixed(2)}</text>
    {/if}
  </g>
{/snippet}

<style>
  .frame { fill: none; stroke: var(--line); }
  .bar .hit { fill: transparent; }
  .lowhit { fill: transparent; cursor: pointer; }
  .bar .b { fill: #b8b2a7; transition: fill 0.15s, opacity 0.2s; }
  .bar.off .b { opacity: 0.28; }
  .bar.on .b { fill: var(--ink); }
  .bar.target .b { fill: var(--coral); }
  .axis { stroke: var(--line); }
  .kline { stroke: var(--ink-2); stroke-dasharray: 2 3; }
  .cb { fill: #8a857c; transition: opacity 0.2s, fill 0.15s; pointer-events: none; }
  .cb.neg { fill: #c9b48f; }
  .cb.on { fill: var(--ink); }
  .cb.target { fill: var(--coral); }
  .cb.off { opacity: 0.28; }
  .kk { display: flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 11px; color: var(--muted); height: 40px; }
  .kk b { color: var(--ink); font-weight: 500; display: inline-block; min-width: 2ch; }
  .kk input { flex: 1; accent-color: var(--ink); min-height: 30px; }
</style>
