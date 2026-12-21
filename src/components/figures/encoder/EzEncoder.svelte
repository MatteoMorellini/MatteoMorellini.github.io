<script>
  // Level 0 of Fig. 2: the whole ViT-L/14 image encoder, from patches to the class margin.
  // Real: 224 px input, 16 x 16 patches of 14 px, CLS + 256 tokens with position embeddings, width 1024, ln_pre,
  // 24 residual layers, ln_post on the CLS token, P: 1024 -> 768, the embedding f_V(x) on the unit sphere,
  // margin m(x) = d_cls^T f_V(x) with d_cls = t_1 - t_0 (the two class prototypes).
  // Illustrative: the 3-D sketch of the 768-d sphere, where the prototypes and the photo's embedding sit on it,
  // and which patches are drawn as tokens.
  let { w, h, narrow, zoom } = $props();
  const BASE = import.meta.env.BASE_URL;
  const PHOTO = BASE + 'wefix/minority-1-photo.jpg'; // a landbird on water (Fig. 3 of the paper)
  const TARGET = 20; // layer 21
  let hover = $state(null);

  let hdH = $state(90);
  const SH = $derived(h - hdH);
  const act = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };

  // ---- the embedding sphere, drawn in 3-D with an orthographic camera tilted down by 18 degrees
  const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const TW = nrm([0.66, 0.58, 0.48]); // “waterbird” prototype
  const TL = nrm([0.82, 0.02, 0.57]); // “landbird” prototype
  const D = nrm(TW.map((c, i) => c - TL[i])); // d_cls direction
  const F = nrm([-0.45, 0.62, 0.64]); // f_V(x) of the photo: on the waterbird side
  const MF = dot(D, F); // the margin (as a length along d_cls)
  // an orthonormal basis of the decision boundary (the great circle orthogonal to d_cls)
  const E1 = nrm([D[1], -D[0], 0]);
  const E2 = [D[1] * E1[2] - D[2] * E1[1], D[2] * E1[0] - D[0] * E1[2], D[0] * E1[1] - D[1] * E1[0]];
  const TILT = (18 * Math.PI) / 180;
  const view = (p) => [p[0], p[1] * Math.cos(TILT) - p[2] * Math.sin(TILT), p[1] * Math.sin(TILT) + p[2] * Math.cos(TILT)];
  function ring(basisA, basisB, ex, ey, R) {
    // front and back halves of a great circle, as SVG paths
    let front = '', back = '';
    for (let k = 0; k <= 96; k++) {
      const t = (k / 96) * 2 * Math.PI;
      const v = view(basisA.map((c, i) => Math.cos(t) * c + Math.sin(t) * basisB[i]));
      const pt = `${(ex + R * v[0]).toFixed(1)} ${(ey - R * v[1]).toFixed(1)}`;
      if (v[2] >= 0) front += (front && !front.endsWith('|') ? ' L' : ' M') + pt;
      else back += (back && !back.endsWith('|') ? ' L' : ' M') + pt;
      if (k < 96) {
        const t2 = ((k + 1) / 96) * 2 * Math.PI;
        const v2 = view(basisA.map((c, i) => Math.cos(t2) * c + Math.sin(t2) * basisB[i]));
        if ((v[2] >= 0) !== (v2[2] >= 0)) { if (v[2] >= 0) front += '|'; else back += '|'; }
      }
    }
    return { front: front.replaceAll('|', ''), back: back.replaceAll('|', '') };
  }
  function sphere(ex, ey, R) {
    const s = (p, k = 1) => { const v = view(p.map((c) => c * k)); return [ex + R * v[0], ey - R * v[1]]; };
    return {
      eq: ring([1, 0, 0], [0, 0, 1], ex, ey, R),
      bd: ring(E1, E2, ex, ey, R),
      tw: s(TW), tl: s(TL), f: s(F), o: [ex, ey],
      ax0: s(D, -1.22), ax1: s(D, 1.3), foot: s(D, MF),
    };
  }

  // ---- wide geometry
  const G = $derived.by(() => {
    const cy = Math.round(SH * 0.46);
    const img = Math.round(Math.min(150, w * 0.125));
    const ix = 24, iy = cy - img / 2;
    const cx0 = ix + img + 54; // token column
    const xs = cx0 + 30; // lanes leave the column here
    const R = Math.round(Math.min(76, SH * 0.17));
    const ecx = w - R - 92; // labels to the right of the sphere need ~84 px
    const xb1 = ecx - R - 170; // the last layer; ln_post and P sit between it and the sphere
    const xb0 = xs + 76;
    const p = (xb1 - xb0) / 24;
    return { cy, img, ix, iy, cx0, xs, xb0, xb1, p, bw: Math.max(6, p * 0.6), R, ecx };
  });
  const NL = 9, LS = 12; // visible token lanes and their spacing
  const laneY = (i) => G.cy - ((NL - 1) / 2) * LS + i * LS;
  // the eight patches drawn as tokens (row, column of the 16 x 16 grid), top to bottom so the curves do not cross
  const PICK = [[1, 3], [3, 11], [5, 6], [7, 13], [9, 2], [11, 9], [13, 5], [15, 12]];
  const pc = (r, c, x0, y0, s) => [x0 + ((c + 0.5) * s) / 16, y0 + ((r + 0.5) * s) / 16];

  // ---- narrow geometry (vertical)
  const N = $derived.by(() => {
    const cx = Math.round(w * 0.44);
    const img = 84;
    const ty = img + 44; // token row
    const y0 = ty + 38, y1 = y0 + 24 * 5.5;
    const p = (y1 - y0) / 24;
    const R = Math.min(50, (w - 170) / 2);
    return { cx, img, ty, y0, y1, p, R, ecx: Math.round(w / 2 - 10), ecy: y1 + 92 + R };
  });
  const NNL = 7, NLS = 8;
  const laneX = (i) => N.cx - ((NNL - 1) / 2) * NLS + i * NLS;
  const NPICK = [[2, 2], [4, 12], [7, 5], [9, 10], [12, 3], [14, 13]];
  const xp = $derived(G.xb1 + G.bw + 30);
  const S = $derived(narrow ? sphere(N.ecx, N.ecy, N.R) : sphere(G.ecx, G.cy, G.R));
