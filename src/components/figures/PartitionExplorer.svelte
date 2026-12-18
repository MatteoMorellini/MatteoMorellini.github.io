<script>
  import { PARTITIONS, TABLE2 } from '../../data/spmv2.js';
  import { RANKS } from '../../data/spmv3.js';

  const MATS = TABLE2.filter((r) => r.m !== 'Geometric mean').map((r) => r.m);
  let sel = $state('webbase-2001');
  let pinned = $state(null);
  let hover = $state(null);
  let w = $state(900);
  // animate only once the real width is known, so dots don't slide in from the server-rendered layout
  let ready = $state(false);
  $effect(() => { const t = setTimeout(() => (ready = true), 300); return () => clearTimeout(t); });

  const row = $derived(TABLE2.find((r) => r.m === sel));
  const G = $derived(row.v.map((x) => x[1]));
  const V = $derived(row.v.map((x) => x[0]));
  const best = $derived(G.indexOf(Math.max(...G)));
  const cur = $derived(hover ?? pinned ?? best);
  const rk = $derived(RANKS[sel][cur]);

  function choose(m) { sel = m; pinned = null; hover = null; }

  // Scatter: traffic of the busiest GPU (log) against throughput
  const narrow = $derived(w < 720);
  const SW = $derived(narrow ? w : Math.round(w * 0.56));
  const SH = 280, PL = 40, PT = 30, PB = 36;
  const PR = $derived(narrow ? 64 : 92);
  const lx0 = $derived(Math.floor(Math.log10(Math.min(...V)) - 0.15));
  const lx1 = $derived(Math.ceil(Math.log10(Math.max(...V)) + 0.15));
  const sx = (v) => PL + ((Math.log10(v) - lx0) / (lx1 - lx0)) * (SW - PL - PR);
  const gmax = $derived(Math.ceil(Math.max(...G) / 50) * 50);
  const sy = (g) => PT + (1 - g / gmax) * (SH - PT - PB);
  const xt = $derived(Array.from({ length: lx1 - lx0 + 1 }, (_, i) => 10 ** (lx0 + i)));
  const yt = $derived([0, 0.5, 1].map((f) => f * gmax));
  const fmtV = (v) => (v >= 1 ? String(+v.toFixed(0)) : String(+v.toPrecision(1)));

  // Labels to the right of each point, nudged apart vertically
  const labels = $derived.by(() => {
    const L = PARTITIONS.map((p, i) => ({ i, p, x: sx(V[i]), y: sy(G[i]) + 4, left: sx(V[i]) > SW - PR - 10 }));
    const s = [...L].sort((a, b) => a.y - b.y);
    for (let k = 1; k < s.length; k++) if (s[k].y - s[k - 1].y < 13 && Math.abs(s[k].x - s[k - 1].x) < 70) s[k].y = s[k - 1].y + 13;
    return L;
  });

  // Four-GPU panel scales
  const avg = $derived(rk.nnz.reduce((a, b) => a + b, 0) / 4);
  const wmax = $derived(Math.max(1.7, ...RANKS[sel].flatMap((q) => q.nnz.map((n) => (n / (q.nnz.reduce((a, b) => a + b, 0) / 4)) * 1.05))));
  const vmax = $derived(Math.max(...RANKS[sel].flatMap((q) => q.mib)));
  const fmtM = (v) => (v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3));
</script>

