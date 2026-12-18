<script>
  import { SPMV1, ROWSTATS } from '../../data/spmv1.js';

  // Every matrix at once, sorted by its longest row: the long-row path should matter only at the top.
  const ours = 'CSR-Adaptive + long-row';
  const base = 'CSR-Adaptive (published)';
  const ref = 'cuSPARSE';
  const others = SPMV1.kernels.filter((k) => k !== ours && k !== base && k !== ref);
  const rows = [...SPMV1.matrices].sort((a, b) => ROWSTATS[b.name].max - ROWSTATS[a.name].max);

  let w = $state(720);
  let sel = $state('FullChip');
  let hot = $state(null); // kernel highlighted from the legend
  const narrow = $derived(w < 520);
  const NAME = $derived(narrow ? 92 : 118);
  const LONG = $derived(narrow ? 0 : 76);
  const X0 = $derived(NAME + LONG + 14);
  const X1 = $derived(w - (narrow ? 34 : 46));
  const RH = $derived(narrow ? 34 : 29);
  const TOP = 26;
  const H = $derived(TOP + rows.length * RH + 30);
  const lo = Math.log10(0.2), hi = Math.log10(200);
  const x = (g) => X0 + ((Math.log10(g) - lo) / (hi - lo)) * (X1 - X0);
  const ticks = [0.3, 1, 3, 10, 30, 100];
  const short = (n) => (n >= 1e6 ? n / 1e6 + 'M' : n >= 1e3 ? +(n / 1e3).toFixed(1) + 'K' : String(n));
  const fade = (k) => hot !== null && hot !== k;

  const m = $derived(SPMV1.matrices.find((r) => r.name === sel));
  const gain = $derived(m.k[ours][0] / m.k[base][0]);
  const LEGEND = [
    { k: base, l: 'CSR-Adaptive, published' },
    { k: ours, l: 'with my long-row path' },
    { k: ref, l: 'cuSPARSE' },
    { k: 'other', l: 'three simpler kernels' },
  ];
</script>

