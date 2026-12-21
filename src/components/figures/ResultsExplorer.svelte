<script>
  import { METHODS, BACKBONES, BENCHMARKS } from '../../data/wefix.js';

  const BKEYS = ['wb', 'ca', 'uc'];
  let bench = $state('all'); // 'all' | 0 | 1 | 2
  let bb = $state('all'); // 'all' | 0 | 1 | 2
  let metric = $state(0); // 0 = worst-group, 1 = average accuracy
  let hover = $state(null);

  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  function value(m) {
    const benches = bench === 'all' ? [0, 1, 2] : [bench];
    const bbs = bb === 'all' ? [0, 1, 2] : [bb];
    const vals = [];
    for (const b of benches) for (const k of bbs) vals.push(m[BKEYS[b]][k][metric]);
    return mean(vals);
  }

  const rows = $derived.by(() => {
    const all = METHODS.map((m) => ({ ...m, v: value(m) }));
    const base = all.find((m) => m.kind === 'base');
    const free = all.filter((m) => m.kind === 'free' || m.kind === 'ours').sort((a, b) => b.v - a.v);
    const given = all.filter((m) => m.kind === 'given').sort((a, b) => b.v - a.v);
    return { base, groups: [{ title: 'Not given the bias', items: free }, { title: 'Given the bias', items: given }] };
  });

  const lo = $derived(metric === 0 ? 20 : 60);
  const hi = 100;
  const x = (v) => ((v - lo) / (hi - lo)) * 100;
  const ticks = $derived(metric === 0 ? [20, 40, 60, 80, 100] : [60, 70, 80, 90, 100]);
  const bestFree = $derived(rows.groups[0].items.filter((m) => m.kind === 'free')[0]);
  const wefix = $derived(rows.groups[0].items.find((m) => m.name === 'WεFix'));
  const delta = $derived(wefix.v - bestFree.v);
</script>

