<script>
  // How the 2D-pretrained network reads a volume: a window of five slices slides along the scan, only the first
  // layer sees the depth, and the mask of the middle slice comes out. Real: the layer shapes (a 5 x 4 x 4 patch
  // embedding on 512 x 512 slices gives 128 x 128 tokens of width 128), which parts are trained, the slice range
  // 80-120 and the stride of one. Synthetic: the scan and its lesion.
  import { onDestroy } from 'svelte';
  const N = 40, FIRST = 80;
  let mode = $state('3d');
  let z = $state(13); // the middle slice of the window
  let seen = $state(Array.from({ length: N }, (_, i) => i === 13));
  let w = $state(0), strip = $state();
  let raf = 0, playing = $state(false);

  const narrow = $derived(w > 0 && w < 640);
  // a lesion that spans slices 8 to 30, drifting as it goes
  const lesion = (i) => {
    const t = (i - 8) / 22;
    return t <= 0 || t >= 1 ? null : { r: 4 + 9 * Math.sin(Math.PI * t) ** 0.8, x: 60 + 5 * t, y: 36 + 10 * t };
  };
  const set = (i) => { z = Math.max(2, Math.min(N - 3, i)); seen[z] = true; };
  const stop = () => { cancelAnimationFrame(raf); playing = false; };
  onDestroy(() => { if (raf) cancelAnimationFrame(raf); });
  function play() {
    if (playing) return stop();
    playing = true;
    seen = seen.map(() => false);
    let t0 = 0, last = 1;
    const step = (t) => {
      t0 ||= t;
      const i = Math.min(N - 3, 2 + Math.floor((t - t0) / 130));
      if (last >= N - 3) { playing = false; return; }
      for (let j = Math.max(2, last + 1); j <= i; j++) seen[j] = true; // a dropped frame skips no slice
      if (i !== last) set(i);
      last = i;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const drag = (e) => {
    if (e.type === 'pointerdown') { stop(); strip.setPointerCapture(e.pointerId); }
    else if (!strip.hasPointerCapture(e.pointerId)) return;
    const b = strip.getBoundingClientRect();
    const to = Math.max(2, Math.min(N - 3, Math.floor(((e.clientX - b.left) / b.width) * N)));
    const from = e.type === 'pointerdown' ? to : z;
    for (let i = from; i !== to; i += Math.sign(to - from)) seen[i] = true; // a quick drag skips no slice
    set(to);
  };
  const key = (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); stop(); set(z + d); }
  };
  const cw = $derived(w / N);
  const H = 46;
  const left = $derived(seen.filter(Boolean).length);
</script>

