<script>
  // A project card's thumbnail: a small live version of one of the project's own figures, drawn from the same data.
  // It rests on the result; hovering or focusing the card rewinds it and plays it again, on a loop while the
  // pointer stays. On a touch screen it plays once, when the card first comes into view. With reduced motion it
  // only shows the result.
  //   tree   the delivery planner's real search tree on the write-up's map (delivery_bb.js): the bounded search
  //          grows in its own depth-first order over the faint tree an exhaustive search would visit; the cuts in
  //          coral, then the best plan in blue
  //   spmv   nlpkkt240 on four GPUs (spmv3.js): work and traffic per GPU, cyclic → 1D block → 1D graph partitions
  //   audio  queries missed (one dot per 1%, rounded) by the hand-built and the learned fingerprint as the
  //          conditions get harder (songfinder.js, Table 3)
  //   mri    a test slice segmented by models trained on 1, 8, 16 and 91 patients (public/mri, thesis Figs. 4.4–4.7)
  //   syco   every edit of the sycophancy report's Fig. 2, moving out from Gemma today, then the output-rule frontier
  import { onMount } from 'svelte';
  import { BB_TREE as T } from '../../data/delivery_bb.js';
  import { RANKS } from '../../data/spmv3.js';
  import { CONDITIONS } from '../../data/songfinder.js';
  import { EDITS, OUTPUT_RULE, LABELLED } from '../../data/sycophancy.js';

  let { kind } = $props();
  const W = 240, H = 124;
  const DUR = { tree: 3400, spmv: 4200, audio: 4400, mri: 4400, syco: 3200 };
  const REWIND = 0.12; // share of a cycle spent rewinding from the result to the start

  let p = $state(1); // position in the cycle; 1 is the result, where the thumbnail rests
  let root = $state(), canvas = $state(), ready = $state(false);

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  // progress through the figure: a quick rewind from the result to the start, then forward at an even pace
  const q = $derived(p < REWIND ? 1 - ease(p / REWIND) : (p - REWIND) / (1 - REWIND));
  const forward = $derived(p >= REWIND);
  // n states, each held a moment, with eased moves between them; during the rewind, straight back through them
  function stage(n, hold = 1, move = 0.75) {
    if (!forward) return q * (n - 1);
    let t = q * (n * hold + (n - 1) * move);
    for (let i = 0; i < n; i++) {
      if (t <= hold || i === n - 1) return i;
      t -= hold;
      if (t <= move) return i + ease(t / move);
      t -= move;
    }
    return n - 1;
  }

  // ---- playback ----
  let raf = 0, wait = 0, hovering = false, playing = false;
  function cycle() {
    playing = true;
    const t0 = performance.now();
    const tick = (now) => {
      p = Math.min(1, (now - t0) / DUR[kind]);
      if (p < 1) { raf = requestAnimationFrame(tick); return; }
      playing = false;
      if (hovering) wait = setTimeout(() => hovering && cycle(), 1300);
    };
    raf = requestAnimationFrame(tick);
  }
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    const card = root.closest('a, .card') ?? root;
    const enter = () => { hovering = true; if (!playing) { clearTimeout(wait); cycle(); } };
    const leave = () => { hovering = false; clearTimeout(wait); };
    const over = (e) => e.pointerType === 'mouse' && enter();
    const out = (e) => e.pointerType === 'mouse' && leave();
    card.addEventListener('pointerenter', over);
    card.addEventListener('pointerleave', out);
    card.addEventListener('focusin', enter);
    card.addEventListener('focusout', leave);
    let io;
    if (matchMedia('(hover: none)').matches) {
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); wait = setTimeout(cycle, 300); } }, { threshold: 0.7 });
      io.observe(root);
    }
    return () => {
      cancelAnimationFrame(raf); clearTimeout(wait); io?.disconnect();
      card.removeEventListener('pointerenter', over); card.removeEventListener('pointerleave', out);
      card.removeEventListener('focusin', enter); card.removeEventListener('focusout', leave);
    };
  });

  // ---- tree: drawn on a canvas, 2,713 nodes ----
  let tree = null;
  function buildTree() {
    const N = T.parent.length, kids = Array.from({ length: N }, () => []), depth = new Array(N).fill(0);
    for (let i = 1; i < N; i++) { kids[T.parent[i]].push(i); depth[i] = depth[T.parent[i]] + 1; }
    const leaves = new Array(N).fill(0);
    for (let i = N - 1; i >= 0; i--) leaves[i] = kids[i].length ? kids[i].reduce((a, c) => a + leaves[c], 0) : 1;
    const a0 = new Array(N).fill(0), a1 = new Array(N).fill(0);
    a1[0] = Math.PI * 2;
    for (let i = 0; i < N; i++) {
      let a = a0[i];
      for (const c of kids[i]) { a0[c] = a; a += ((a1[i] - a0[i]) * leaves[c]) / leaves[i]; a1[c] = a; }
    }
    const MAXD = Math.max(...depth), R0 = 9, RW = (60 - R0) / MAXD, cx = W / 2, cy = H / 2;
    const path = (i) => {
      const P = new Path2D(), r0 = R0 + (depth[i] - 1) * RW + 0.4, r1 = r0 + RW - 0.8;
      const pad = Math.min(0.006, (a1[i] - a0[i]) / 4), s = a0[i] + pad - Math.PI / 2, e = a1[i] - pad - Math.PI / 2;
      P.arc(cx, cy, r0, s, e); P.arc(cx, cy, r1, e, s, true); P.closePath();
      return P;
    };
    const paths = Array.from({ length: N }, (_, i) => (i ? path(i) : null));
    const shown = []; // the bounded search, in the order it visits: [index, state]
    for (let i = 1; i < N; i++) if (T.earliest[i]) shown.push(i);
    const best = new Set(T.best);
    // the exhaustive search, faint, drawn once
    const dpr = devicePixelRatio || 1, ghost = document.createElement('canvas');
    ghost.width = W * dpr; ghost.height = H * dpr;
    const g = ghost.getContext('2d');
    g.scale(dpr, dpr); g.fillStyle = '#f1ede5';
    for (let i = 1; i < N; i++) g.fill(paths[i]);
    tree = { N, paths, shown, best, ghost, dpr };
  }
  function drawTree() {
    const { N, paths, shown, best, ghost, dpr } = tree, c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(ghost, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reach = Math.min(1, q / 0.78) * N, plan = forward ? Math.max(0, (q - 0.8) / 0.2) : q > 0.98 ? 1 : 0;
    for (const i of shown) {
      if (i > reach) break;
      const st = T.earliest[i];
      c.globalAlpha = 1;
      c.fillStyle = st === 2 ? '#e0552f' : '#cfc9be';
      c.fill(paths[i]);
      if (st === 1 && best.has(i) && plan > 0) { c.globalAlpha = plan; c.fillStyle = '#1f4e8c'; c.fill(paths[i]); }
    }
    c.globalAlpha = 1;
  }

  // ---- mri: drawn on a canvas from the thesis' tiles ----
  const MRI_SIZES = [1, 8, 16, 91], M = 192, CUT = Math.round(0.32 * 255); // the write-up's default threshold
  let mri = null, img = null;
  async function loadMri() {
    const im = new Image();
    im.src = import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'mri/large-lesion.webp';
    await im.decode();
    const N = 384, c = document.createElement('canvas');
    c.width = 6 * N; c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const tile = (t) => { // every other pixel: 192 px is enough for a 116 px thumbnail
      const d = x.getImageData(t * N, 0, N, N).data, o = new Uint8Array(M * M);
      for (let r = 0; r < M; r++) for (let k = 0; k < M; k++) o[r * M + k] = d[4 * (2 * r * N + 2 * k)];
      return o;
    };
    const mask = tile(1).map((v) => (v > 127 ? 1 : 0)), edge = new Uint8Array(M * M);
    for (let j = M; j < M * (M - 1); j++) if (mask[j] && !(mask[j - 1] && mask[j + 1] && mask[j - M] && mask[j + M])) edge[j] = 1;
    mri = { scan: tile(0), mask, edge, preds: [2, 3, 4, 5].map(tile) };
    img = new ImageData(M, M);
  }
  const BLUE = [31, 78, 140], CORAL = [224, 85, 47];
  function drawMri(s) {
    const i = Math.floor(s), f = s - i, a = mri.preds[i], b = mri.preds[Math.min(3, i + 1)], D = img.data;
    for (let j = 0; j < M * M; j++) {
      const o = 4 * j, g = mri.scan[j] * 0.92, on = a[j] + (b[j] - a[j]) * f > CUT;
      const c = on ? (mri.mask[j] ? BLUE : CORAL) : null;
      for (let k = 0; k < 3; k++) D[o + k] = mri.edge[j] ? 255 : c ? g * 0.4 + c[k] * 0.75 : g;
      D[o + 3] = 255;
    }
    canvas.getContext('2d').putImageData(img, 0, 0);
  }

  onMount(() => {
    if (kind === 'tree') { canvas.width = W * (devicePixelRatio || 1); canvas.height = H * (devicePixelRatio || 1); buildTree(); ready = true; }
    if (kind === 'mri') loadMri().then(() => { ready = true; });
  });
  $effect(() => {
    if (!ready) return;
    if (kind === 'tree') { q; forward; drawTree(); }
    if (kind === 'mri') drawMri(mriStage);
  });
  const mriStage = $derived(kind === 'mri' ? stage(4, 1, 0.8) : 0);
  const mriLabel = $derived(`${MRI_SIZES[Math.round(mriStage)]} patient${Math.round(mriStage) ? 's' : ''}`);

  // ---- spmv ----
  const PARTS = [[0, 'Cyclic'], [1, '1D block'], [3, '1D graph']];
  const SP = RANKS.nlpkkt240;
  const NNZ = Math.max(...PARTS.flatMap(([k]) => SP[k].nnz)), MIB = Math.max(...PARTS.flatMap(([k]) => SP[k].mib));
  const spS = $derived(kind === 'spmv' ? stage(3) : 0);
  const spBars = $derived.by(() => {
    const i = Math.floor(spS), f = spS - i, A = SP[PARTS[i][0]], B = SP[PARTS[Math.min(2, i + 1)][0]];
    return [0, 1, 2, 3].map((g) => ({ work: lerp(A.nnz[g], B.nnz[g], f) / NNZ, comm: lerp(A.mib[g], B.mib[g], f) / MIB }));
  });

  // ---- audio ----
  const CONDS = ['Clean, 10 s', 'Noise, 5 dB', 'Noise, 0 dB', 'Reverb + noise 5 dB'].map((c) => CONDITIONS.find((x) => x.c === c));
  const COND_LABEL = ['Clean', 'Noise 5 dB', 'Noise 0 dB', 'Reverb + noise'];
  // a fixed shuffle, so a dot that turns coral stays coral as the misses grow
  const RANK = (() => { const r = Array.from({ length: 100 }, (_, i) => i); let s = 7; for (let i = 99; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; })();
  const auS = $derived(kind === 'audio' ? stage(4) : 0);
  const miss = (m) => { const i = Math.floor(auS), f = auS - i; return lerp(100 - CONDS[i][m][0], 100 - CONDS[Math.min(3, i + 1)][m][0], f); };

  // ---- syco ----
  const XM = 46, YM = 62, PL = 14, PR = 8, PT = 14, PB = 16;
  const sx = (v) => PL + (v / XM) * (W - PL - PR), sy = (v) => PT + (1 - v / YM) * (H - PT - PB);
  const TODAY = LABELLED.today;
  const frontier = (() => { const k = OUTPUT_RULE.findIndex(([, y]) => y >= YM); return OUTPUT_RULE.slice(0, k < 0 ? OUTPUT_RULE.length : k + 1).map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(Math.min(y, YM)).toFixed(1)}`).join(''); })();
  // each edit leaves today's point a little after the one before it, in the data's order
  const syT = (i) => Math.max(0, Math.min(1, (q * 1.35 - (i / EDITS.length) * 0.55) / 0.5));
</script>

<div class="lt" bind:this={root} aria-hidden="true">
  {#if kind === 'tree' || kind === 'mri'}
    {#if kind === 'mri'}
      <div class="crop"><canvas bind:this={canvas} class="mri" class:ready width={M} height={M}></canvas><span class="cap" class:ready>{mriLabel}</span></div>
    {:else}
      <canvas bind:this={canvas} class="tree" class:ready width={W} height={H}></canvas>
    {/if}
  {:else}
    <svg width={W} height={H} viewBox="0 0 {W} {H}">
      {#if kind === 'spmv'}
        {#each spBars as b, g}
          {@const x = 26 + g * 52}
          <rect x={x} y={98 - 78 * b.work} width="13" height={78 * b.work} rx="1.5" class="work" />
          <rect x={x + 16} y={98 - 78 * b.comm} width="13" height={Math.max(0.8, 78 * b.comm)} rx="1.5" class="comm" />
          <text x={x + 14.5} y="111" class="tick" text-anchor="middle">GPU {g}</text>
        {/each}
        <line x1="18" x2="230" y1="98.5" y2="98.5" class="axis" />
        <text x="18" y="9" class="cap" text-anchor="start">{PARTS[Math.round(spS)][1]}</text>
        <g class="key"><rect x="152" y="2" width="7" height="7" rx="1" class="work" /><text x="162" y="9">work</text><rect x="192" y="2" width="7" height="7" rx="1" class="comm" /><text x="202" y="9">traffic</text></g>
      {:else if kind === 'audio'}
        {#each [['shazam', 'hand-built', 10], ['grafp', 'learned', 64]] as [m, label, y0]}
          {@const n = miss(m)}
          <text x="41" y={y0 + 6} class="tick">{label}</text>
          {#each RANK as r, i}
            <circle cx={44 + (i % 20) * 8} cy={y0 + 14 + Math.floor(i / 20) * 7.4} r="2.6" class:x={r < Math.round(n)} />
          {/each}
        {/each}
        <text x="41" y="121" class="cap">{COND_LABEL[Math.round(auS)]}</text>
      {:else if kind === 'syco'}
        <rect x={sx(0)} y={sy(YM)} width={sx(TODAY.x) - sx(0)} height={sy(TODAY.y) - sy(YM)} class="goal" />
        <path d="M{sx(0)} {sy(YM)} V{sy(0)} H{sx(XM)}" class="axis" />
        {#each EDITS as e, i}
          {@const t = forward ? ease(syT(i)) : q}
          <circle cx={lerp(sx(TODAY.x), sx(e[0]), t)} cy={lerp(sy(TODAY.y), sy(e[1]), t)} r="1.9" class="pt" class:hollow={e[3]} />
        {/each}
        <path d={frontier} pathLength="1" class="rule" style="stroke-dashoffset: {1 - (forward ? Math.max(0, Math.min(1, (q - 0.55) / 0.4)) : q)}" />
        <circle cx={sx(TODAY.x)} cy={sy(TODAY.y)} r="3.6" class="today" />
        <text x={sx(XM)} y={H - 3} class="tick" text-anchor="end">caving →</text>
        <text x={sx(0)} y={sy(YM) - 5} class="tick">corrections ↑</text>
      {/if}
    </svg>
  {/if}
</div>

<style>
  .lt { position: relative; height: 150px; display: flex; align-items: center; justify-content: center; }
  svg { display: block; overflow: visible; }
  canvas { display: block; opacity: 0; transition: opacity 0.4s ease; }
  canvas.ready { opacity: 1; }
  canvas.tree { width: 240px; height: 124px; }
  /* the slice without most of its black margin */
  .crop { position: relative; width: 116px; height: 116px; border-radius: 6px; overflow: hidden; background: #000; }
  canvas.mri { position: absolute; left: 50%; top: 50%; width: 158px; height: 158px; transform: translate(-50%, -50%); }
  .cap { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; fill: var(--faint); color: var(--faint); }
  /* on the scan's black corner, so it never leaves a narrow card */
  span.cap { position: absolute; left: 7px; bottom: 5px; font-size: 9px; color: rgba(255, 255, 255, 0.78); white-space: nowrap; opacity: 0; transition: opacity 0.4s ease; }
  span.cap.ready { opacity: 1; }
  .tick { font-family: var(--mono); font-size: 9.5px; fill: var(--faint); }
  .key text { font-family: var(--mono); font-size: 9.5px; fill: var(--faint); }
  .axis { fill: none; stroke: var(--line); stroke-width: 1; }
  .work { fill: var(--ink-2); }
  .comm { fill: var(--coral); }
  circle { fill: #ddd7cb; }
  circle.x { fill: var(--coral); }
  .goal { fill: var(--blue-wash); opacity: 0.5; }
  .pt { fill: #cfc8bb; }
  .pt.hollow { fill: var(--surface); stroke: #c2bbad; stroke-width: 0.8; }
  .rule { fill: none; stroke: var(--ink); stroke-width: 1.4; stroke-dasharray: 1; }
  .today { fill: var(--ink); stroke: var(--surface); stroke-width: 1.5; }
</style>