</script>

{#snippet globe(ex, ey, R, full)}
  <circle cx={ex} cy={ey} r={R} class="globe" />
  <path d={S.eq.back} class="eq back" />
  <path d={S.bd.back} class="bd back" />
  <path d={S.eq.front} class="eq" />
  <path d={S.bd.front} class="bd" />
  <!-- d_cls through the origin, and the margin: f_V(x) projected on it -->
  <line x1={S.ax0[0]} y1={S.ax0[1]} x2={S.ax1[0]} y2={S.ax1[1]} class="arrow blue thin" />
  <line x1={S.f[0]} y1={S.f[1]} x2={S.foot[0]} y2={S.foot[1]} class="proj" />
  <line x1={ex} y1={ey} x2={S.foot[0]} y2={S.foot[1]} class="marg" />
  <line x1={ex} y1={ey} x2={S.f[0]} y2={S.f[1]} class="arrow coral" />
  <circle cx={ex} cy={ey} r="2" class="origin" />
  <circle cx={S.tw[0]} cy={S.tw[1]} r="4" class="proto" />
  <circle cx={S.tl[0]} cy={S.tl[1]} r="4" class="proto" />
  <circle cx={S.f[0]} cy={S.f[1]} r="3.4" class="fx" />
  <text x={S.tw[0] + 8} y={S.tw[1] - 4} class="word">“waterbird”</text>
  <text x={S.tl[0] + 9} y={S.tl[1] + 4} class="word">“landbird”</text>
  <text x={S.ax1[0] + 6} y={S.ax1[1] - 2} class="m sm blue">d<tspan class="sb" dy="3">cls</tspan></text>
  <text x={S.f[0] - 6} y={S.f[1] - 9} class="m sm coral" text-anchor="end">f<tspan class="sb" dy="3">V</tspan><tspan dy="-3">(x)</tspan></text>
  {#if full}
    <text x={ex - R - 6} y={ey + R * 0.62} class="cap faint" text-anchor="end">boundary</text>
    <text x={ex - R - 6} y={ey + R * 0.62 + 12} class="cap faint" text-anchor="end">m(x) = 0</text>
  {/if}
{/snippet}

<div class="lvl">
  <div class="hd" bind:clientHeight={hdH}>
    <span class="h">CLIP ViT‑L/14 image encoder</span>
    <span class="sub">{narrow ? 'Tap' : 'Click'} layer 21. The image becomes 257 tokens; 24 residual layers rewrite them; the class token, projected by <i>P</i> and normalised onto the unit sphere, decides the class.</span>
  </div>

  {#if !narrow}
    <svg width={w} height={SH} role="img" aria-label="CLIP ViT-L/14: the image is cut into 256 patches, each becomes a token, a class token is added, 24 residual layers update the 257 token vectors, and the class token is normalised and projected by P onto the unit sphere, where its position along the class decision direction sets the prediction.">
      <defs>
        <radialGradient id="ez-globe" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.6" stop-color="#f4f1ea" />
          <stop offset="1" stop-color="#e3ddd1" />
        </radialGradient>
      </defs>
      <!-- image and its 16 x 16 patch grid -->
      <image href={PHOTO} x={G.ix} y={G.iy} width={G.img} height={G.img} preserveAspectRatio="xMidYMid slice" />
      {#each Array(15) as _, i}
        <line x1={G.ix + ((i + 1) * G.img) / 16} x2={G.ix + ((i + 1) * G.img) / 16} y1={G.iy} y2={G.iy + G.img} class="grid" />
        <line y1={G.iy + ((i + 1) * G.img) / 16} y2={G.iy + ((i + 1) * G.img) / 16} x1={G.ix} x2={G.ix + G.img} class="grid" />
      {/each}
      <text x={G.ix} y={G.iy + G.img + 20} class="cap ink">224 × 224 px</text>
      <text x={G.ix} y={G.iy + G.img + 34} class="cap">16 × 16 patches of 14 px</text>

      <!-- each patch becomes one 1024-d token (8 of 256 drawn); a class token is added on top -->
      {#each PICK as [r, c], i}
        {@const a = pc(r, c, G.ix, G.iy, G.img)}
        {@const y = laneY(i + 1)}
        <rect x={a[0] - G.img / 32} y={a[1] - G.img / 32} width={G.img / 16} height={G.img / 16} class="onepatch" />
        <path d="M{a[0] + G.img / 32} {a[1]} C{G.cx0 - 26} {a[1]} {G.cx0 - 30} {y} {G.cx0 - 2} {y}" class="tok" />
      {/each}
      <text x={G.cx0 + 11} y={laneY(0) - 30} class="cap ink" text-anchor="middle">tokens</text>
      <text x={G.cx0 + 11} y={laneY(0) - 17} class="cap" text-anchor="middle">+ pos</text>
      {#each Array(NL) as _, i}
        <rect x={G.cx0} y={laneY(i) - 4} width="22" height="8" rx="2" class="chip" class:cls={i === 0} />
      {/each}
      <text x={G.cx0 + 11} y={laneY(NL - 1) + 22} class="cap" text-anchor="middle">CLS + 256</text>

      <!-- the residual stream: 257 token vectors of width 1024 (nine lanes drawn) -->
      {#each Array(NL) as _, i}
        <path d="M{G.cx0 + 22} {laneY(i)} H{i === 0 ? G.xb1 + G.bw + 26 : G.xb1 + G.bw}" class="lane" class:cls={i === 0} data-m="lane" />
      {/each}
      <!-- the patch tokens are not read out: past the last layer they fade, and only CLS goes on -->
      <linearGradient id="ez-fade-h" gradientUnits="userSpaceOnUse" x1={G.xb1 + G.bw} x2={G.xb1 + G.bw + 28} y1="0" y2="0">
        <stop offset="0" stop-color="#cfc8bb" /><stop offset="1" stop-color="#cfc8bb" stop-opacity="0" />
      </linearGradient>
      {#each Array(NL - 1) as _, i}<path d="M{G.xb1 + G.bw} {laneY(i + 1)} h28" class="fade" stroke="url(#ez-fade-h)" data-x />{/each}
      <path d="M{G.cx0 + 22} {laneY(0)} H{G.xb1 + G.bw + 26}" class="lane cls flow" />
      <rect x={G.xs + 36} y={laneY(0) - 9} width="14" height={(NL - 1) * LS + 18} rx="4" class="op" />
      <text x={G.xs + 43} y={laneY(NL - 1) + 22} class="cap" text-anchor="middle">ln_pre</text>
      <text x={G.xs + 30} y={laneY(0) - 30} class="cap ink">residual stream</text>
      <text x={G.xs + 30} y={laneY(0) - 17} class="cap">257 × 1024</text>

      <!-- 24 residual layers; WεFix analyses the heads of the last four -->
      <path d="M{G.xb0 + 20 * G.p - 3} {laneY(0) - 22} V{laneY(0) - 28} H{G.xb0 + 23 * G.p + G.bw + 3} V{laneY(0) - 22}" class="brk" data-x />
      <text x={G.xb0 + 21.5 * G.p + G.bw / 2} y={laneY(0) - 36} class="cap blue" text-anchor="middle" data-x>analysed by <tspan class="nocase">WεFix</tspan></text>
      {#each Array(24) as _, i}
        {@const x = G.xb0 + i * G.p}
        {#if i === TARGET}
          <g class="blk target zt" role="button" tabindex="0" aria-label="Zoom into layer 21"
            onclick={zoom} onkeydown={act(zoom)} onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>
            <rect x={x - 6} y={laneY(0) - 22} width={G.bw + 12} height={(NL - 1) * LS + 44} fill="transparent" />
            <rect {x} y={laneY(0) - 14} width={G.bw} height={(NL - 1) * LS + 28} rx="3" class="b" />
            <rect x={x - 4} y={laneY(0) - 18} width={G.bw + 8} height={(NL - 1) * LS + 36} rx="5" class="pulse" />
          </g>
        {:else}
          <g class="blk" class:late={i > TARGET} role="presentation" onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>
            <rect {x} y={laneY(0) - 14} width={G.bw} height={(NL - 1) * LS + 28} rx="3" class="b" />
          </g>
        {/if}
      {/each}
      {#each [0, 11, 20, 23] as i}
        <text x={G.xb0 + i * G.p + G.bw / 2} y={laneY(NL - 1) + 30} class="cap" class:coral={i === TARGET} text-anchor="middle" data-x={i === TARGET ? "" : undefined}>{i + 1}</text>
      {/each}
      <text x={G.xb0} y={laneY(NL - 1) + 50} class="cap" data-x>24 layers of attention + MLP, each adding to the stream</text>
      <path d="M{G.xb0} {laneY(NL - 1) + 66} h18" class="lane cls" />
      <text x={G.xb0 + 24} y={laneY(NL - 1) + 69.5} class="cap">class token (CLS)</text>
      <path d="M{G.xb0 + 150} {laneY(NL - 1) + 66} h18" class="lane" />
      <text x={G.xb0 + 174} y={laneY(NL - 1) + 69.5} class="cap" data-x>patch tokens (8 of 256 drawn)</text>
      {#if hover !== null}
        {@const tx = G.xb0 + hover * G.p + G.bw / 2}
        <g transform="translate({tx} {laneY(0) - 54})" pointer-events="none" data-x>
          <rect x="-34" y="-12" width="68" height="18" rx="4" class="tipbox" />
          <text y="1" class="tiptx" text-anchor="middle">layer {hover + 1}</text>
        </g>
      {/if}

      <!-- only the class token goes on: ln_post, then P onto the unit sphere -->
      <rect x={xp} y={laneY(0) - 9} width="14" height="18" rx="4" class="op" />
      <text x={xp + 7} y={laneY(0) - 16} class="cap" text-anchor="middle">ln_post</text>
      <path d="M{xp + 14} {laneY(0)} H{xp + 30}" class="arrow" />
      <rect x={xp + 34} y={laneY(0) - 18} width="38" height="36" rx="5" class="box mat" />
      <text x={xp + 53} y={laneY(0) + 5.5} class="m" text-anchor="middle">P</text>
      <text x={xp + 53} y={laneY(0) + 32} class="cap" text-anchor="middle">1024 → 768</text>
      <text x={xp + 53} y={laneY(0) + 45} class="cap" text-anchor="middle">then ÷ norm</text>

      <!-- the shared embedding space: the unit sphere in 768 dimensions, sketched in 3-D -->
      {@render globe(G.ecx, G.cy, G.R, true)}
      <path d="M{xp + 72} {laneY(0)} C{xp + 100} {laneY(0)} {S.f[0] - 60} {S.f[1]} {S.f[0] - 6} {S.f[1]}" class="arrow" />
      <text x={G.ecx} y={G.cy + G.R + 28} class="cap ink" text-anchor="middle">unit sphere in 768‑d</text>
      <text x={G.ecx} y={G.cy + G.R + 43} class="cap" text-anchor="middle">m(x) = d<tspan class="sb" dy="3">cls</tspan><tspan dy="-8" class="up">⊤</tspan><tspan dy="5">&nbsp;f</tspan><tspan class="sb" dy="3">V</tspan><tspan dy="-3">(x) &gt; 0</tspan></text>
      <text x={G.ecx} y={G.cy + G.R + 60} class="cap coral" text-anchor="middle">this landbird is called a waterbird</text>

      <text x="24" y={SH - 18} class="note" data-x>A shortcut is any route by which the background, not the bird, moves f<tspan class="sb" dy="3">V</tspan><tspan dy="-3">(x) along d</tspan><tspan class="sb" dy="3">cls</tspan><tspan dy="-3">.</tspan></text>
    </svg>
  {:else}
    <svg width={w} height={SH} role="img" aria-label="CLIP ViT-L/14: patches become tokens, a class token is added, 24 residual layers update them; the class token is projected by P onto the unit sphere, where the class decision is made.">
      <defs>
        <radialGradient id="ez-globe" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.6" stop-color="#f4f1ea" />
          <stop offset="1" stop-color="#e3ddd1" />
        </radialGradient>
      </defs>
      <image href={PHOTO} x={N.cx - N.img / 2} y="6" width={N.img} height={N.img} preserveAspectRatio="xMidYMid slice" />
      {#each Array(15) as _, i}
        <line x1={N.cx - N.img / 2 + ((i + 1) * N.img) / 16} x2={N.cx - N.img / 2 + ((i + 1) * N.img) / 16} y1="6" y2={6 + N.img} class="grid" />
        <line y1={6 + ((i + 1) * N.img) / 16} y2={6 + ((i + 1) * N.img) / 16} x1={N.cx - N.img / 2} x2={N.cx + N.img / 2} class="grid" />
      {/each}
      <text x={N.cx + N.img / 2 + 10} y="40" class="cap ink">224 px</text>
      <text x={N.cx + N.img / 2 + 10} y="54" class="cap">16 × 16</text>
      <text x={N.cx + N.img / 2 + 10} y="68" class="cap">patches</text>
      {#each NPICK as [r, c], i}
        {@const a = pc(r, c, N.cx - N.img / 2, 6, N.img)}
        {@const x = laneX(i + 1)}
        <rect x={a[0] - N.img / 32} y={a[1] - N.img / 32} width={N.img / 16} height={N.img / 16} class="onepatch" />
        <path d="M{a[0]} {a[1] + N.img / 32} C{a[0]} {N.ty - 18} {x} {N.ty - 22} {x} {N.ty - 2}" class="tok" />
      {/each}
      {#each Array(NNL) as _, i}
        <rect x={laneX(i) - 3} y={N.ty} width="6" height="16" rx="2" class="chip" class:cls={i === 0} />
      {/each}
      <text x={laneX(NNL - 1) + 14} y={N.ty + 6} class="cap ink">tokens + pos</text>
      <text x={laneX(NNL - 1) + 14} y={N.ty + 19} class="cap">CLS + 256, × 1024</text>

      {#each Array(NNL) as _, i}
        <path d="M{laneX(i)} {N.ty + 16} V{i === 0 ? N.y1 + 26 : N.y1}" class="lane" class:cls={i === 0} data-m="lane" />
      {/each}
      <!-- the patch tokens are not read out: past the last layer they fade, and only CLS goes on -->
      <linearGradient id="ez-fade-v" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={N.y1} y2={N.y1 + 24}>
        <stop offset="0" stop-color="#cfc8bb" /><stop offset="1" stop-color="#cfc8bb" stop-opacity="0" />
      </linearGradient>
      {#each Array(NNL - 1) as _, i}<path d="M{laneX(i + 1)} {N.y1} v24" class="fade" stroke="url(#ez-fade-v)" data-x />{/each}
      <path d="M{laneX(0)} {N.ty + 16} V{N.y1 + 26}" class="lane cls flow" />
      <rect x={laneX(0) - 9} y={N.y0 - 20} width={(NNL - 1) * NLS + 18} height="10" rx="3" class="op" />
      <text x={laneX(0) - 14} y={N.y0 - 12} class="cap" text-anchor="end">ln_pre</text>
      {#each Array(24) as _, i}
        {@const y = N.y0 + i * N.p}
        {#if i === TARGET}
          <g class="blk target zt" role="button" tabindex="0" aria-label="Zoom into layer 21" onclick={zoom} onkeydown={act(zoom)}>
            <rect x={laneX(0) - 40} y={y - 7} width={(NNL - 1) * NLS + 80} height={N.p + 10} fill="transparent" />
            <rect x={laneX(0) - 12} {y} width={(NNL - 1) * NLS + 24} height={N.p * 0.62} rx="2" class="b" />
            <rect x={laneX(0) - 16} y={y - 3} width={(NNL - 1) * NLS + 32} height={N.p * 0.62 + 6} rx="4" class="pulse" />
          </g>
        {:else}
          <g class="blk" class:late={i > TARGET}><rect x={laneX(0) - 12} {y} width={(NNL - 1) * NLS + 24} height={N.p * 0.62} rx="2" class="b" /></g>
        {/if}
      {/each}
      <text x={laneX(0) - 18} y={N.y0 + N.p * 0.5} class="cap" text-anchor="end">layer 1</text>
      <text x={laneX(0) - 18} y={N.y0 + TARGET * N.p + N.p * 0.5} class="cap coral" text-anchor="end" data-x>21</text>
      <text x={laneX(0) - 18} y={N.y0 + 23 * N.p + N.p * 0.5} class="cap" text-anchor="end">24</text>
      <path d="M{laneX(NNL - 1) + 16} {N.y0 + TARGET * N.p} h4 V{N.y0 + 23 * N.p + N.p * 0.62} h-4" class="brk" data-x />
      <text x={laneX(NNL - 1) + 26} y={N.y0 + 21.2 * N.p} class="cap blue" data-x>analysed</text>
      <text x={laneX(NNL - 1) + 26} y={N.y0 + 21.2 * N.p + 13} class="cap blue" data-x>by <tspan class="nocase">WεFix</tspan></text>

      <rect x={laneX(0) - 9} y={N.y1 + 28} width="18" height="10" rx="3" class="op" />
      <text x={laneX(0) - 16} y={N.y1 + 37} class="cap" text-anchor="end">ln_post</text>
      <rect x={laneX(0) - 15} y={N.y1 + 46} width="30" height="26" rx="4" class="box mat" />
      <text x={laneX(0)} y={N.y1 + 64} class="m sm" text-anchor="middle">P</text>
      <text x={laneX(0) - 22} y={N.y1 + 63} class="cap" text-anchor="end">1024 → 768</text>
      <text x={laneX(0) - 22} y={N.y1 + 76} class="cap" text-anchor="end">÷ norm</text>
      {@render globe(N.ecx, N.ecy, N.R, false)}
      <path d="M{laneX(0)} {N.y1 + 72} C{laneX(0)} {N.y1 + 92} {S.f[0]} {S.f[1] - 34} {S.f[0]} {S.f[1] - 6}" class="arrow" />
      <text x={N.ecx} y={N.ecy + N.R + 24} class="cap ink" text-anchor="middle">unit sphere in 768‑d</text>
      <text x={N.ecx} y={N.ecy + N.R + 39} class="cap coral" text-anchor="middle">m(x) &gt; 0: called a waterbird</text>
    </svg>
  {/if}
</div>

<style>
  .grid { stroke: #fff; stroke-opacity: 0.55; stroke-width: 0.6; }
  .onepatch { fill: none; stroke: #fff; stroke-width: 1.3; }
  .tok { fill: none; stroke: var(--faint); stroke-width: 0.9; stroke-opacity: 0.8; }
  .chip { fill: var(--surface); stroke: #bdb5a7; stroke-width: 1; }
  .chip.cls { fill: var(--ink-2); stroke: var(--ink-2); }
  .blk .b { fill: var(--surface); stroke: #bdb5a7; stroke-width: 1.1; transition: fill 0.2s, stroke 0.2s; }
  .blk.late .b { stroke: var(--blue-soft); }
  .blk:hover .b { fill: var(--wash); }
  .blk.target .b { fill: var(--coral-wash); stroke: var(--coral); }
  .mat { stroke: var(--ink-2); }
  .globe { fill: url(#ez-globe); stroke: #cfc8bb; stroke-width: 1; }
  .eq { fill: none; stroke: #b9b2a5; stroke-width: 0.8; stroke-dasharray: 3 3; }
  .eq.back { stroke-opacity: 0.45; }
  .bd { fill: none; stroke: var(--ink-2); stroke-width: 1; }
  .bd.back { stroke-dasharray: 2 3; stroke-opacity: 0.35; }
  .arrow.thin { stroke-width: 1.2; }
  .proj { stroke: var(--coral); stroke-dasharray: 2 2.5; stroke-width: 1; }
  .marg { stroke: var(--coral); stroke-width: 3.5; stroke-linecap: round; opacity: 0.55; }
  .origin { fill: var(--ink-2); }
  .proto { fill: var(--surface); stroke: var(--blue); stroke-width: 1.6; }
  .fx { fill: var(--coral); stroke: var(--surface); stroke-width: 1.2; }
  .word { font-family: var(--serif); font-size: 14px; fill: var(--ink); }
  .m.blue { fill: var(--blue); }
  .m.coral { fill: var(--coral-ink); }
</style>