{#snippet brain(i, mask)}
  {@const l = lesion(i)}
  {#if !mask}<path d="M45 8 C66 8 80 24 80 47 C80 72 66 84 45 84 C24 84 10 72 10 47 C10 24 24 8 45 8 Z" class="tissue" /><path d="M45 12 V80" class="mid" />{/if}
  {#if l}<circle cx={l.x} cy={l.y} r={l.r} class={mask ? 'pred' : 'les'} />{/if}
{/snippet}
{#snippet arrow()}<span class="ar" aria-hidden="true"></span>{/snippet}

<div class="wp" class:narrow bind:clientWidth={w}>
  <div class="controls">
    <div class="seg" role="group" aria-label="First layer">
      <button aria-pressed={mode === '2d'} onclick={() => (mode = '2d')}>2D model</button>
      <button aria-pressed={mode === '3d'} onclick={() => (mode = '3d')}>Five slices</button>
    </div>
    <button class="play" onclick={play}>{playing ? 'Stop' : 'Slide through the scan'}</button>
  </div>

  <p class="cap">The scan from the side · drag the window</p>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="strip" bind:this={strip} role="slider" tabindex="0" aria-label="Middle slice of the window" aria-valuemin={FIRST + 2} aria-valuemax={FIRST + N - 3} aria-valuenow={FIRST + z}
    onpointerdown={drag} onpointermove={drag} onkeydown={key}>
    <svg width={w} height={H + 6} aria-hidden="true">
      {#each { length: N } as _, i}
        {@const l = lesion(i)}
        <rect x={i * cw + 0.5} y="3" width={Math.max(0, cw - 1)} height={H} class="col" />
        {#if l}<rect x={i * cw + 0.5} y={3 + ((l.y - l.r) / 92) * H} width={Math.max(0, cw - 1)} height={((2 * l.r) / 92) * H} class="les" />{/if}
      {/each}
      {#if mode === '3d'}<rect x={(z - 2) * cw} y="1.5" width={5 * cw} height={H + 3} rx="3" class="win" />{/if}
      <rect x={z * cw} y="1.5" width={cw} height={H + 3} rx="2" class="win centre" />
    </svg>
  </div>

  <div class="flow">
    <div class="node pic">
      <svg viewBox="0 0 132 132" aria-hidden="true">
        {#each [4, 3, 2, 1, 0] as k}
          {@const i = z - 2 + k}
          <g transform="translate({k * 10} {40 - k * 10})" class="sl" class:ghost={mode === '2d' && k !== 2} class:on={k === 2}>
            <rect width="90" height="92" rx="4" class="plate" />
            {#if mode === '3d' || k === 2}{@render brain(i, false)}{/if}
          </g>
        {/each}
      </svg>
      <span class="t">{mode === '3d' ? 'five slices' : 'one slice'}</span><span class="s">512 × 512 px each</span>
    </div>
    {@render arrow()}
    <div class="node box" class:trained={mode === '3d'}><span class="t">{mode === '3d' ? '3D' : '2D'} patch embedding</span><span class="s">{mode === '3d' ? '5 × 4 × 4' : '4 × 4'} filters</span><span class="tag">{mode === '3d' ? 'trained' : 'pretrained'}</span></div>
    {@render arrow()}
    <div class="node pic tok">
      <svg viewBox="0 0 92 92" aria-hidden="true">{#each { length: 64 } as _, k}<rect x={(k % 8) * 11.5 + 1} y={Math.floor(k / 8) * 11.5 + 1} width="9.5" height="9.5" rx="1.5" class="token" />{/each}</svg>
      <span class="t">128 × 128 tokens</span><span class="s">the same in both</span>
    </div>
    {@render arrow()}
    <div class="node box"><span class="t">Swin‑B + UPerNet</span><span class="s">121 million weights</span><span class="tag">frozen</span></div>
    {@render arrow()}
    <div class="node box trained"><span class="t">classifier</span><span class="s">tumour or not</span><span class="tag">trained</span></div>
    {@render arrow()}
    <div class="node pic">
      <svg viewBox="0 0 92 94" aria-hidden="true"><rect x="1" y="1" width="90" height="92" rx="4" class="plate" /><g transform="translate(1 1)">{@render brain(z, false)}{@render brain(z, true)}</g></svg>
      <span class="t">mask of slice {FIRST + z}</span><span class="s">{mode === '3d' ? 'the middle one' : 'the same slice'}</span>
    </div>
  </div>

  <p class="cap">The predicted volume · {left} of {N - 4} slices</p>
  <svg width={w} height={H + 6} role="img" aria-label="{left} of {N - 4} slices predicted so far">
    {#each { length: N } as _, i}
      {@const l = lesion(i)}
      <rect x={i * cw + 0.5} y="3" width={Math.max(0, cw - 1)} height={H} class="col" class:empty={!seen[i]} />
      {#if l && seen[i]}<rect x={i * cw + 0.5} y={3 + ((l.y - l.r) / 92) * H} width={Math.max(0, cw - 1)} height={((2 * l.r) / 92) * H} class="pred" />{/if}
    {/each}
    <rect x={z * cw} y="1.5" width={cw} height={H + 3} rx="2" class="win centre" />
  </svg>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
  .seg button, .play { font-size: 14px; min-height: 38px; }
  .play { font-family: var(--serif); color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 999px; padding: 8px 16px; cursor: pointer; font-variant-numeric: lining-nums; }
  .play:hover { border-color: var(--ink); }
  .cap { margin: 0 0 6px; font-family: var(--serif); font-size: 13.5px; line-height: 1.4; color: var(--muted); font-variant-numeric: lining-nums; }
  .strip { touch-action: pan-y; cursor: ew-resize; border-radius: 4px; }
  svg { display: block; }
  .col { fill: #e2e8ee; }
  .col.empty { fill: none; stroke: var(--line); stroke-width: 1; }
  .les { fill: #7f858c; }
  .pred { fill: var(--blue); }
  .win { fill: none; stroke: var(--ink); stroke-width: 1.2; }
  .win.centre { stroke-width: 2; }

  .flow { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 26px 0 24px; }
  .node { display: flex; flex-direction: column; align-items: center; text-align: center; font-family: var(--mono); font-size: 11px; line-height: 1.4; }
  .t { color: var(--ink); } .s { color: var(--muted); font-size: 10.5px; }
  .pic { flex: 0 0 118px; } .pic svg { width: 96px; margin-bottom: 8px; } .pic:first-child svg { width: 112px; }
  .box { flex: 0 1 132px; border: 1px solid var(--line); border-radius: 10px; padding: 12px 8px; background: var(--wash); }
  .box.trained { background: none; border: 1.5px solid var(--blue); }
  .tag { margin-top: 6px; color: var(--muted); font-size: 10.5px; } .trained .tag { color: var(--blue); }
  .ar { flex: 1 1 14px; min-width: 12px; max-width: 40px; height: 1px; background: var(--ink-2); position: relative; }
  .ar::after { content: ''; position: absolute; right: 0; top: -3px; border-left: 6px solid var(--ink-2); border-top: 3.5px solid transparent; border-bottom: 3.5px solid transparent; }
  .plate { fill: #ffffff; stroke: var(--line); }
  .on .plate { stroke: var(--ink); stroke-width: 1.6; }
  .sl { transition: opacity 0.3s; } .ghost { opacity: 0.45; } .ghost .plate { stroke-dasharray: 3 3; }
  .tissue { fill: #d0d8df; } .mid { stroke: #bbc3cb; fill: none; }
  .token { fill: #c2c9d2; }

  .narrow .flow { flex-direction: column; gap: 8px; }
  .narrow .pic { flex: none; } .narrow .box { flex: none; width: 190px; padding: 8px; }
  .narrow .ar { flex: none; width: 1px; min-width: 0; height: 18px; }
  .narrow .ar::after { right: -3px; top: auto; bottom: 0; border: 3.5px solid transparent; border-top: 6px solid var(--ink-2); border-bottom: 0; }
  .narrow .tok svg { width: 64px; }
  @media (prefers-reduced-motion: reduce) { .sl { transition: none; } }
</style>
