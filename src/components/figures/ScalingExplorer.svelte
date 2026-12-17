<script>
  import { TABLE3 } from '../../data/spmv2.js';

  let sel = $state('webbase-2001');
  const W = 560, H = 300, PL = 44, PR = 110, PT = 16, PB = 36;
  const ymax = 4;
  const x = (p) => PL + ((p - 1) / 3) * (W - PL - PR);
  const y = (s) => PT + (1 - s / ymax) * (H - PT - PB);
  const series = TABLE3.map((r) => ({ m: r.m, s: r.t.map((t) => r.t[0] / t) }));
  const path = (s) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i + 1)},${y(Math.min(v, ymax))}`).join(' ');
  const cur = $derived(series.find((r) => r.m === sel));
  const row = $derived(TABLE3.find((r) => r.m === sel));
</script>

<div class="se">
  <div class="chips" role="group" aria-label="Matrix">
    {#each TABLE3 as r}<button class="chip" aria-pressed={sel === r.m} onclick={() => (sel = r.m)}>{r.m}</button>{/each}
  </div>

  <svg viewBox="0 0 {W} {H}" role="img" aria-label="Speed-up over one GPU for each matrix; the selected matrix is highlighted.">
    {#each [0, 1, 2, 3, 4] as t}
      <line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} class="grid" />
      <text x={PL - 10} y={y(t) + 4} class="tick" text-anchor="end">{t}×</text>
    {/each}
    {#each [1, 2, 3, 4] as p}<text x={x(p)} y={H - 12} class="tick" text-anchor="middle">{p} GPU{p > 1 ? 's' : ''}</text>{/each}
    <line x1={x(1)} y1={y(1)} x2={x(4)} y2={y(4)} class="ideal" />
    <text x={x(4) + 8} y={y(4) + 4} class="lbl">ideal</text>
    <line x1={PL} x2={W - PR} y1={y(1)} y2={y(1)} class="one" />
    {#each series as r}
      {#if r.m !== sel}
        <path d={path(r.s)} class="other" onpointerenter={() => (sel = r.m)} />
      {/if}
    {/each}
    <path d={path(cur.s)} class="cur" />
    {#each cur.s as v, i}<circle cx={x(i + 1)} cy={y(Math.min(v, ymax))} r="4.5" class="pt" />{/each}
    <text x={x(4) + 8} y={y(Math.min(cur.s[3], ymax)) + 4} class="lbl cur-l">{sel}</text>
  </svg>

  <div class="tbl num">
    {#each row.t as t, i}
      <div><span class="label">{i + 1} GPU{i ? 's' : ''}</span><b>{t.toFixed(3)} ms</b><span class="s">{(row.t[0] / t).toFixed(2)}×</span></div>
    {/each}
  </div>
</div>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .chip { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 11px; font-family: var(--mono); font-size: 11px; color: var(--muted); min-height: 32px; }
  .chip[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); background: var(--wash); }
  svg { width: 100%; height: auto; overflow: visible; }
  .grid { stroke: var(--line-soft); }
  .one { stroke: var(--faint); stroke-dasharray: 2 3; }
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--faint); }
  .ideal { stroke: var(--faint); stroke-dasharray: 5 4; }
  .lbl { font-family: var(--mono); font-size: 10px; fill: var(--muted); }
  .cur-l { fill: var(--ink); font-weight: 500; }
  .other { fill: none; stroke: #cfc9bd; stroke-width: 1.5; cursor: pointer; }
  .other:hover { stroke: var(--muted); }
  .cur { fill: none; stroke: var(--blue); stroke-width: 2.5; }
  .pt { fill: var(--blue); stroke: var(--surface); stroke-width: 2; }
  .tbl { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
  .tbl > div { display: flex; flex-direction: column; gap: 2px; padding-top: 8px; border-top: 1px solid var(--line-soft); }
  .tbl .label { font-size: 10px; }
  .tbl b { font-family: var(--mono); font-size: 13px; font-weight: 500; }
  .tbl .s { font-family: var(--mono); font-size: 12px; color: var(--blue); }
</style>
