<script>
  // Level 1 of Fig. 2: one residual layer of ViT-L/14 (layer 21).
  // Real: pre-LayerNorm branches (ln_1, ln_2), 16 attention heads of 64 dimensions whose OV outputs are summed
  // and added to the stream, an MLP W_in (4096 x 1024) -> GELU -> W_out (1024 x 4096) also added back, and the
  // residual stream of 257 tokens x 1024. Matrices are drawn rows x columns as height x width, to scale.
  // Each card shows where its head's class token looks, the image reduced to 5 x 5 cells.
  // Illustrative: those patterns and every matrix entry.
  import { CARDS } from './attention.js';
  let { w, h, narrow, zoom } = $props();
  const TARGET = 10; // head 11
  let hover = $state(null);
  let hdH = $state(90);
  const SH = $derived(h - hdH);
  const act = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };

  // deterministic pseudo-random numbers, so the drawing is the same on every load
  function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
  const r = rng(21);
  const CELLS = Array.from({ length: 64 }, () => r() * 2 - 1);
  const tone = (v) => (v >= 0 ? `rgba(52,48,42,${0.06 + 0.42 * v})` : `rgba(168,128,78,${0.06 + 0.42 * -v})`);
  const pat = (v, hot) => (hot ? `rgba(224,85,47,${0.08 + v * 0.8})` : `rgba(52,48,42,${0.06 + v * 0.7})`);

  // ---- wide geometry: a band for the stream at the bottom, two panels above it
  const G = $derived.by(() => {
    const P = 16;
    const ys = SH - 64, bt = ys - 20, bb = ys + 20; // stream band: five lanes, 7.5 px apart
    const T = 4, PB = bt - 46; // panels
    const A0 = 86, A1 = Math.round(w * 0.62), M0 = A1 + 74, M1 = w - P;
    // attention: 2 rows of 8 cards, the second row offset by half a pitch so the first row's wires pass between cards
    const pitch = (A1 - A0 - 28) / 8.5, cw = pitch - 12;
    const ps = Math.min(cw - 10, 52); // the 5 x 5 pattern
    const ch = ps + 40;
    const sy = PB - 30; // the sum bar
    const zone0 = T + 50, zone1 = sy - 16;
    const y1 = Math.round(zone0 + (zone1 - zone0 - (2 * ch + 14)) / 2);
    // MLP: x (1024) -> W_in (4096 x 1024) -> GELU -> W_out (1024 x 4096) -> out (1024)
    const inner = M1 - M0 - 32, gap = 20, vw = 8;
    const u = Math.min((inner - 3 * vw - 4 * gap) / 5, (PB - T - 100) / 4);
    const chainW = 3 * vw + 4 * gap + 5 * u;
    const mx = M0 + 16 + (inner - chainW) / 2;
    const yc = Math.round((T + 44 + PB) / 2 + 4);
    const X = { x: mx, win: mx + vw + gap, hid: mx + vw + 2 * gap + u, wout: mx + 2 * vw + 3 * gap + u, out: mx + 2 * vw + 4 * gap + 5 * u };
    return { P, ys, bt, bb, T, PB, A0, A1, M0, M1, pitch, cw, ps, ch, sy, y1, u, vw, yc, X };
  });
  const cardX = (hh) => G.A0 + 14 + (hh % 8) * G.pitch + (hh >= 8 ? G.pitch / 2 : 0);
  const cardY = (hh) => G.y1 + (hh >= 8 ? G.ch + 14 : 0);
  const cx = (hh) => cardX(hh) + G.cw / 2;
  const portA = $derived(Math.round((G.T + G.PB) / 2)); // where the normalised stream enters each panel
  const xw1 = $derived(cx(15)); // the attention output leaves at the end of the sum bar
  const xw2 = $derived(G.X.out + G.vw / 2);

  // ---- narrow geometry: the stream runs down the left edge
  const N = $derived.by(() => {
    const b0 = 8, b1 = 28; // band x range
    const px0 = 74, px1 = w - 4;
    const pitch = (px1 - px0 - 16) / 4, cw = pitch - 8;
    const ps = Math.min(cw - 10, 24), ch = ps + 36;
    const at = 4, ct = at + 44; // attention panel top, cards top
    const sy = ct + 4 * (ch + 8) + 10, ab = sy + 40;
    const mt = ab + 16, u = Math.min(18, (px1 - px0 - 24 - 3 * 8 - 4 * 12) / 5);
    const myc = mt + 58 + 2 * u;
    const mb = myc + 2 * u + 34;
    const mxw = 3 * 8 + 4 * 12 + 5 * u, mx = px0 + 12 + (px1 - px0 - 24 - mxw) / 2;
    const X = { x: mx, win: mx + 8 + 12, hid: mx + 8 + 24 + u, wout: mx + 16 + 36 + u, out: mx + 16 + 48 + 5 * u };
    return { b0, b1, bx: (b0 + b1) / 2, px0, px1, pitch, cw, ps, ch, at, ct, sy, ab, mt, u, myc, mb, X };
  });
