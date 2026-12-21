<script>
  import { TABLE3 } from '../../data/spmv2.js';
  import { SHARE } from '../../data/spmv3.js';

  let sel = $state('nlpkkt240');
  let w = $state(900);
  const narrow = $derived(w < 640);
  const PW = $derived(narrow ? w : Math.floor((w - 40) / 2));
  const H = 220, PL = 34, PR = 84, PT = 12, PB = 28;
  const x = (p) => PL + ((p - 1) / 3) * (PW - PL - PR);
  const ys = (s) => PT + (1 - Math.min(s, 4) / 4) * (H - PT - PB);
  const yc = (f) => PT + (1 - f) * (H - PT - PB);
  const speed = TABLE3.map((r) => ({ m: r.m, s: r.t.map((t) => r.t[0] / t) }));
  const line = (vals, y) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i + 1)},${y(v)}`).join(' ');
  const cur = $derived(speed.find((r) => r.m === sel));
  const row = $derived(TABLE3.find((r) => r.m === sel));
  const sh = $derived(SHARE[sel]);
</script>

<div class="se" bind:clientWidth={w}>
  <div class="chips" role="group" aria-label="Matrix">
    {#each TABLE3 as r}<button class="chip" aria-pressed={sel === r.m} onclick={() => (sel = r.m)}>{r.m}</button>{/each}
  </div>

  <div class="panes" class:narrow>
    <div>
      <p class="pt label">Speed-up over one GPU</p>
      <svg width={PW} height={H} viewBox="0 0 {PW} {H}" role="img" aria-label="Speed-up over one GPU for each matrix">
        {#each [0, 1, 2, 3, 4] as t}
          <line x1={PL} x2={PW - PR} y1={ys(t)} y2={ys(t)} class="grid" />
          <text x={PL - 8} y={ys(t) + 4} class="tick" text-anchor="end">{t}×</text>
        {/each}
        {#each [1, 2, 3, 4] as p}<text x={x(p)} y={H - 8} class="tick" text-anchor="middle">{p}</text>{/each}
        <line x1={x(1)} y1={ys(1)} x2={x(4)} y2={ys(4)} class="ideal" />
        <text x={x(4) + 8} y={ys(4) + 4} class="lbl">ideal</text>
        <line x1={PL} x2={PW - PR} y1={ys(1)} y2={ys(1)} class="one" />
        {#each speed as r}
          {#if r.m !== sel}<path d={line(r.s, ys)} class="other" role="presentation" onpointerenter={() => (sel = r.m)} />{/if}
        {/each}
        <path d={line(cur.s, ys)} class="cur" />
        {#each cur.s as v, i}<circle cx={x(i + 1)} cy={ys(v)} r="4" class="dot" />{/each}
        <text x={x(4) + 8} y={ys(cur.s[3]) + 4} class="lbl on">{cur.s[3].toFixed(2)}×</text>
      </svg>
    </div>

    <div>
      <p class="pt label">Share of each product spent communicating</p>
      <svg width={PW} height={H} viewBox="0 0 {PW} {H}" role="img" aria-label="Share of each SpMV spent communicating, for each matrix">
        {#each [0, 0.5, 1] as t}
          <line x1={PL} x2={PW - PR} y1={yc(t)} y2={yc(t)} class="grid" class:half={t === 0.5} />
          <text x={PL - 8} y={yc(t) + 4} class="tick" text-anchor="end">{t * 100}%</text>
        {/each}
        <text x={PW - PR + 8} y={yc(0.5) + 4} class="lbl">half</text>
        {#each [1, 2, 3, 4] as p}<text x={x(p)} y={H - 8} class="tick" text-anchor="middle">{p}</text>{/each}
        {#each Object.entries(SHARE) as [m, s]}
          {#if s && m !== sel}<path d={line(s, yc)} class="other" role="presentation" onpointerenter={() => (sel = m)} />{/if}
        {/each}
        {#if sh}
          <path d={line(sh, yc)} class="cur coral" />
          {#each sh as v, i}<circle cx={x(i + 1)} cy={yc(v)} r="4" class="dot coral" />{/each}
          <text x={x(4) + 8} y={yc(sh[3]) + 4} class="lbl on">{(sh[3] * 100).toFixed(0)}%</text>
        {:else}
          <text x={(PL + PW - PR) / 2} y={yc(0.5) - 10} class="lbl" text-anchor="middle">No complete breakdown for {sel}</text>
        {/if}
      </svg>
    </div>
  </div>
  <p class="gpus label">GPUs</p>

  <p class="readout">
    <b>{sel}</b>: <span class="num">{row.t.map((t) => t.toFixed(t < 1 ? 3 : 2)).join(' → ')}</span> ms per product on 1 → 4 GPUs.
    {#if cur.s[3] < 1}<span class="c">Four GPUs are slower than one.</span>{:else if cur.s[3] < cur.s[1]}Two GPUs beat four.{/if}
  </p>
</div>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 18px; }
  .chip { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 11px; font-family: var(--mono); font-size: 11px; color: var(--muted); min-height: 32px; }
  .chip[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); background: var(--wash); }
  .panes { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 40px; }
  .panes.narrow { grid-template-columns: 1fr; }
  .pt { margin: 0 0 8px; font-size: 10px; }
  svg { display: block; overflow: visible; }
  .grid { stroke: var(--line-soft); }
  .grid.half { stroke: var(--faint); stroke-dasharray: 2 3; }
  .one { stroke: var(--faint); stroke-dasharray: 2 3; }
  .ideal { stroke: var(--faint); stroke-dasharray: 5 4; }
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--faint); }
  .lbl { font-family: var(--mono); font-size: 10px; fill: var(--muted); }
  .lbl.on { fill: var(--ink); font-weight: 500; font-size: 11px; }
  .other { fill: none; stroke: #d6d0c4; stroke-width: 1.5; cursor: pointer; }
  .other:hover { stroke: var(--muted); }
  .cur { fill: none; stroke: var(--blue); stroke-width: 2.5; }
  .cur.coral { stroke: var(--coral); }
  .dot { fill: var(--blue); stroke: var(--surface); stroke-width: 2; }
  .dot.coral { fill: var(--coral); }
  .gpus { margin: 4px 0 0; text-align: center; font-size: 9.5px; }
  .readout { margin: 12px 0 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); }
  .readout b { font-weight: 600; color: var(--ink); }
  .readout .num { font-family: var(--mono); font-size: 13px; }
  .c { color: var(--coral-ink); }
</style>
