<script>
  // Level 2 of Fig. 2: one attention head (layer 21, head 11) of ViT-L/14.
  // Real: shapes (W_Q, W_K, W_V are 64 x 1024, W_O is 1024 x 64), the scaled dot-product softmax, z̄(x) as
  // the attention-weighted sum of the head's normalised input tokens, W_OV = W_O W_V (1024 x 1024, rank <= 64).
  // Illustrative: the attention weights on the photo and every matrix entry.
  import { OV, mMax, div } from './ov.js';
  import { A, WATER } from './attention.js';
  let { w, h, narrow, zoom } = $props();
  const BASE = import.meta.env.BASE_URL;
  const PHOTO = BASE + 'wefix/minority-1-photo.jpg';
  let hdH = $state(90);
  const SH = $derived(h - hdH);
  const act = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  let hover = $state(null); // [row, col] of a patch

  function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
  const r = rng(7);
  const AMAX = Math.max(...A.flat());
  const TOP = A.flat().map((v, k) => [v, Math.floor(k / 16), k % 16]).sort((p, q) => q[0] - p[0]).slice(0, 14);
  const VEC = Array.from({ length: 24 }, () => r() * 2 - 1);
  const tone = (v) => (v >= 0 ? `rgba(52,48,42,${0.08 + 0.8 * v})` : `rgba(168,128,78,${0.08 + 0.8 * -v})`);
  const veil = (a) => 0.52 * Math.pow(1 - a / AMAX, 1.4); // light enough to keep the bird readable

  // ---- geometry: shared by both layouts, with a scale for the 1024 / 64 shapes
  const G = $derived.by(() => {
    if (!narrow) {
      const img = Math.round(Math.min(200, SH * 0.42));
      const ix = 24, iy = Math.round(SH * 0.47 - img / 2);
      const L = Math.round(Math.min(160, SH * 0.33)); // 1024 dims in px
      const x0 = ix + img + Math.max(96, Math.min(160, w - 590 - ix - img)); // the chain below is about 570 px wide
      const oy = SH - L - 72; // top of the OV chain
      return { img, ix, iy, L, s: L / 1024, x0, oy, qy: 28 };
    }
    const img = 128;
    const ix = Math.round(w / 2 - img / 2), iy = 8;
    const L = 84;
    return { img, ix, iy, L, s: L / 1024, x0: 26, oy: iy + img + 208, qy: iy + img + 32 };
  });
  const cell = $derived(G.img / 16);
  const zx = $derived(G.x0), wvx = $derived(G.x0 + (narrow ? 22 : 40));
  const vx = $derived(wvx + G.L + (narrow ? 12 : 36));
  const wox = $derived(vx + 64 * G.s + (narrow ? 12 : 36));
  const outx = $derived(wox + 64 * G.s + (narrow ? 12 : 22));
  const sqx = $derived(outx + (narrow ? 30 : 86));
  const sq = $derived(narrow ? Math.min(84, w - sqx - 10) : 150);
  const ah = $derived(hover ? A[hover[0]][hover[1]] : null);
</script>

