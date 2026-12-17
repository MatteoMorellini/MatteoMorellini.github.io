<script>
  import { PARTITIONS, TABLE2 } from '../../data/spmv2.js';

  let sel = $state('Geometric mean');
  let hover = $state(null);
  const row = $derived(TABLE2.find((r) => r.m === sel));
  const bestV = $derived(Math.min(...row.v.map((x) => x[0])));
  const bestG = $derived(Math.max(...row.v.map((x) => x[1])));
  // V on a log axis shared across matrices, G on a linear axis rescaled to this matrix
  const vmin = 0.01, vmax = 400;
  const lx = (v) => ((Math.log10(v) - Math.log10(vmin)) / (Math.log10(vmax) - Math.log10(vmin))) * 100;
  const gmax = $derived(Math.ceil(bestG / 50) * 50);
  const gx = (g) => (g / gmax) * 100;
  const cyc = $derived(row.v[0][1]);
  const winner = $derived(PARTITIONS[row.v.findIndex((x) => x[1] === bestG)]);
</script>

<div class="pe">
  <div class="chips" role="group" aria-label="Matrix">
    {#each TABLE2 as r}
      <button class="chip" class:gm={r.m === 'Geometric mean'} aria-pressed={sel === r.m} onclick={() => (sel = r.m)}>{r.m}</button>
    {/each}
  </div>

  <p class="headline">
    {#if sel === 'Geometric mean'}
      Across nine matrices, <b>2D graph</b> partitioning is fastest on average, <b class="blue">{(bestG / cyc).toFixed(1)}×</b> cyclic, yet it wins only three of them.
    {:else}
      On <b>{sel}</b>, <b>{winner}</b> is fastest: <b class="blue">{(bestG / cyc).toFixed(1)}×</b> the throughput of cyclic ownership.
    {/if}
  </p>

  <div class="grid">
    <div class="hd label">Partition</div>
    <div class="hd label">Data each GPU sends or receives per SpMV <span class="nocase">(MiB, log scale, lower is better)</span></div>
    <div class="hd label">Throughput <span class="nocase">(GFLOP/s, higher is better)</span></div>
    {#each PARTITIONS as p, i}
      {@const [v, g] = row.v[i]}
      <div class="name" class:dim={hover !== null && hover !== i} onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>{p}</div>
      <div class="cell" class:dim={hover !== null && hover !== i} onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>
        <span class="stem" style:width="{lx(v)}%"></span>
        <span class="dot coral" class:best={v === bestV} style:left="{lx(v)}%"></span>
        <span class="val num" class:flip={lx(v) > 60} style:left="{lx(v)}%">{v}</span>
      </div>
      <div class="cell" class:dim={hover !== null && hover !== i} onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)}>
        <span class="bar" class:best={g === bestG} style:width="{gx(g)}%"></span>
        <span class="val num inside" style:left="{gx(g)}%">{g}</span>
      </div>
    {/each}
    <div></div>
    <div class="ax label rel">{#each [0.01, 0.1, 1, 10, 100] as t}<span class="lt" class:minor={t === 0.1 || t === 10} style:left="{lx(t)}%">{t}</span>{/each}</div>
    <div class="ax label"><span>0</span><span>{gmax}</span></div>
  </div>
</div>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 11px; font-family: var(--mono); font-size: 11px; color: var(--muted); min-height: 32px; }
  .chip.gm { border-style: dashed; }
  .chip[aria-pressed='true'] { border-color: var(--ink); border-style: solid; color: var(--ink); background: var(--wash); }
  .headline { font-size: 18px; line-height: 1.45; color: var(--ink-2); margin: 20px 0 18px; min-height: 52px; }
  .headline b { font-weight: 500; }
  .blue { color: var(--blue); }
  .grid { display: grid; grid-template-columns: 96px minmax(0, 1fr) minmax(0, 1fr); column-gap: 28px; row-gap: 6px; align-items: center; }
  .hd { font-size: 10px; line-height: 1.4; padding-bottom: 6px; align-self: end; }
  .name { font-size: 15px; color: var(--ink-2); height: 28px; display: flex; align-items: center; }
  .cell { position: relative; height: 28px; }
  .dim { opacity: 0.4; }
  .stem { position: absolute; top: 50%; left: 0; height: 2px; margin-top: -1px; background: var(--line); transition: width 0.45s ease; }
  .dot { position: absolute; top: 50%; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; border-radius: 50%; background: var(--coral-wash); box-shadow: inset 0 0 0 2px var(--coral); transition: left 0.45s ease; }
  .dot.best { background: var(--coral); }
  .bar { position: absolute; top: 7px; bottom: 7px; left: 0; background: #b8b2a7; border-radius: 0 7px 7px 0; transition: width 0.45s ease; }
  .bar.best { background: var(--blue); }
  .val { position: absolute; top: 50%; transform: translate(10px, -50%); font-family: var(--mono); font-size: 11px; color: var(--muted); transition: left 0.45s ease; white-space: nowrap; }
  .val.flip { transform: translate(calc(-100% - 8px), -50%); background: var(--surface); padding: 0 3px; }
  .val.inside { transform: translate(6px, -50%); }
  .ax.rel { position: relative; display: block; height: 22px; }
  .lt { position: absolute; transform: translateX(-50%); }
  .ax { display: flex; justify-content: space-between; font-size: 10px; padding-top: 6px; border-top: 1px solid var(--line-soft); }
  @media (max-width: 640px) {
    .lt.minor { display: none; }
    .grid { grid-template-columns: 74px minmax(0, 1fr) minmax(0, 1fr); column-gap: 14px; }
    .name { font-size: 12px; }
  }
</style>