<div class="ke" bind:clientWidth={w}>
  <div class="legend" role="group" aria-label="Kernels">
    {#each LEGEND as it}
      <button class="li" class:dim={hot !== null && hot !== it.k} onpointerenter={() => (hot = it.k)} onpointerleave={() => (hot = null)} onfocus={() => (hot = it.k)} onblur={() => (hot = null)}>
        <svg width="16" height="14" aria-hidden="true">
          {#if it.k === base}<circle cx="8" cy="7" r="4.5" class="m-base" />
          {:else if it.k === ours}<circle cx="8" cy="7" r="5" class="m-ours" />
          {:else if it.k === ref}<rect x="4" y="3" width="8" height="8" transform="rotate(45 8 7)" class="m-ref" />
          {:else}<circle cx="8" cy="7" r="3" class="m-other" />{/if}
        </svg>
        {it.l}
      </button>
    {/each}
  </div>

  <svg width={w} height={H} viewBox="0 0 {w} {H}" role="img" aria-label="Throughput of six kernels on ten matrices, log scale, matrices sorted by their longest row.">
    <text x="0" y="12" class="hd">Matrix</text>
    {#if !narrow}<text x={NAME + LONG - 8} y="12" class="hd" text-anchor="end">Longest row</text>{/if}
    {#each ticks as t}
      <line x1={x(t)} x2={x(t)} y1={TOP - 4} y2={TOP + rows.length * RH} class="grid" />
      <text x={x(t)} y={H - 12} class="tick" text-anchor="middle">{t}</text>
    {/each}
    <text x={X1 + 8} y={H - 12} class="tick">GFLOP/s</text>

    {#each rows as r, i}
      {@const y = TOP + i * RH + RH / 2}
      {@const a = r.k[base]}
      {@const b = r.k[ours]}
      {@const c = r.k[ref]}
      {@const g = b[0] / a[0]}
      <g
        class="row"
        class:on={sel === r.name}
        role="button"
        tabindex="0"
        aria-label="{r.name}: published {a[0]}, with long-row path {b[0]}, cuSPARSE {c[0]} GFLOP/s"
        onpointerenter={() => (sel = r.name)}
        onfocus={() => (sel = r.name)}
        onclick={() => (sel = r.name)}
        onkeydown={(e) => e.key === 'Enter' && (sel = r.name)}
      >
        <rect x="-6" y={y - RH / 2} width={w + 12} height={RH} class="band" />
        {#if narrow}
          <text x="0" y={y - 2} class="nm">{r.name}</text>
          <text x="0" y={y + 11} class="lr">longest row {short(ROWSTATS[r.name].max)}</text>
        {:else}
          <text x="0" y={y + 4} class="nm">{r.name}</text>
          <text x={NAME + LONG - 8} y={y + 4} class="lr" class:big={ROWSTATS[r.name].max > 5e4} text-anchor="end">{short(ROWSTATS[r.name].max)}</text>
        {/if}
        <line x1={X0} x2={X1} y1={y} y2={y} class="base" />
        {#each others as k}
          <circle cx={x(r.k[k][0])} cy={y} r="3" class="m-other" class:bad={!r.k[k][1]} class:dim={fade('other')} />
        {/each}
        <rect x={x(c[0]) - 4} y={y - 4} width="8" height="8" transform="rotate(45 {x(c[0])} {y})" class="m-ref" class:bad={!c[1]} class:dim={fade(ref)} />
        <line x1={x(a[0])} x2={x(b[0])} y1={y} y2={y} class="link" class:up={g > 1.05} class:dim={hot !== null && hot !== ours && hot !== base} />
        <circle cx={x(a[0])} cy={y} r="4.5" class="m-base" class:dim={fade(base)} />
        <circle cx={x(b[0])} cy={y} r="5" class="m-ours" class:dim={fade(ours)} />
        {#if g > 2}
          <text x={(x(a[0]) + x(b[0])) / 2} y={y - 6} class="gain" text-anchor="middle">{g.toFixed(1)}×</text>
        {/if}
      </g>
    {/each}
  </svg>

  <p class="readout">
    <b>{m.name}</b>{#if gain > 2}: a {short(ROWSTATS[m.name].max)}-non-zero row stalls the published kernel on one warp, at <span class="num">{m.k[base][0]}</span> GFLOP/s. The long-row path lifts it to <b class="blue num">{m.k[ours][0]}</b> ({gain.toFixed(1)}×), against <span class="num">{m.k[ref][0]}</span> for cuSPARSE.
    {:else if gain < 0.95}: no row is long enough to need the new path, and the block size it requires costs {((1 - gain) * 100).toFixed(0)}% (<span class="num">{m.k[base][0]}</span> → <span class="num">{m.k[ours][0]}</span> GFLOP/s).
    {:else}: the longest row has {short(ROWSTATS[m.name].max)} non-zeros, so the new path changes little (<span class="num">{m.k[base][0]}</span> → <span class="num">{m.k[ours][0]}</span> GFLOP/s).
    {/if}
    <span class="all num">
      {#each SPMV1.kernels as k, j}{j ? ' · ' : ''}{k.replace(' (published)', '').replace(' + long-row', ' + long')} {m.k[k][0]}{#if !m.k[k][1]}†{/if}{/each}
    </span>
  </p>
</div>

<style>
  .ke { position: relative; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-bottom: 14px; }
  .li { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 4px 0; font-size: 14px; color: var(--ink-2); transition: opacity 0.15s; }
  .li.dim { opacity: 0.4; }
  svg { display: block; overflow: visible; }
  .hd { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; fill: var(--faint); }
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--faint); }
  .grid { stroke: var(--line-soft); }
  .band { fill: transparent; transition: fill 0.15s; }
  .row { cursor: pointer; outline: none; }
  .row.on .band, .row:focus-visible .band { fill: var(--wash); }
  .nm { font-family: var(--mono); font-size: 12px; fill: var(--ink-2); }
  .row.on .nm { fill: var(--ink); font-weight: 500; }
  .lr { font-family: var(--mono); font-size: 11px; fill: var(--faint); }
  .lr.big { fill: var(--ink); font-weight: 500; }
  .base { stroke: var(--line); }
  .m-other { fill: #c9c2b4; transition: opacity 0.15s; }
  .m-ref { fill: var(--ink-2); transition: opacity 0.15s; }
  .m-base { fill: var(--surface); stroke: var(--faint); stroke-width: 1.5; transition: opacity 0.15s; }
  .m-ours { fill: var(--blue); stroke: var(--surface); stroke-width: 1.5; transition: opacity 0.15s; }
  .bad { fill: var(--surface); stroke: #b3ac9e; stroke-width: 1.2; stroke-dasharray: 2 1.5; }
  .m-ref.bad { stroke: var(--ink-2); }
  .link { stroke: var(--faint); stroke-width: 1.5; transition: opacity 0.15s; }
  .link.up { stroke: var(--blue); stroke-width: 2.5; }
  .gain { font-family: var(--mono); font-size: 12px; font-weight: 500; fill: var(--blue); }
  .dim { opacity: 0.18; }
  .readout { margin: 14px 0 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); min-height: 72px; }
  .readout b { font-weight: 600; color: var(--ink); }
  .blue { color: var(--blue) !important; }
  .all { display: block; margin-top: 6px; font-family: var(--mono); font-size: 11px; color: var(--faint); }
</style>