<div class="pe" class:ready bind:clientWidth={w}>
  <div class="chips" role="group" aria-label="Matrix">
    {#each MATS as m}<button class="chip" aria-pressed={sel === m} onclick={() => choose(m)}>{m}</button>{/each}
  </div>

  <p class="headline">
    On <b>{sel}</b>, <b class="blue">{PARTITIONS[best]}</b> is fastest, {(G[best] / G[0]).toFixed(1)}× the throughput of cyclic ownership{#if best !== V.indexOf(Math.min(...V))}, though it is not the split that moves the least data{:else}, and its busiest GPU moves the least data: {fmtM(V[best])} MiB against {fmtM(V[0])}{/if}.
  </p>

  <div class="panes" class:narrow>
    <div class="pane">
      <svg width={SW} height={SH} viewBox="0 0 {SW} {SH}" role="group" aria-label="Throughput against the traffic of the busiest GPU, one point per partition">
        {#each yt as t}
          <line x1={PL} x2={SW - PR} y1={sy(t)} y2={sy(t)} class="grid" />
          <text x={PL - 8} y={sy(t) + 4} class="tick" text-anchor="end">{t}</text>
        {/each}
        {#each xt as t}
          <line x1={sx(t)} x2={sx(t)} y1={PT} y2={SH - PB} class="grid" />
          <text x={sx(t)} y={SH - PB + 16} class="tick" text-anchor="middle">{fmtV(t)}</text>
        {/each}
        <text x={PL} y={SH - 4} class="ax">MiB per product, busiest GPU (log) →</text>
        <text x="0" y="10" class="ax">GFLOP/s ↑</text>
        {#each labels as l (l.i)}
          {@const i = l.i}
          <g
            class="pt" role="button" tabindex="0"
            style:transform="translate({sx(V[i])}px, {sy(G[i])}px)"
            aria-label="{l.p}: {V[i]} MiB, {G[i]} GFLOP/s"
            onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}
            onfocus={() => (hover = i)} onblur={() => (hover = null)}
            onclick={() => (pinned = i)}
            onkeydown={(e) => e.key === 'Enter' && (pinned = i)}
          >
            <circle r="14" class="hit" />
            <circle r="6" class="dot" class:best={i === best} class:cur={i === cur} />
            <text x={l.left ? -11 : 11} y={l.y - sy(G[i])} text-anchor={l.left ? 'end' : 'start'} class="pl" class:on={i === cur} class:bl={i === best}>{l.p}</text>
          </g>
        {/each}
      </svg>
    </div>

    <div class="pane gpus">
      <p class="gh"><span class="label">Four GPUs under</span> <b>{PARTITIONS[cur]}</b></p>
      <div class="ghd label"><span></span><span>Share of the work</span><span>Traffic per product</span></div>
      {#each rk.nnz as n, g}
        {@const f = n / avg}
        <div class="gr">
          <span class="label">GPU {g + 1}</span>
          <span class="tr">
            <span class="even" style:left="{(1 / wmax) * 100}%"></span>
            <span class="wb" style:width="{(f / wmax) * 100}%"></span>
            <span class="wv num">{(f * 100).toFixed(0)}%</span>
          </span>
          <span class="tr">
            <span class="vb" style:width="{Math.max(0.8, (rk.mib[g] / vmax) * 100)}%"></span>
            <span class="vv num">{fmtM(rk.mib[g])}</span>
          </span>
        </div>
      {/each}
      <p class="gnote">
        Work is each GPU's non-zeros over an even quarter (dashed line); traffic is MiB sent plus received, on one scale for every partition of {sel}. Hover or click a point to compare.
      </p>
    </div>
  </div>
</div>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 11px; font-family: var(--mono); font-size: 11px; color: var(--muted); min-height: 32px; }
  .chip[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); background: var(--wash); }
  .headline { font-size: 17px; line-height: 1.45; color: var(--ink-2); margin: 16px 0 14px; min-height: 50px; }
  .headline b { font-weight: 600; color: var(--ink); }
  .blue { color: var(--blue) !important; }
  .panes { display: grid; grid-template-columns: auto 1fr; gap: 24px 36px; align-items: start; }
  .panes.narrow { grid-template-columns: 1fr; }
  svg { display: block; overflow: visible; }
  .grid { stroke: var(--line-soft); }
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--faint); }
  .ax { font-family: var(--mono); font-size: 10px; fill: var(--muted); }
  .pt { cursor: pointer; outline: none; }
  .hit { fill: transparent; }
  .dot { fill: #c2bbad; stroke: var(--surface); stroke-width: 2; }
  .ready .pt { transition: transform 0.45s ease; }
  .dot.best { fill: var(--blue); }
  .dot.cur { stroke: var(--ink); stroke-width: 2; }
  .pt:focus-visible .dot { stroke: var(--ink); }
  .pl { font-family: var(--mono); font-size: 11px; fill: var(--muted); pointer-events: none; }
  .pl.on { fill: var(--ink); font-weight: 500; }
  .pl.bl { fill: var(--blue); }
  .gpus { min-width: 0; }
  .gh { margin: 0 0 12px; font-size: 17px; }
  .gh .label { font-size: 10px; }
  .gh b { font-weight: 600; }
  .ghd, .gr { display: grid; grid-template-columns: 46px 1fr 1fr; gap: 14px; align-items: center; }
  .ghd { font-size: 9.5px; padding-bottom: 6px; }
  .gr { height: 34px; }
  .gr > .label { font-size: 10px; }
  .tr { position: relative; height: 12px; background: var(--line-soft); border-radius: 0 6px 6px 0; }
  .wb, .vb { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 0 6px 6px 0; transition: width 0.45s ease; }
  .wb { background: var(--ink-2); }
  .vb { background: var(--coral); }
  .even { position: absolute; top: -5px; bottom: -5px; border-left: 1.5px dashed var(--ink); z-index: 1; }
  .wv, .vv { position: absolute; right: 0; top: -15px; font-family: var(--mono); font-size: 10px; color: var(--muted); }
  .gnote { margin: 14px 0 0; font-size: 13px; line-height: 1.45; color: var(--faint); }
</style>
