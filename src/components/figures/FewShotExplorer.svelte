<script>
  // Real predictions of the five-slice model on two test slices, for models trained on 1, 8, 16 and 91 patients:
  // Figs. 4.4 to 4.7 of the bachelor's thesis. Each image in public/mri holds six 384 px tiles, in grey levels:
  // the slice, the expert mask, then the predicted probability for each training size (the thesis' colour scale
  // turned back into numbers). Dice and AUROC are computed here, on the slice shown.
  import { onMount } from 'svelte';
  const N = 384, SIZES = [1, 8, 16, 91], BASE = import.meta.env.BASE_URL;
  const SLICES = [{ key: 'large', src: 'mri/large-lesion.webp', label: 'Large lesion' }, { key: 'small', src: 'mri/small-lesions.webp', label: 'Small lesions' }];
  const BLUE = [45, 78, 123], ROSE = [214, 114, 111];

  let si = $state(0), k = $state(0);
  let cut = $state(0.32);
  let data = $state.raw([null, null]);
  let cp = $state(), co = $state(), plot = $state();
  let w = $state(0);
  let shownP = null, raf = 0; // the probabilities on screen, which move from one training size to the next

  // Dice at every threshold and the AUROC, from the histograms of the two classes
  function score(p, g) {
    const a = new Float64Array(256), b = new Float64Array(256);
    for (let i = 0; i < p.length; i++) (g[i] ? a : b)[p[i]]++;
    let A = 0, B = 0;
    for (let v = 0; v < 256; v++) { A += a[v]; B += b[v]; }
    let tp = 0, fp = 0, area = 0;
    const dice = new Float64Array(256); // dice[v]: tumour where p > v
    for (let v = 255; v >= 0; v--) {
      dice[v] = (2 * tp) / (tp + fp + A);
      area += b[v] * (tp + a[v] / 2);
      tp += a[v]; fp += b[v];
    }
    let best = 0;
    dice.forEach((d, v) => { if (d > dice[best]) best = v; });
    return { dice, auroc: area / (A * B), best };
  }

  async function load(i) {
    const im = new Image();
    im.src = BASE.replace(/\/?$/, '/') + SLICES[i].src;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = 6 * N; c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const tile = (t) => { const d = x.getImageData(t * N, 0, N, N).data, o = new Uint8Array(N * N); for (let j = 0; j < o.length; j++) o[j] = d[4 * j]; return o; };
    const mask = tile(1).map((v) => (v > 127 ? 1 : 0));
    const edge = new Uint8Array(N * N);
    for (let j = N; j < N * (N - 1); j++) if (mask[j] && !(mask[j - 1] && mask[j + 1] && mask[j - N] && mask[j + N])) edge[j] = edge[j + 1] = edge[j + N] = 1;
    const preds = SIZES.map((_, t) => tile(2 + t));
    const next = [...data];
    next[i] = { img: tile(0), mask, edge, preds, scores: preds.map((p) => score(p, mask)) };
    data = next;
  }
  onMount(() => { load(0).then(() => load(1)); return () => cancelAnimationFrame(raf); });

  const D = $derived(data[si]);
  const S = $derived(D?.scores[k]);
  const lv = $derived(Math.round(cut * 255));
  const f2 = (v) => v.toFixed(2);

  function draw(p, t) {
    const a = new ImageData(N, N), b = new ImageData(N, N), A = a.data, B = b.data;
    for (let j = 0; j < N * N; j++) {
      const o = 4 * j, v = p[j] / 255, g = D.img[j] * 0.92;
      // the raw output: paper to ink
      A[o] = 247 - 221 * v; A[o + 1] = 249 - 224 * v; A[o + 2] = 250 - 228 * v; A[o + 3] = 255;
      const on = p[j] > t;
      const c = on ? (D.mask[j] ? BLUE : ROSE) : null;
      for (let q = 0; q < 3; q++) B[o + q] = D.edge[j] ? 255 : c ? g * 0.4 + c[q] * 0.75 : g;
      B[o + 3] = 255;
    }
    cp.getContext('2d').putImageData(a, 0, 0);
    co.getContext('2d').putImageData(b, 0, 0);
  }
  // another training size: the probabilities move there instead of jumping
  let shownSlice = -1;
  $effect(() => {
    if (!D || !cp || !co) return;
    const to = D.preds[k], t = lv;
    cancelAnimationFrame(raf);
    if (shownP === to || shownSlice !== si || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shownP = to; shownSlice = si;
      return draw(to, t);
    }
    const from = shownP, mid = new Uint8Array(N * N);
    let t0 = 0;
    const step = (now) => {
      t0 ||= now;
      const u = Math.min(1, (now - t0) / 450), e = u * u * (3 - 2 * u);
      if (u === 1) { shownP = to; draw(to, t); return; }
      for (let j = 0; j < mid.length; j++) mid[j] = from[j] + (to[j] - from[j]) * e;
      shownP = mid;
      draw(mid, t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });

  // ---- Dice against the threshold
  const PH = 140, M = { l: 30, r: 34, t: 12, b: 30 };
  const X = (v) => M.l + v * (w - M.l - M.r), Y = (d) => M.t + (1 - d) * (PH - M.t - M.b);
  const path = (s) => Array.from(s.dice, (d, v) => `${v ? 'L' : 'M'}${X(v / 255).toFixed(1)} ${Y(d).toFixed(1)}`).join('');
  const move = (e) => {
    if (e.type === 'pointerdown') plot.setPointerCapture(e.pointerId);
    else if (!plot.hasPointerCapture(e.pointerId)) return;
    cut = Math.max(0, Math.min(0.99, (e.clientX - plot.getBoundingClientRect().left - M.l) / (w - M.l - M.r)));
  };
  const key = (e) => {
    const d = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1 }[e.key];
    if (d) { e.preventDefault(); cut = Math.max(0, Math.min(0.99, cut + d)); }
  };
</script>

<div class="fx">
  <div class="controls">
    <div><span class="cap">Patients used for training</span>
      <div class="seg" role="group" aria-label="Patients used for training">{#each SIZES as s, i}<button aria-pressed={k === i} onclick={() => (k = i)}>{s}</button>{/each}</div></div>
    <div><span class="cap">Test slice</span>
      <div class="seg" role="group" aria-label="Test slice">{#each SLICES as s, i}<button aria-pressed={si === i} onclick={() => (si = i)}>{s.label}</button>{/each}</div></div>
  </div>

  <div class="views">
    <figure><canvas bind:this={cp} width={N} height={N} role="img" aria-label="Predicted tumour probability for each pixel"></canvas>
      <figcaption>Darker pixels indicate a higher predicted probability of tumour.</figcaption></figure>
    <figure><canvas bind:this={co} width={N} height={N} role="img" aria-label="Pixels above the threshold drawn over the scan, with the expert’s outline"></canvas>
      <figcaption><span><i class="hit"></i>Correctly marked</span> <span><i class="fa"></i>False positive</span> <span><i class="ol"></i>Expert outline</span></figcaption></figure>
  </div>

  <div class="scores">
    <div class="plot" bind:clientWidth={w}>
      <p class="cap">Dice for every threshold · drag</p>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg bind:this={plot} width={w} height={PH} role="slider" tabindex="0" aria-label="Threshold above which a pixel counts as tumour" aria-valuemin="0" aria-valuemax="0.99" aria-valuenow={+f2(cut)}
        onpointerdown={move} onpointermove={move} onkeydown={key}>
        {#each [0, 0.5, 1] as d}<line x1={M.l} x2={w - M.r} y1={Y(d)} y2={Y(d)} class="grid" /><text x={M.l - 6} y={Y(d) + 4} text-anchor="end">{d}</text>{/each}
        <text x={M.l} y={PH - 4}>0</text><text x={w - M.r} y={PH - 4} text-anchor="end">1</text>
        <text x={(M.l + w - M.r) / 2} y={PH - 4} text-anchor="middle">threshold</text>
        {#if D && w}
          {#each D.scores as s, i}{#if i !== k}<path d={path(s)} class="other" />{/if}{/each}
          <path d={path(S)} class="cur" />
          <line x1={X(cut)} x2={X(cut)} y1={M.t - 6} y2={PH - M.b} class="cut" />
          <circle cx={X(cut)} cy={Y(S.dice[lv])} r="6" class="dot" />
        {/if}
      </svg>
    </div>
    <dl>
      <div><dt>Dice</dt><dd>{S ? f2(S.dice[lv]) : '–'}</dd><span>at threshold {f2(cut)} · Highest Dice shown {S ? f2(S.dice[S.best]) : '–'}</span></div>
      <div><dt>Pixel AUROC</dt><dd>{S ? f2(S.auroc) : '–'}</dd><span>AUROC uses all thresholds.</span></div>
    </dl>
  </div>
</div>

<style>
  .cap { display: block; margin: 0 0 6px; font-family: var(--serif); font-size: 13.5px; line-height: 1.4; color: var(--muted); font-variant-numeric: lining-nums; }
  .controls { display: flex; flex-wrap: wrap; gap: 14px 32px; margin-bottom: 14px; }
  .seg button { font-size: 14px; min-height: 38px; min-width: 44px; }
  .views { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; max-width: 560px; margin: 0 auto; }
  figure { margin: 0; min-width: 0; }
  canvas { display: block; width: 100%; height: auto; border-radius: 8px; border: 1px solid var(--line-soft); box-sizing: border-box; }
  .views figcaption { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 8px 0 0; padding: 0; border: 0; font-family: var(--serif); font-size: 13.5px; line-height: 1.5; color: var(--muted); font-variant-numeric: lining-nums; }
  .views i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
  .hit { background: var(--blue); } .fa { background: var(--rose); } .ol { border: 1.5px solid var(--ink-2); box-sizing: border-box; }
  .scores { display: grid; grid-template-columns: minmax(0, 1fr) 200px; gap: 12px 32px; align-items: center; margin-top: 14px; }
  .plot { min-width: 0; }
  .plot svg { display: block; touch-action: pan-y; cursor: ew-resize; }
  .plot text { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); }
  .grid { stroke: var(--line-soft); }
  .other { fill: none; stroke: #c2c9d2; stroke-width: 1.3; }
  .cur { fill: none; stroke: var(--blue); stroke-width: 2.2; }
  .cut { stroke: var(--ink); stroke-width: 1.2; stroke-dasharray: 3 3; }
  .dot { fill: var(--ink); stroke: #ffffff; stroke-width: 2; }
  dl { margin: 0; display: grid; gap: 8px; }
  dt { font-family: var(--serif); font-size: 13.5px; color: var(--muted); font-variant-numeric: lining-nums; }
  dd { margin: 0; font-family: var(--display); font-size: 29px; line-height: 1.05; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  dl span { display: block; font-size: 14px; line-height: 1.35; color: var(--muted); }
  @media (max-width: 640px) {
    .views { gap: 8px; }
    .scores { grid-template-columns: 1fr; }
    dl { grid-template-columns: 1fr 1fr; }
  }
</style>
