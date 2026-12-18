<script>
  // How a 2D filter becomes a 5-slice 3D filter. The repository uses centre initialisation:
  // the middle slice gets the 2D weights (RGB channels summed, since MRI is greyscale), the rest
  // start at zero. "Average" spreads the same weights over all five slices, for comparison.
  // Synthetic volume and a stand-in 3x3 edge filter; the property shown holds for any filter.
  const N = 28, D = 13, K = 5;
  let mode = $state('centre');
  let z = $state(6); // centre slice of the 5-slice window

  // a lesion whose cross-section grows then shrinks through the scan, plus soft tissue texture
  const vol = Array.from({ length: D }, (_, s) => {
    const r = Math.max(0, 9 * Math.sin((Math.PI * (s + 0.5)) / D) - 1.5);
    const cx = 13 + (s - 6) * 0.6, cy = 14;
    return Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => {
      const dd = Math.hypot(x - cx, y - cy);
      const tissue = 0.25 + 0.08 * Math.sin(x * 0.7 + s) * Math.cos(y * 0.5);
      return dd < r ? 0.95 : tissue + (dd < r + 1.5 ? 0.2 : 0);
    }));
  });
  const W2 = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]; // stand-in pretrained 2D filter (horizontal edges)
  const wDepth = $derived(mode === 'centre' ? [0, 0, 1, 0, 0] : [0.2, 0.2, 0.2, 0.2, 0.2]);

  function conv2(img) {
    return Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => {
      let s = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const yy = Math.min(N - 1, Math.max(0, y + j)), xx = Math.min(N - 1, Math.max(0, x + i));
        s += W2[j + 1][i + 1] * img[yy][xx];
      }
      return s;
    }));
  }
  const per = vol.map(conv2);
  const out3 = $derived(Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) =>
    wDepth.reduce((a, w, k) => a + w * per[Math.min(D - 1, Math.max(0, z - 2 + k))][y][x], 0))));
  const out2 = $derived(per[z]);
  const diff = $derived.by(() => {
    let a = 0, b = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { a += Math.abs(out3[y][x] - out2[y][x]); b += Math.abs(out2[y][x]); }
    return b ? a / b : 0;
  });
  const cell = (v, scale) => {
    const t = Math.max(-1, Math.min(1, v / scale));
    // neutral diverging scale: ink for positive, warm sand for negative (coral and blue keep their site-wide meaning)
    return t >= 0 ? `rgba(26,25,22,${t * 0.85})` : `rgba(168,128,62,${-t})`;
  };
  const grey = (v) => `rgb(${Math.round(250 - 220 * v)},${Math.round(248 - 220 * v)},${Math.round(243 - 215 * v)})`;
</script>

<div class="it">
  <div class="controls">
    <div class="seg" role="group" aria-label="Initialisation">
      <button aria-pressed={mode === 'centre'} onclick={() => (mode = 'centre')}>Centre (used)</button>
      <button aria-pressed={mode === 'average'} onclick={() => (mode = 'average')}>Average</button>
    </div>
    <label class="slider">
      <span class="label">Position in the scan · slice <b class="num">{z + 1}</b> of {D}</span>
      <input type="range" min="2" max={D - 3} step="1" bind:value={z} />
    </label>
  </div>

  <div class="stack">
    {#each [0, 1, 2, 3, 4] as k}
      {@const s = Math.min(D - 1, Math.max(0, z - 2 + k))}
      <div class="slice">
        <svg viewBox="0 0 {N} {N}" class="img" class:mid={k === 2}>
          {#each vol[s] as row, y}{#each row as v, x}<rect {x} {y} width="1.02" height="1.02" fill={grey(v)} />{/each}{/each}
        </svg>
        <div class="w"><span class="wb" style:height="{wDepth[k] * 100}%"></span></div>
        <span class="wl num">{wDepth[k].toFixed(1)}</span>
      </div>
    {/each}
  </div>

  <div class="outs">
    <figure>
      <svg viewBox="0 0 {N} {N}" class="img">{#each out3 as row, y}{#each row as v, x}<rect {x} {y} width="1.02" height="1.02" fill={cell(v, 2)} />{/each}{/each}</svg>
      <figcaption class="label">Inflated 3D filter, 5 slices</figcaption>
    </figure>
    <span class="eq">{diff < 1e-9 ? '=' : '≠'}</span>
    <figure>
      <svg viewBox="0 0 {N} {N}" class="img">{#each out2 as row, y}{#each row as v, x}<rect {x} {y} width="1.02" height="1.02" fill={cell(v, 2)} />{/each}{/each}</svg>
      <figcaption class="label">Pretrained 2D filter, middle slice</figcaption>
    </figure>
    <p class="read">
      {#if diff < 1e-9}
        Identical. At the start of training the 3D model computes exactly what the 2D model would on the middle slice, so nothing it learned is lost. Fine-tuning then teaches it to use the neighbours.
      {:else}
        They differ by <b class="num">{(diff * 100).toFixed(0)}%</b>. Averaging mixes in slices where the lesion has a different outline, so the pretrained edge response is blurred before training even starts.
      {/if}
    </p>
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px 24px; margin-bottom: 20px; }
  .seg button { font-size: 11px; padding: 8px 14px; min-height: 38px; text-transform: none; }
  .slider { display: flex; flex-direction: column; gap: 6px; flex: 1 1 220px; max-width: 340px; }
  .slider .label { font-size: 11px; }
  .slider b { color: var(--ink); font-weight: 500; }
  input[type='range'] { width: 100%; accent-color: var(--blue); }
  .stack { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
  .slice { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .img { width: 100%; border-radius: 6px; shape-rendering: crispEdges; }
  .img.mid { outline: 2px solid var(--ink); outline-offset: 2px; }
  .w { width: 10px; height: 36px; background: var(--line-soft); border-radius: 3px; display: flex; align-items: flex-end; }
  .wb { width: 100%; background: var(--blue); border-radius: 3px; transition: height 0.35s ease; }
  .wl { font-family: var(--mono); font-size: 11px; color: var(--muted); }
  .outs { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 20px; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--line-soft); }
  .outs figure { margin: 0; width: 150px; display: flex; flex-direction: column; gap: 6px; }
  .outs figcaption { font-size: 10px; line-height: 1.4; }
  .eq { font-family: var(--display); font-size: 40px; color: var(--ink); }
  .read { flex: 1 1 220px; margin: 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); }
  .read b { font-weight: 500; color: var(--coral-ink); }
</style>
