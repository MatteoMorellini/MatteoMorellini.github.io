<script>
  import { CONDITIONS } from '../../data/songfinder.js';
  let metric = $state(0); // 0 accuracy, 1 query time
  let hover = $state(null);
  const range = $derived(metric === 0 ? [75, 100] : [0, 500]);
  const x = (v) => ((v - range[0]) / (range[1] - range[0])) * 100;
  const fmt = (v) => (metric === 0 ? v.toFixed(1) + '%' : Math.round(v) + ' ms');
  const ticks = $derived(metric === 0 ? [75, 80, 85, 90, 95, 100] : [0, 100, 200, 300, 400, 500]);
  const h = $derived(hover === null ? null : CONDITIONS[hover]);
</script>

<div class="cx">
  <div class="top">
    <div class="seg" role="group" aria-label="Metric">
      <button aria-pressed={metric === 0} onclick={() => (metric = 0)}>Accuracy</button>
      <button aria-pressed={metric === 1} onclick={() => (metric = 1)}>Query time</button>
    </div>
    <div class="legend label">
      <span><i class="k sh"></i>Shazam-style</span>
      <span><i class="k gf"></i>GraFP</span>
    </div>
  </div>

  <div class="axis"><span class="pad"></span><span class="tr">{#each ticks as t}<span class="tick num" style:left="{x(t)}%">{metric === 0 ? t + '%' : t}</span>{/each}</span></div>
  {#each CONDITIONS as c, i}
    {@const a = c.shazam[metric]}
    {@const b = c.grafp[metric]}
    <div class="row" class:gap={i === 3 || i === 6} class:dim={hover !== null && hover !== i} onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>
      <span class="name">{c.c}</span>
      <span class="tr">
        {#each ticks as t}<span class="grid" style:left="{x(t)}%"></span>{/each}
        <span class="link" style:left="{Math.min(x(a), x(b))}%" style:width="{Math.abs(x(a) - x(b))}%"></span>
        <span class="dot sh" style:left="{x(a)}%"></span>
        <span class="dot gf" style:left="{x(b)}%"></span>
      </span>
    </div>
  {/each}
  <p class="readout">
    {#if h}
      <b>{h.c}:</b> Shazam-style <span class="num">{fmt(h.shazam[metric])}</span>, GraFP <span class="num">{fmt(h.grafp[metric])}</span>.
    {:else if metric === 0}
      Hover a condition. On clean audio the classic method is perfect; add reverberation and noise and it falls to 80.4% while GraFP stays at 98.0%.
    {:else}
      Hover a condition. GraFP answers in about half the time; most of its cost is the nearest-neighbour search, most of Shazam's is matching and voting on hashes.
    {/if}
  </p>
</div>

<style>
  .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
  .seg button { font-size: 11px; padding: 8px 14px; min-height: 38px; }
  .legend { display: flex; gap: 18px; font-size: 11px; }
  .legend span { display: inline-flex; align-items: center; gap: 7px; }
  .k { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
  .k.sh { background: #8a857c; }
  .k.gf { background: var(--blue); }
  .axis, .row { display: grid; grid-template-columns: 170px 1fr; gap: 12px; align-items: center; }
  .axis { height: 18px; margin-right: 18px; }
  .tr { position: relative; height: 100%; margin-right: 18px; }
  .row { height: 30px; transition: opacity 0.15s; }
  .row.gap { margin-top: 10px; }
  .row.dim { opacity: 0.4; }
  .name { font-size: 15px; color: var(--ink-2); }
  .tick { position: absolute; transform: translateX(-50%); font-family: var(--mono); font-size: 10px; color: var(--faint); }
  .grid { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--line-soft); }
  .link { position: absolute; top: 50%; height: 2px; margin-top: -1px; background: var(--line); transition: all 0.45s ease; }
  .dot { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; box-shadow: 0 0 0 2px var(--surface); transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .dot.sh { background: #8a857c; }
  .dot.gf { background: var(--blue); }
  .readout { margin: 16px 0 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); min-height: 48px; }
  .readout b { font-weight: 500; }
  @media (max-width: 600px) { .axis, .row { grid-template-columns: 110px 1fr; } .name { font-size: 13px; } }
</style>