<div class="rx">
  <div class="controls">
    <div class="ctl">
      <span class="label">Benchmark</span>
      <div class="seg">
        <button aria-pressed={bench === 'all'} onclick={() => (bench = 'all')}>All</button>
        {#each BENCHMARKS as b, i}<button aria-pressed={bench === i} onclick={() => (bench = i)}>{b}</button>{/each}
      </div>
    </div>
    <div class="ctl">
      <span class="label">Backbone</span>
      <div class="seg">
        <button aria-pressed={bb === 'all'} onclick={() => (bb = 'all')}>All</button>
        {#each BACKBONES as b, i}<button aria-pressed={bb === i} onclick={() => (bb = i)}>{b.replace('ViT-', '')}</button>{/each}
      </div>
    </div>
    <div class="ctl">
      <span class="label">Metric</span>
      <div class="seg">
        <button aria-pressed={metric === 0} onclick={() => (metric = 0)}>Worst group</button>
        <button aria-pressed={metric === 1} onclick={() => (metric = 1)}>Average</button>
      </div>
    </div>
  </div>

  <p class="headline">
    {#if delta >= 0}
      WεFix is <b class="num">{delta.toFixed(1)}</b> points above the best method not given the bias ({bestFree.name}).
    {:else}
      Here {bestFree.name} leads WεFix by <b class="num">{(-delta).toFixed(1)}</b> points; not every setting is a win.
    {/if}
  </p>

  <div class="plot" role="img" aria-label="Dot plot of {metric === 0 ? 'worst-group' : 'average'} accuracy per method; the table below lists every value.">
    <div class="axis">
      {#each ticks as t}<span class="tick num" style:left="{x(t)}%">{t}%</span>{/each}
    </div>
    {#each rows.groups as g}
      <div class="gtitle label">{g.title}</div>
      {#each g.items as m (m.name)}
        <div
          class="row"
          class:ours={m.kind === 'ours'}
          class:given={m.kind === 'given'}
          class:dim={hover && hover !== m.name}
          onpointerenter={() => (hover = m.name)}
          onpointerleave={() => (hover = null)}
        >
          <span class="name">{m.name}</span>
          <span class="track">
            {#each ticks as t}<span class="grid" style:left="{x(t)}%"></span>{/each}
            <span class="base" style:left="{x(rows.base.v)}%"></span>
            <span class="stem" style:left="{Math.min(x(m.v), x(rows.base.v))}%" style:width="{Math.abs(x(m.v) - x(rows.base.v))}%"></span>
            <span class="dot" style:left="{x(m.v)}%"></span>
            <span class="val num" style:left="{x(m.v)}%">{m.v.toFixed(1)}</span>
          </span>
        </div>
      {/each}
    {/each}
    <div class="legend label">
      <span><i class="k k-ours"></i>WεFix</span>
      <span><i class="k"></i>No bias prior</span>
      <span><i class="k k-given"></i>Given the bias</span>
      <span><i class="k k-base"></i>Unedited CLIP · {rows.base.v.toFixed(1)}%</span>
    </div>
  </div>

  <details class="table">
    <summary class="label">Show as a table</summary>
    <table>
      <thead><tr><th>Method</th><th>Bias given?</th><th class="r">Accuracy (%)</th></tr></thead>
      <tbody>
        <tr><td>{rows.base.name}</td><td>—</td><td class="r num">{rows.base.v.toFixed(1)}</td></tr>
        {#each rows.groups as g}{#each g.items as m}
          <tr><td>{m.name}</td><td>{m.kind === 'given' ? 'Yes' : 'No'}</td><td class="r num">{m.v.toFixed(1)}</td></tr>
        {/each}{/each}
      </tbody>
    </table>
  </details>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; gap: 16px 28px; }
  .ctl { display: flex; flex-direction: column; gap: 8px; }
  .ctl .label { font-size: 11px; }
  .seg button { padding: 8px 12px; min-height: 38px; font-size: 11px; text-transform: none; letter-spacing: 0.02em; }
  .headline { font-size: 19px; line-height: 1.45; margin: 26px 0 18px; color: var(--ink-2); }
  .headline b { font-weight: 500; color: var(--blue); }
  .plot { position: relative; }
  .axis { position: relative; height: 20px; margin-left: 120px; margin-right: 36px; }
  .tick { position: absolute; transform: translateX(-50%); font-family: var(--mono); font-size: 11px; color: var(--faint); }
  .gtitle { font-size: 11px; margin: 14px 0 4px; }
  .row { display: flex; align-items: center; height: 30px; transition: opacity 0.15s; }
  .row.dim { opacity: 0.45; }
  .name { flex: 0 0 120px; font-size: 15px; color: var(--ink-2); }
  .ours .name { color: var(--ink); font-weight: 500; }
  .track { position: relative; flex: 1; height: 100%; margin-right: 36px; }
  .grid { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--line-soft); }
  .base { position: absolute; top: 2px; bottom: 2px; border-left: 1.5px dashed var(--faint); }
  .stem { position: absolute; top: 50%; height: 2px; margin-top: -1px; background: var(--line); }
  .ours .stem { background: var(--blue-soft); }
  .dot {
    position: absolute; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%;
    background: #7f858c; box-shadow: 0 0 0 2px var(--surface); transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .given .dot { background: var(--surface); box-shadow: inset 0 0 0 2px #7f858c, 0 0 0 2px var(--surface); }
  .ours .dot { width: 14px; height: 14px; margin: -7px 0 0 -7px; background: var(--blue); }
  .stem { transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1), width 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .base { transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .val {
    position: absolute; top: 50%; transform: translate(12px, -50%); font-family: var(--mono); font-size: 11px; color: var(--muted);
    opacity: 0; transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1), opacity 0.15s;
  }
  .ours .val, .row:hover .val { opacity: 1; }
  .ours .val { color: var(--ink); }
  .legend { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 18px 0 0 120px; font-size: 11px; }
  .legend span { display: inline-flex; align-items: center; gap: 7px; }
  .k { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #7f858c; }
  .k-ours { background: var(--blue); }
  .k-given { background: transparent; box-shadow: inset 0 0 0 2px #7f858c; }
  .k-base { width: 0; height: 12px; border-radius: 0; background: none; border-left: 1.5px dashed var(--faint); }
  .table { margin-top: 20px; }
  .table summary { cursor: pointer; font-size: 11px; }
  table { width: 100%; max-width: 480px; border-collapse: collapse; margin-top: 12px; font-size: 15px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line-soft); }
  th { font-family: var(--mono); font-size: 11px; font-weight: 400; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
  .r { text-align: right; }
  @media (max-width: 640px) {
    .axis, .legend { margin-left: 92px; }
    .name { flex-basis: 92px; font-size: 13px; }
    .track, .axis { margin-right: 28px; }
  }
</style>
