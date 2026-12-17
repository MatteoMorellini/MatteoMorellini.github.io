<script>
  import { SPMV1 } from '../../data/spmv1.js';

  let sel = $state('FullChip');
  let hover = $state(null);
  const m = $derived(SPMV1.matrices.find((x) => x.name === sel));
  const max = $derived(Math.max(150, ...Object.values(m.k).map((v) => v[0])));
  const avg = $derived(m.nnz / m.rows);
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n));
  const ours = 'CSR-Adaptive + long-row';
  const base = 'CSR-Adaptive (published)';
  const gain = $derived(m.k[ours][0] / m.k[base][0]);
</script>

<div class="ke">
  <div class="top">
    <label class="pick">
      <span class="label">Matrix</span>
      <select bind:value={sel}>
        {#each SPMV1.matrices as x}<option value={x.name}>{x.name}</option>{/each}
      </select>
    </label>
    <div class="stats num">
      <span><b>{fmt(m.rows)}</b> rows</span>
      <span><b>{fmt(m.nnz)}</b> non-zeros</span>
      <span><b>{avg.toFixed(1)}</b> per row on average</span>
    </div>
  </div>

  <div class="chips" role="group" aria-label="Quick picks">
    {#each SPMV1.matrices as x}
      <button class="chip" aria-pressed={sel === x.name} onclick={() => (sel = x.name)}>{x.name}</button>
    {/each}
  </div>

  <div class="bars">
    {#each SPMV1.kernels as k}
      {@const v = m.k[k]}
      <div
        class="row"
        class:ours={k === ours}
        class:ref={k === 'cuSPARSE'}
        class:dim={hover && hover !== k}
        onpointerenter={() => (hover = k)}
        onpointerleave={() => (hover = null)}
      >
        <span class="name">{k}</span>
        <span class="track">
          <span class="bar" class:invalid={!v[1]} style:width="{Math.max(0.6, (v[0] / max) * 100)}%"></span>
        </span>
        <span class="val num">{v[0].toFixed(1)}{#if !v[1]}<sup title="Did not pass the 1e-3 validation tolerance">†</sup>{/if}</span>
      </div>
    {/each}
    <div class="axis label"><span>0</span><span>GFLOP/s</span><span>{max.toFixed(0)}</span></div>
  </div>

  <p class="readout">
    {#if gain > 2}
      On <b>{m.name}</b>, the long-row kernel makes CSR-Adaptive <b class="blue">{gain.toFixed(1)}×</b> faster. Rows this long leave the published version stuck on a single warp.
    {:else if gain < 0.95}
      On <b>{m.name}</b> the change costs {((1 - gain) * 100).toFixed(0)}%: the block-size trade-off made for long rows does not pay here.
    {:else}
      On <b>{m.name}</b> the long-row kernel changes little ({gain.toFixed(2)}×): no row is long enough to need it.
    {/if}
    {#if Object.values(m.k).some((v) => !v[1])}<span class="muted"> † Did not pass the Float32 validation tolerance against the CPU reference.</span>{/if}
  </p>
</div>

<style>
  .top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 24px; }
  .pick { display: flex; flex-direction: column; gap: 6px; }
  .pick .label { font-size: 11px; }
  select { font: inherit; font-size: 16px; padding: 8px 12px; border: 1px solid var(--ink); border-radius: 999px; background: var(--surface); min-height: 42px; }
  .stats { display: flex; flex-wrap: wrap; gap: 6px 20px; font-family: var(--mono); font-size: 12px; color: var(--muted); }
  .stats b { color: var(--ink); font-weight: 500; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0 22px; }
  .chip { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 11px; font-family: var(--mono); font-size: 11px; color: var(--muted); min-height: 32px; }
  .chip[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); background: var(--wash); }
  .bars { display: flex; flex-direction: column; gap: 8px; }
  .row { display: grid; grid-template-columns: 190px 1fr 64px; gap: 12px; align-items: center; transition: opacity 0.15s; }
  .row.dim { opacity: 0.45; }
  .name { font-size: 15px; color: var(--ink-2); }
  .ours .name { color: var(--ink); font-weight: 500; }
  .track { height: 14px; background: var(--line-soft); border-radius: 0 7px 7px 0; }
  .bar { display: block; height: 100%; background: #a39d93; border-radius: 0 7px 7px 0; transition: width 0.5s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .ref .bar { background: var(--ink-2); }
  .ours .bar { background: var(--blue); }
  .bar.invalid { background: repeating-linear-gradient(135deg, #a39d93 0 4px, transparent 4px 7px); }
  .ours .bar.invalid { background: repeating-linear-gradient(135deg, var(--blue) 0 4px, transparent 4px 7px); }
  .val { font-family: var(--mono); font-size: 13px; text-align: right; }
  .axis { display: flex; justify-content: space-between; margin-left: 202px; margin-right: 76px; font-size: 10px; }
  .readout { margin: 18px 0 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); min-height: 48px; }
  .readout b { font-weight: 500; }
  .blue { color: var(--blue); }
  .muted { color: var(--muted); font-size: 14px; }
  @media (max-width: 600px) {
    .row { grid-template-columns: 1fr 56px; }
    .name { grid-column: 1 / -1; font-size: 13px; }
    .axis { margin-left: 0; margin-right: 68px; }
  }
</style>