{#snippet chain()}
  {@const y0 = G.oy}
  {@const L = G.L}
  {@const n = 64 * G.s}
  <g data-in="0.7" data-fx="down">
  <!-- z̄: 1024-d -->
  <rect x={zx} y={y0} width={narrow ? 9 : 12} height={L} class="vec" />
  {#each VEC as v, k}<rect x={zx + 1.5} y={y0 + 1.5 + (k * (L - 3)) / VEC.length} width={(narrow ? 9 : 12) - 3} height={(L - 3) / VEC.length - 0.6} fill={tone(v)} />{/each}
  <text x={zx + 6} y={y0 - 10} class="m sm" text-anchor="middle">z̄(x)</text>
  <text x={zx + 6} y={y0 + L + 16} class="cap" text-anchor="middle">1024</text>
  </g>
  <g data-in="0.76" data-fx="right" data-d="0.18">
  <!-- W_V: 64 x 1024 -->
  <path d="M{zx + (narrow ? 11 : 15)} {y0 + L / 2} H{wvx - 4}" class="arrow faint" />
  <rect x={wvx} y={y0 + L / 2 - n / 2} width={L} height={n} class="matr" data-m="wv" />
  <text x={wvx + L / 2} y={y0 + L / 2 - n / 2 - 8} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">V</tspan></text>
  <text x={wvx + L / 2} y={y0 + L / 2 + n / 2 + 15} class="cap" text-anchor="middle">64 × 1024</text>
  <!-- the 64-d value -->
  <path d="M{wvx + L + 2} {y0 + L / 2} H{vx - 4}" class="arrow faint" />
  <rect x={vx} y={y0 + L / 2 - n / 2} width={n} height={n} class="vec" />
  <text x={vx + n / 2} y={y0 + L / 2 + n / 2 + 15} class="cap ink" text-anchor="middle">{narrow ? '64' : '64-d'}</text>
  {#if !narrow}<text x={vx + n / 2} y={y0 + L / 2 + n / 2 + 28} class="cap" text-anchor="middle">head space</text>{/if}
  <!-- W_O: 1024 x 64 -->
  <path d="M{vx + n + 2} {y0 + L / 2} H{wox - 4}" class="arrow faint" />
  <rect x={wox} y={y0} width={n} height={L} class="matr" data-m="wo" />
  <text x={wox + n / 2} y={y0 - 10} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">O</tspan></text>
  <text x={wox + n / 2} y={y0 + L + 16} class="cap" text-anchor="middle">{narrow ? '1024×64' : '1024 × 64'}</text>
  <!-- output, added to the stream -->
  <path d="M{wox + n + 2} {y0 + L / 2} H{outx - 4}" class="arrow faint" />
  <rect x={outx} y={y0} width={narrow ? 9 : 12} height={L} class="vec out" />
  {#each VEC as v, k}<rect x={outx + 1.5} y={y0 + 1.5 + (k * (L - 3)) / VEC.length} width={(narrow ? 9 : 12) - 3} height={(L - 3) / VEC.length - 0.6} fill={tone(VEC[(k * 7) % VEC.length] * 0.9)} />{/each}
  {#if !narrow}
    <path d="M{outx + 6} {y0 - 2} V{y0 - 21}" class="arrow faint" />
    <text x={outx + 14} y={y0 - 15} class="cap ink">to the</text>
    <text x={outx + 14} y={y0 - 3} class="cap ink">stream</text>
  {:else}
    <path d="M{outx + 4.5} {y0 - 2} V{y0 - 18}" class="arrow faint" />
    <text x={outx + 4.5} y={y0 - 24} class="cap ink" text-anchor="middle">to the stream</text>
  {/if}
  </g>
  <!-- the product, as one matrix: the zoom target -->
  <g data-in="0.8">
  <path d="M{wvx} {y0 + L + (narrow ? 26 : 30)} v4 H{wox + n} v-4" class="tbr" />
  <text x={(wvx + wox + n) / 2} y={y0 + L + (narrow ? 44 : 50)} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">OV</tspan><tspan dy="-3">&nbsp;= W</tspan><tspan class="sb" dy="3">O</tspan><tspan dy="-3">W</tspan><tspan class="sb" dy="3">V</tspan></text>
  </g>
  <g data-in="0.84" data-fx="down">
  <g class="zt" role="button" tabindex="0" aria-label="Zoom into the OV matrix and its components" onclick={zoom} onkeydown={act(zoom)}>
    <rect x={sqx - 6} y={y0 + L / 2 - sq / 2 - 6} width={sq + 12} height={sq + 12} fill="transparent" />
    <g data-m="ov">
    {#each OV as row, i}{#each row as v, j}
      <rect x={sqx + (j * sq) / 16} y={y0 + L / 2 - sq / 2 + (i * sq) / 16} width={sq / 16 + 0.2} height={sq / 16 + 0.2} fill={div(v, mMax)} class="c" />
    {/each}{/each}
    <rect x={sqx} y={y0 + L / 2 - sq / 2} width={sq} height={sq} class="sqframe f" />
    </g>
    <rect x={sqx - 4} y={y0 + L / 2 - sq / 2 - 4} width={sq + 8} height={sq + 8} rx="4" class="pulse" />
  </g>
  {#if !narrow}
    <text x={sqx + sq / 2} y={y0 + L / 2 - sq / 2 - 22} class="cap ink" text-anchor="middle">W<tspan class="sb" dy="2">OV</tspan><tspan dy="-2">: 1024 × 1024</tspan></text>
    <text x={sqx + sq / 2} y={y0 + L / 2 - sq / 2 - 9} class="cap" text-anchor="middle">rank ≤ 64, corner shown</text>
  {:else}
    <text x={sqx + sq / 2} y={y0 + L / 2 - sq / 2 - 9} class="cap ink" text-anchor="middle">W<tspan class="sb" dy="2">OV</tspan><tspan dy="-2">, a corner</tspan></text>
  {/if}
  </g>
  <g data-in="0.82" data-fx="right">
  {#if !narrow}
    <path d="M{(wvx + wox + n) / 2 + 66} {y0 + L + 46} H{sqx - 34} Q{sqx - 14} {y0 + L + 46} {sqx - 14} {y0 + L / 2 + sq / 2 - 12} V{y0 + L / 2 + 4} H{sqx - 7}" class="arrow faint" />
    <text x={sqx - 40} y={y0 + L + 59} class="cap faint" text-anchor="end">as one matrix</text>
  {:else}
    <path d="M{(wvx + wox + n) / 2 + 58} {y0 + L + 40} H{sqx + sq / 2} V{y0 + L / 2 + sq / 2 + 7}" class="arrow faint" />
  {/if}
  </g>
{/snippet}

{#snippet photo()}
  <g data-m="photos">
  <image href={PHOTO} x={G.ix} y={G.iy} width={G.img} height={G.img} preserveAspectRatio="xMidYMid slice" />
  {#each A as row, i}{#each row as a, j}
    <rect x={G.ix + j * cell} y={G.iy + i * cell} width={cell + 0.2} height={cell + 0.2} class="veil" style:fill-opacity={veil(a)}
      role="presentation" onpointerenter={() => (hover = [i, j])} onpointerleave={() => (hover = null)} />
  {/each}{/each}
  {#if hover}<rect x={G.ix + hover[1] * cell} y={G.iy + hover[0] * cell} width={cell} height={cell} class="hov" />{/if}
  <rect x={G.ix} y={G.iy} width={G.img} height={G.img} class="frame" data-m="photo" />
  </g>
{/snippet}

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">Head 11</span>
    <span class="sub">The QK circuit decides which tokens to read. The OV circuit decides what to write. {narrow ? 'Tap' : 'Click'} the OV matrix: WεFix looks for shortcuts in what is written.</span>
  </div>

  {#if !narrow}
    <svg width={w} height={SH} role="img" aria-label="Head 11: queries and keys give attention weights over the 257 tokens, mostly on the water in this photo; the value-output circuit maps the attention-weighted token mix z̄ through W_V (64 by 1024) and W_O (1024 by 64), a matrix W_OV of rank at most 64.">
      {@render photo()}
      <text x={G.ix} y={G.iy - 12} class="cap ink" data-in="0.56">attention from the class token</text>
      <text x={G.ix} y={G.iy + G.img + 18} class="cap" data-in="0.72">{ah !== null ? `this patch: a = ${(ah * 100).toFixed(1)}%` : `brighter = more attention`}</text>
      <text x={G.ix} y={G.iy + G.img + 32} class="cap" data-in="0.74">{`water rows: ${Math.round(WATER * 100)}% of the attention`}</text>

      <!-- QK lane -->
      {@render qk(G.x0, G.qy)}

      <g data-in="0.5" data-fx="right" data-d="0.18">
      <rect x={G.x0 - 18} y={G.oy - 70} width={sqx + sq - G.x0 + 36} height={G.L + 132} rx="12" class="ovbox" />
      <text x={G.x0 + 4} y={G.oy - 50} class="lbl">OV circuit · what to write</text>
      <text x={G.x0 + 4} y={G.oy - 32} class="cap">z̄(x): the tokens head 11 reads, mixed by attention</text>
      </g>
            <!-- the attended tokens, mixed into z̄ -->
      <g data-in="0.66" data-fx="right" data-d="0.16">
      {#each TOP as [a, i, j]}
        <path d="M{G.ix + (j + 0.5) * cell} {G.iy + (i + 0.5) * cell} C{G.ix + G.img + 40} {G.iy + (i + 0.5) * cell} {zx - 60} {G.oy + G.L / 2} {zx - 12} {G.oy + G.L / 2}"
          class="mix" class:on={hover && hover[0] === i && hover[1] === j} style:stroke-width={0.4 + (a / AMAX) * 2.4} style:stroke-opacity={0.15 + (a / AMAX) * 0.55} />
      {/each}
      <path d="M{zx - 14} {G.oy + G.L / 2} H{zx - 2}" class="arrow coral" />
      <!-- the mix, named once, where it happens: each token in proportion to its weight -->
      <text x={G.x0 - 26} y={G.oy + G.L / 2 + 24} class="m sm" text-anchor="end">Σ<tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;a</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;LN(x</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">)</tspan></text>
      </g>
      {@render chain()}
    </svg>
  {:else}
    <svg width={w} height={SH} role="img" aria-label="Head 11: attention weights from queries and keys, then the value-output circuit W_OV = W_O W_V, a 1024 by 1024 matrix of rank at most 64.">
      {@render photo()}
      <text x={G.ix - 8} y={G.iy + 14} class="cap ink" text-anchor="end" data-in="0.56">attention</text>
      <text x={G.ix - 8} y={G.iy + 28} class="cap" text-anchor="end" data-in="0.56">from CLS</text>
      <text x={w / 2} y={G.iy + G.img + 15} class="cap" text-anchor="middle" data-in="0.72">{ah !== null ? `this patch: a = ${(ah * 100).toFixed(1)}%` : 'brighter = more attention'}</text>
      {@render qk(G.x0, G.qy)}
      <text x={G.x0} y={G.oy - 64} class="lbl" data-in="0.62">OV · what to write</text>
      <text x={G.x0} y={G.oy - 46} class="cap" data-in="0.64">z̄(x) = Σ<tspan class="sb" dy="2">j</tspan><tspan dy="-2">&nbsp;a</tspan><tspan class="sb" dy="2">j</tspan><tspan dy="-2">&nbsp;LN(x</tspan><tspan class="sb" dy="2">j</tspan><tspan dy="-2">), mixed tokens</tspan></text>
      <!-- the attended patches, down the left edge into z̄ -->
      <path d="M{G.ix} {G.iy + G.img - 18} H22 Q10 {G.iy + G.img - 18} 10 {G.iy + G.img - 6} V{G.oy + G.L / 2 - 10} Q10 {G.oy + G.L / 2} 18 {G.oy + G.L / 2} H{zx - 2}" class="arrow coral" data-in="0.66" data-fx="down" data-d="0.16" />
      {@render chain()}
    </svg>
  {/if}
</div>

{#snippet qk(x0, y0)}
  {#if !narrow}
    <g data-in="0.54" data-fx="right" data-d="0.2">
    <rect x={x0 - 18} y={y0 - 20} width={sqx + sq - x0 + 36} height="126" rx="12" class="qkbox" />
    <text x={x0 + 4} y={y0} class="lbl">QK circuit · where to look</text>
    <text x={x0 + 4} y={y0 + 34} class="cap ink">class token</text>
    <path d="M{x0 + 88} {y0 + 30} H{x0 + 106}" class="arrow faint" />
    <rect x={x0 + 110} y={y0 + 24} width="70" height="12" class="matr" />
    <text x={x0 + 145} y={y0 + 17} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">Q</tspan></text>
    <text x={x0 + 188} y={y0 + 34} class="m sm">q</text>
    <text x={x0 + 4} y={y0 + 74} class="cap ink">each token j</text>
    <path d="M{x0 + 88} {y0 + 70} H{x0 + 106}" class="arrow faint" />
    <rect x={x0 + 110} y={y0 + 64} width="70" height="12" class="matr" />
    <text x={x0 + 145} y={y0 + 92} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">K</tspan></text>
    <text x={x0 + 188} y={y0 + 74} class="m sm">k<tspan class="sb" dy="3">j</tspan></text>
    <path d="M{x0 + 204} {y0 + 30} L{x0 + 236} {y0 + 47}" class="arrow faint" />
    <path d="M{x0 + 204} {y0 + 70} L{x0 + 236} {y0 + 55}" class="arrow faint" />
    <!-- two short steps instead of one dense line: how well each token matches, then weights that sum to 1 -->
    <rect x={x0 + 240} y={y0 + 24} width="222" height="54" rx="6" class="op" />
    <text x={x0 + 262} y={y0 + 46} class="m sm">s<tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;= q · k</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;/ √64</tspan></text>
    <text x={x0 + 262} y={y0 + 68} class="m sm">a = softmax(s)</text>
    <text x={x0 + 392} y={y0 + 45} class="cap faint">match</text>
    <text x={x0 + 392} y={y0 + 67} class="cap faint">sums to 1</text>
    <text x={x0 + 110} y={y0 + 58} class="cap faint">64 × 1024 each</text>
    </g>
    <path d="M{x0 + 343} {y0 + 78} V{y0 + 122} H{G.ix + G.img + 7}" class="arrow" data-in="0.64" data-fx="left" />
    <text x={x0 + 349} y={y0 + 119} class="cap" data-in="0.68">a: one weight per token, drawn on the photo</text>
  {:else}
    <g data-in="0.54" data-fx="right" data-d="0.2">
    <rect x="18" y={y0 - 4} width={w - 24} height="84" rx="10" class="qkbox" />
    <text x="28" y={y0 + 14} class="lbl">QK · where to look</text>
    <text x="28" y={y0 + 36} class="m sm">q = W<tspan class="sb" dy="3">Q</tspan><tspan dy="-3">&nbsp;LN(x</tspan><tspan class="sb" dy="3">CLS</tspan><tspan dy="-3">),  k</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;= W</tspan><tspan class="sb" dy="3">K</tspan><tspan dy="-3">&nbsp;LN(x</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">)</tspan></text>
    <text x="28" y={y0 + 60} class="m sm">s<tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;= q · k</tspan><tspan class="sb" dy="3">j</tspan><tspan dy="-3">&nbsp;/ √64,  a = softmax(s)</tspan></text>
    </g>
  {/if}
{/snippet}

<style>
  .veil { fill: #faf8f3; transition: fill-opacity 0.2s; }
  .hov { fill: none; stroke: var(--ink); stroke-width: 1.5; pointer-events: none; }
  .frame { fill: none; stroke: var(--line); }
  .mix { fill: none; stroke: var(--coral); transition: stroke 0.15s; pointer-events: none; }
  .mix.on { stroke: var(--ink); stroke-opacity: 1 !important; }
  .vec { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1; }
  .matr { fill: var(--wash); stroke: var(--ink-2); stroke-width: 1.1; }
  .tbr { fill: none; stroke: var(--faint); stroke-width: 1; }
  .sqframe { fill: none; stroke: var(--ink-2); stroke-width: 1; }
  .ovbox { fill: var(--surface); fill-opacity: 0.6; stroke: var(--line); stroke-width: 1.2; }
  .qkbox { fill: var(--surface); fill-opacity: 0.6; stroke: var(--line); stroke-width: 1.2; }
</style>