</script>

{#snippet card(hh, x, y, cw, ps)}
  {@const cell = ps / 5}
  {@const gx = x + (cw - ps) / 2}
  {@const hot = hh === TARGET}
  <rect {x} {y} width={cw} height={ps + (narrow ? 36 : 40) - 4} rx="5" class="cardbg" />
  <text x={x + 5} y={y + 11} class="hn">h{hh + 1}</text>
  {#each CARDS[hh] as row, i}{#each row as v, j}
    <rect x={gx + j * cell} y={y + 15 + i * cell} width={cell - 0.6} height={cell - 0.6} fill={pat(v, hot)} data-m="cell" />
  {/each}{/each}
  <!-- OV glyph: W_V (64 x 1024: short and wide), then W_O (1024 x 64: tall and thin) -->
  {@const oy = y + 15 + ps + 6}
  <rect x={gx} y={oy + 5} width={ps * 0.55} height="3.5" rx="1" class="ovg" data-m="wv" />
  <path d="M{gx + ps * 0.55 + 2} {oy + 6.75} h{ps * 0.12}" class="ovw" />
  <rect x={gx + ps * 0.75} y={oy} width="3.5" height={narrow ? 12 : 14} rx="1" class="ovg" data-m="wo" />
{/snippet}

{#snippet matrix(x, y, mw, mh, rows, cols, seed)}
  {#each Array(rows) as _, i}{#each Array(cols) as _, j}
    <rect x={x + (j * mw) / cols} y={y + (i * mh) / rows} width={mw / cols + 0.2} height={mh / rows + 0.2} fill={tone(CELLS[(i * 7 + j * 13 + seed) % 64])} />
  {/each}{/each}
  <rect {x} {y} width={mw} height={mh} class="mframe" />
{/snippet}

{#snippet vec(x, y, vw, vh, n, seed)}
  <rect {x} {y} width={vw} height={vh} class="vecb" />
  {#each Array(n) as _, k}<rect x={x + 1.5} y={y + 1.5 + (k * (vh - 3)) / n} width={vw - 3} height={(vh - 3) / n - 0.5} fill={tone(CELLS[(k * 11 + seed) % 64])} />{/each}
{/snippet}

{#snippet band(x0, x1, y0, y1, vertical)}
  <g data-m="band">
  {#if !vertical}
    <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx="5" class="band" />
    <!-- five lanes stand for the 257 tokens: the class token on top, then patches -->
    {#each Array(5) as _, i}
      <path d="M{x0 + 6} {y0 + 5 + i * ((y1 - y0 - 10) / 4)} H{x1 - 6}" class="row" class:cls={i === 0} />
    {/each}
    <path d="M{x0 + 6} {y0 + 5} H{x1 - 6}" class="row cls flow" />
  {:else}
    <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx="5" class="band" />
    {#each Array(5) as _, i}
      <path d="M{x0 + 4 + i * ((x1 - x0 - 8) / 4)} {y0 + 6} V{y1 - 6}" class="row" class:cls={i === 0} />
    {/each}
    <path d="M{x0 + 4} {y0 + 6} V{y1 - 6}" class="row cls flow" />
  {/if}
  </g>
{/snippet}

{#snippet plus(x, y)}
  <circle cx={x} cy={y} r="10" class="plus" />
  <path d="M{x - 5} {y} h10 M{x} {y - 5} v10" class="plusx" />
{/snippet}

{#snippet ln(x, y, t)}
  <rect x={x - 17} y={y - 10} width="34" height="20" rx="4" class="op" />
  <text {x} y={y + 3.5} class="optx" text-anchor="middle">{t}</text>
{/snippet}

{#snippet mlp(X, yc, u, vw, labels)}
  {@render vec(X.x, yc - u / 2, vw, u, 6, 3)}
  <path d="M{X.x + vw + 2} {yc} H{X.win - 3}" class="arrow faint" />
  {@render matrix(X.win, yc - 2 * u, u, 4 * u, 16, 4, 5)}
  <path d="M{X.win + u + 2} {yc} H{X.hid - 3}" class="arrow faint" />
  {@render vec(X.hid, yc - 2 * u, vw, 4 * u, 20, 9)}
  <path d="M{X.hid + vw + 2} {yc} H{X.wout - 3}" class="arrow faint" />
  {@render matrix(X.wout, yc - u / 2, 4 * u, u, 4, 16, 17)}
  <path d="M{X.wout + 4 * u + 2} {yc} H{X.out - 3}" class="arrow faint" />
  {@render vec(X.out, yc - u / 2, vw, u, 6, 23)}
  <!-- names above, sizes inside the matrices, widths of the vectors below (above for the output, whose wire leaves below) -->
  {#if labels}
    <text x={X.win + u / 2} y={yc - 2 * u - 8} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">in</tspan></text>
  {:else}
    <text x={X.win - 4} y={yc - 2 * u + 12} class="m sm" text-anchor="end">W<tspan class="sb" dy="3">in</tspan></text>
  {/if}
  <text x={X.hid + vw / 2} y={yc - 2 * u - 8} class="cap ink" text-anchor="middle">GELU</text>
  <text x={X.wout + 2 * u} y={yc - u / 2 - 8} class="m sm" text-anchor="middle">W<tspan class="sb" dy="3">out</tspan></text>
  <text transform="translate({X.win + u / 2 + 3.5} {yc}) rotate(-90)" class="cap ink halo" text-anchor="middle">{labels ? '4096 × 1024' : '4096×1024'}</text>
  <text x={X.wout + 2 * u} y={yc + 3.5} class="cap ink halo" text-anchor="middle">{labels ? '1024 × 4096' : '1024×4096'}</text>
  {#if labels}
    <text x={X.x + vw / 2} y={yc + u / 2 + 15} class="cap" text-anchor="middle">1024</text>
    <text x={X.hid + vw / 2} y={yc + 2 * u + 15} class="cap" text-anchor="middle">4096</text>
    <text x={X.out + vw / 2} y={yc - u / 2 - 8} class="cap" text-anchor="middle">1024</text>
  {/if}
{/snippet}

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">Layer 21</span>
    <span class="sub">{narrow ? 'Tap' : 'Click'} head 11. The 16 attention heads update the stream. The MLP then reads the updated stream and adds its own result.</span>
  </div>

  {#if !narrow}
    <svg width={w} height={SH} role="img" aria-label="Layer 21: the residual stream of 257 token vectors feeds, through ln_1, 16 attention heads whose outputs are summed and added back; then, through ln_2, an MLP from 1024 to 4096 to 1024 dimensions whose output is also added back.">
      <!-- the residual stream -->
      {@render band(-8, w + 8, G.bt, G.bb, false)}
      <text x={G.P} y={G.bb + 22} class="cap" data-m="stream">residual stream · 257 tokens × 1024 · layer 20 → layer 22</text>

      <!-- attention branch: read through ln_1, 16 heads, sum, add -->
      <g data-in="0.5" data-fx="up">
      <path d="M{G.A0 - 36} {G.bt} V{portA} H{G.A0 - 3}" class="wire in" />
      <circle cx={G.A0 - 36} cy={G.bt} r="2.6" class="tap" />
      <path d="M{G.A0 - 12} {portA} H{G.A0 - 2}" class="arrow" />
      {@render ln(G.A0 - 36, (G.bt + portA) / 2 + 30, 'ln_1')}
      </g>
      <g data-in="0.52" data-fx="right">
      <rect x={G.A0} y={G.T} width={G.A1 - G.A0} height={G.PB - G.T} rx="12" class="box" />
      <text x={G.A0 + 14} y={G.T + 21} class="lbl">Multi‑head attention</text>
      <text x={G.A0 + 14} y={G.T + 37} class="cap">16 heads × 64 dims</text>
      <!-- one key, on one line -->
      <g transform="translate({G.A1 - 326} {G.T + 14})">
        {#each [0, 1, 2] as i}{#each [0, 1, 2] as j}<rect x={j * 4} y={i * 4} width="3.4" height="3.4" fill={pat(CARDS[3][i + 1][j + 1], false)} />{/each}{/each}
        <text x="18" y="10" class="cap ink">QK · where CLS looks</text>
        <rect x="170" y="4" width="11" height="3.5" rx="1" class="ovg" />
        <rect x="184" y="0" width="3.5" height="12" rx="1" class="ovg" />
        <text x="196" y="10" class="cap ink">OV · what to write</text>
      </g>
      </g>

      {#each Array(16) as _, hh}
        {@const x = cardX(hh)}
        {@const y = cardY(hh)}
        <g data-in={0.59 + (hh % 8) * 0.012 + (hh >= 8 ? 0.02 : 0)} data-fx="down" data-d="0.16">
        <path d="M{cx(hh)} {y + G.ch - 4} V{G.sy}" class="wire" class:hot={hh === TARGET} class:on={hover === hh} />
        {#if hh === TARGET}
          <g class="zt" role="button" tabindex="0" aria-label="Zoom into head 11" onclick={zoom} onkeydown={act(zoom)}
            onpointerenter={() => (hover = hh)} onpointerleave={() => (hover = null)}>
            <rect x={x - 4} y={y - 4} width={G.cw + 8} height={G.ch + 4} fill="transparent" />
            {@render card(hh, x, y, G.cw, G.ps)}
            <rect x={x - 3} y={y - 3} width={G.cw + 6} height={G.ch + 2} rx="7" class="pulse" />
          </g>
        {:else}
          <g class="hcard" role="presentation" onpointerenter={() => (hover = hh)} onpointerleave={() => (hover = null)}>
            {@render card(hh, x, y, G.cw, G.ps)}
          </g>
        {/if}
        </g>
      {/each}
      <g data-in="0.73" data-fx="right">
      <rect x={cx(0) - 3} y={G.sy - 3} width={cx(15) - cx(0) + 6} height="6" rx="3" class="sum" />
      <text x={cx(0) - 10} y={G.sy + 4} class="m sm" text-anchor="end">Σ<tspan class="sb" dy="3">h</tspan></text>
      <text x={cx(0)} y={G.sy + 20} class="cap">every head’s OV output, summed</text>
      </g>
      <g data-in="0.79" data-fx="down">
      <path d="M{xw1} {G.sy + 3} V{G.ys - 12}" class="arrow" />
      {@render plus(xw1, G.ys)}
      </g>
      <text x={Math.min(xw1, G.A1 - 40)} y={G.bb + 22} class="m sm" text-anchor="middle" data-in="0.8">x ← x + Σ<tspan class="sb" dy="3">h</tspan><tspan dy="-3">&nbsp;head</tspan><tspan class="sb" dy="3">h</tspan><tspan dy="-3">(ln</tspan><tspan class="sb" dy="3">1</tspan><tspan dy="-3">(x))</tspan></text>

      <!-- MLP branch: read through ln_2, W_in, GELU, W_out, add -->
      <g data-in="0.68" data-fx="up">
      <path d="M{G.M0 - 36} {G.bt} V{G.yc} H{G.M0}" class="wire in" />
      <circle cx={G.M0 - 36} cy={G.bt} r="2.6" class="tap" />
      {@render ln(G.M0 - 36, (G.bt + G.yc) / 2 + 30, 'ln_2')}
      </g>
      <g data-in="0.7" data-fx="right">
      <rect x={G.M0} y={G.T} width={G.M1 - G.M0} height={G.PB - G.T} rx="12" class="box" />
      <text x={G.M0 + 14} y={G.T + 21} class="lbl">MLP</text>
      <text x={G.M0 + 14} y={G.T + 37} class="cap">1024 → 4096 → 1024</text>
      </g>
      <g data-in="0.76" data-fx="right" data-d="0.18">
      <path d="M{G.M0} {G.yc} H{G.X.x - 2}" class="arrow" />
      {@render mlp(G.X, G.yc, G.u, G.vw, true)}
      </g>
      <g data-in="0.86" data-fx="down">
      <path d="M{xw2} {G.yc + G.u / 2 + 2} V{G.ys - 12}" class="arrow" />
      {@render plus(xw2, G.ys)}
      </g>
      <text x={G.M1} y={G.bb + 22} class="m sm" text-anchor="end" data-in="0.86">x ← x + MLP(ln<tspan class="sb" dy="3">2</tspan><tspan dy="-3">(x))</tspan></text>

      {#if hover !== null}
        {@const tip = `head ${hover + 1}${hover === TARGET ? ' · zoom in' : ''}`}
        {@const half = (tip.length * 6.3 + 18) / 2}
        <!-- sized to its text (Geist Mono at 10.5 px: 6.3 px a character) and kept inside the figure -->
        <g transform="translate({Math.min(Math.max(cx(hover), half + 4), w - half - 4)} {cardY(hover) - 9})" pointer-events="none">
          <rect x={-half} y="-13" width={2 * half} height="18" rx="4" class="tipbox" />
          <text y="0" class="tiptx" text-anchor="middle">{tip}</text>
        </g>
      {/if}
    </svg>
  {:else}
    <svg width={w} height={SH} role="img" aria-label="Layer 21: 16 attention heads and an MLP, each reading a normalised copy of the residual stream and adding its output back.">
      {@render band(N.b0, N.b1, 0, N.mb + 4, true)}

      <!-- attention -->
      <g data-in="0.58" data-fx="right">
      <path d="M{N.b1} {N.at + 24} H{N.px0 - 3}" class="wire in" />
      <path d="M{N.px0 - 10} {N.at + 24} H{N.px0 - 2}" class="arrow" />
      <rect x={N.b1 + 6} y={N.at + 15} width="34" height="18" rx="4" class="op" />
      <text x={N.b1 + 23} y={N.at + 27.5} class="optx" text-anchor="middle">ln_1</text>
      </g>
      <g data-in="0.58" data-fx="right">
      <rect x={N.px0} y={N.at} width={N.px1 - N.px0} height={N.ab - N.at} rx="10" class="box" />
      <text x={N.px0 + 10} y={N.at + 18} class="lbl">Attention</text>
      <text x={N.px0 + 10} y={N.at + 34} class="cap">16 heads × 64 dims</text>
      <g transform="translate({N.px1 - 84} {N.at + 9})">
        {#each [0, 1, 2] as i}{#each [0, 1, 2] as j}<rect x={j * 3.5} y={i * 3.5} width="3" height="3" fill={pat(CARDS[3][i + 1][j + 1], false)} />{/each}{/each}
        <text x="15" y="9" class="cap">QK</text>
        <rect x="44" y="3" width="10" height="3" rx="1" class="ovg" />
        <rect x="56" y="0" width="3" height="10" rx="1" class="ovg" />
        <text x="64" y="9" class="cap">OV</text>
      </g>
      </g>
      {#each Array(16) as _, hh}
        {@const x = N.px0 + 8 + (hh % 4) * N.pitch}
        {@const y = N.ct + Math.floor(hh / 4) * (N.ch + 8)}
        <g data-in={0.63 + (hh % 4) * 0.015 + Math.floor(hh / 4) * 0.02} data-fx="down" data-d="0.16">
        {#if hh === TARGET}
          <g class="zt" role="button" tabindex="0" aria-label="Zoom into head 11" onclick={zoom} onkeydown={act(zoom)}>
            <rect x={x - 4} y={y - 4} width={N.cw + 8} height={N.ch + 4} fill="transparent" />
            {@render card(hh, x, y, N.cw, N.ps)}
            <rect x={x - 3} y={y - 3} width={N.cw + 6} height={N.ch + 2} rx="7" class="pulse" />
          </g>
        {:else}
          {@render card(hh, x, y, N.cw, N.ps)}
        {/if}
        </g>
      {/each}
      <g data-in="0.84" data-fx="left">
      <rect x={N.px0 + 8} y={N.sy - 3} width={N.px1 - N.px0 - 16} height="6" rx="3" class="sum" />
      <text x={N.px0 + 8} y={N.sy + 18} class="cap">Σ<tspan class="sb" dy="2">h</tspan><tspan dy="-2">: all heads, summed</tspan></text>
      <path d="M{N.px0 + 8} {N.sy} H{N.bx + 13}" class="arrow" />
      {@render plus(N.bx, N.sy)}
      </g>
      <text x={N.px0 + 8} y={N.sy + 36} class="m sm" data-in="0.86">x ← x + Σ<tspan class="sb" dy="3">h</tspan><tspan dy="-3">&nbsp;head</tspan><tspan class="sb" dy="3">h</tspan><tspan dy="-3">(ln</tspan><tspan class="sb" dy="3">1</tspan><tspan dy="-3">(x))</tspan></text>

      <!-- MLP -->
      <g data-in="0.71" data-fx="right">
      <path d="M{N.b1} {N.myc} H{N.px0 - 3}" class="wire in" />
      <path d="M{N.px0 - 10} {N.myc} H{N.px0 - 2}" class="arrow" />
      <rect x={N.b1 + 6} y={N.myc - 9} width="34" height="18" rx="4" class="op" />
      <text x={N.b1 + 23} y={N.myc + 3.5} class="optx" text-anchor="middle">ln_2</text>
      </g>
      <g data-in="0.73" data-fx="right">
      <rect x={N.px0} y={N.mt} width={N.px1 - N.px0} height={N.mb - N.mt} rx="10" class="box" />
      <text x={N.px0 + 10} y={N.mt + 18} class="lbl">MLP</text>
      <text x={N.px0 + 10} y={N.mt + 34} class="cap">1024 → 4096 → 1024</text>
      </g>
      <g data-in="0.78" data-fx="right">
      {@render mlp(N.X, N.myc, N.u, 8, false)}
      </g>
      <g data-in="0.86" data-fx="left">
      <path d="M{N.X.out + 4} {N.myc + N.u / 2 + 2} V{N.mb - 16} H{N.bx + 13}" class="arrow" />
      {@render plus(N.bx, N.mb - 16)}
      </g>
    </svg>
  {/if}
</div>

<style>
  .cardbg { fill: var(--surface); stroke: var(--line); stroke-width: 1; transition: fill 0.2s; }
  .hcard:hover .cardbg { fill: var(--wash); }
  .zt .cardbg { fill: #fff6f2; stroke: var(--coral); }
  .ovg { fill: #b8b0a2; }
  .ovw { stroke: #b8b0a2; stroke-width: 1; }
  .zt .ovg { fill: var(--coral); }
  .zt .ovw { stroke: var(--coral); }
  .hn { font-family: var(--mono); font-size: 10px; fill: var(--faint); }
  .zt .hn { fill: var(--coral-ink); }
  .wire { fill: none; stroke: #d3ccbf; stroke-width: 1; transition: stroke 0.2s; }
  .wire.in { stroke: var(--ink-2); stroke-width: 1.3; }
  .wire.on { stroke: var(--ink-2); }
  .wire.hot { stroke: var(--coral); stroke-width: 1.4; }
  .sum { fill: var(--wash); stroke: #bdb5a7; }
  .band { fill: var(--wash); stroke: none; } /* a soft wash carrying its lanes: an outline made it read as ruled paper */
  .row { stroke: #d9d2c5; stroke-width: 1; }
  .row.cls { stroke: var(--ink-2); stroke-width: 1.4; }
  .tap { fill: var(--ink-2); }
  .plusx { stroke: var(--ink); stroke-width: 1.4; }
  .mframe { fill: none; stroke: var(--ink-2); stroke-width: 1; }
  .halo { paint-order: stroke; stroke: rgba(255, 255, 255, 0.9); stroke-width: 3.5px; stroke-linejoin: round; }
  .vecb { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1; }
</style>
