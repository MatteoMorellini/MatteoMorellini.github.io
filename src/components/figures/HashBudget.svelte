<script>
  import { BUDGET } from '../../data/songfinder.js';
  const pts = BUDGET.filter((b) => b[0] !== 'all');
  const all = BUDGET.find((b) => b[0] === 'all');
  let i = $state(4);
  const cur = $derived(pts[i]);
  const W = 260, H = 150, P = { l: 40, r: 10, t: 12, b: 28 };
  const lx = (n) => P.l + ((Math.log10(n) - Math.log10(50)) / (Math.log10(2000) - Math.log10(50))) * (W - P.l - P.r);
  const yConf = (c) => P.t + (1 - c / 0.7) * (H - P.t - P.b);
  const yMs = (m) => P.t + (1 - Math.log10(m / 100) / Math.log10(30)) * (H - P.t - P.b);
  const line = (f) => pts.map((p, k) => `${k ? 'L' : 'M'}${lx(p[0])},${f(p)}`).join(' ');
</script>

<div class="hb">
  <label class="slider">
    <span class="label">Query hashes processed · <b class="num">{cur[0].toLocaleString('en')}</b></span>
    <input type="range" min="0" max={pts.length - 1} step="1" bind:value={i} />
  </label>

  <div class="panels">
    {#each [{ t: 'Confidence', f: (p) => yConf(p[2]), ticks: [0, 0.35, 0.7], ty: yConf, v: cur[2].toFixed(3) }, { t: 'Query time (ms, log)', f: (p) => yMs(p[3]), ticks: [100, 300, 1000, 3000], ty: yMs, v: cur[3].toLocaleString('en') + ' ms' }] as pan}
      <figure class="pan">
        <div class="pt label">{pan.t}<b class="num">{pan.v}</b></div>
        <svg viewBox="0 0 {W} {H}">
          {#each pan.ticks as t}<line x1={P.l} x2={W - P.r} y1={pan.ty(t)} y2={pan.ty(t)} class="g" /><text x={P.l - 6} y={pan.ty(t) + 3} class="tk" text-anchor="end">{t}</text>{/each}
          {#each [50, 200, 1000, 2000] as n}<text x={lx(n)} y={H - 10} class="tk" text-anchor="middle">{n}</text>{/each}
          <path d={line(pan.f)} class="ln" />
          {#each pts as p, k}<circle cx={lx(p[0])} cy={pan.f(p)} r={k === i ? 5.5 : 2.5} class:on={k === i} class="d" />{/each}
        </svg>
      </figure>
    {/each}
  </div>
  <p class="note">Accuracy stays at 100% for every budget on these clean queries. Processing <i>all</i> of a query's hashes (about 12,964 on average) gives a confidence of only {all[2]} and takes {all[3].toLocaleString('en')} ms: common hashes add spurious votes and long lists to scan.</p>
</div>

<style>
  .slider { display: flex; flex-direction: column; gap: 6px; max-width: 360px; margin-bottom: 14px; }
  .slider .label { font-size: 11px; }
  .slider b { color: var(--ink); font-weight: 500; }
  input[type='range'] { width: 100%; accent-color: var(--blue); }
  .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; }
  .pan { margin: 0; }
  .pt { display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 4px; }
  .pt b { color: var(--ink); font-weight: 500; font-size: 12px; }
  svg { width: 100%; height: auto; }
  .g { stroke: var(--line-soft); }
  .tk { font-family: var(--mono); font-size: 9px; fill: var(--faint); }
  .ln { fill: none; stroke: var(--blue); stroke-width: 2; }
  .d { fill: var(--blue); stroke: var(--surface); stroke-width: 1.5; transition: r 0.2s; }
  .note { font-size: 15px; line-height: 1.5; color: var(--muted); margin: 14px 0 0; }
</style>
