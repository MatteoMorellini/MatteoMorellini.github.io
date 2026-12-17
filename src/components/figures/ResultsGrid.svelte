<script>
  // Real: Table 1 of the paper. One panel per benchmark × architecture; hovering a method
  // follows it through all nine panels.
  import { onMount } from 'svelte';
  import { METHODS, BACKBONES, BENCHMARKS } from '../../data/wefix.js';

  const KEYS = ['wb', 'ca', 'uc'];
  const ARCH = ['B/32', 'B/16', 'L/14'];
  let metric = $state(0); // 0 = worst-group, 1 = average accuracy
  let focus = $state('WεFix');
  let pinned = $state('WεFix');
  let showTable = $state(false);

  const base = METHODS.find((m) => m.kind === 'base');
  const others = METHODS.filter((m) => m.kind !== 'base');
  const free = others.filter((m) => m.kind !== 'given');
  const given = others.filter((m) => m.kind === 'given');

  const DOM = [
    [20, 90],
    [64, 96],
  ];
  const W = 300, H = 90, PADX = 8;
  const LANE = { given: 20, free: 58, ours: 58 }; // hollow lane on top, filled lane below
  const TICKS = [[20, 40, 60, 80], [70, 80, 90]];
  let shown = $state(false);
  let el;
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown = true; return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setTimeout(() => (shown = true), 200); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  });
  const x = (v) => PADX + ((v - DOM[metric][0]) / (DOM[metric][1] - DOM[metric][0])) * (W - 2 * PADX);
  const avg = (m) => {
    let s = 0;
    for (const k of KEYS) for (let a = 0; a < 3; a++) s += m[k][a][metric];
    return s / 9;
  };
  const val = (m, k, a) => m[k][a][metric];
  const F = $derived(METHODS.find((m) => m.name === focus));
  // the method whose gap to the best given-bias method is bracketed
  const G = $derived(F.kind === 'given' || F.kind === 'base' ? METHODS.find((m) => m.name === 'WεFix') : F);

  // where the focused method ranks among methods not given the bias, per panel
  function rankFree(k, a) {
    if (F.kind === 'given' || F.kind === 'base') return null;
    // competitors: methods without the bias, minus the other WεFix variant
    const pool = free.filter((m) => m === F || !(F.kind === 'ours' && m.kind === 'ours'));
    const vals = pool.map((m) => val(m, k, a)).sort((p, q) => q - p);
    return vals.indexOf(val(F, k, a)) + 1;
  }
  const wins = $derived.by(() => {
    if (F.kind === 'given' || F.kind === 'base') return null;
    let n = 0;
    for (const k of KEYS) for (let a = 0; a < 3; a++) if (rankFree(k, a) === 1) n++;
    return n;
  });
  const hover = (name) => (focus = name);
  const leave = () => (focus = pinned);
  const pin = (name) => (pinned = focus = name);
  const ord = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n + 'th');
</script>

<div class="rg" bind:this={el}>
  <div class="top">
    <div class="seg" role="group" aria-label="Metric">
      <button aria-pressed={metric === 0} onclick={() => (metric = 0)}>Worst-group</button>
      <button aria-pressed={metric === 1} onclick={() => (metric = 1)}>Average accuracy</button>
    </div>
    <p class="headline">
      {#if F.kind === 'base'}
        <b>Unedited CLIP</b>: {avg(F).toFixed(1)}% on average.
      {:else}
        <b class:ours={F.kind === 'ours'}>{F.name}</b>: {avg(F).toFixed(1)}% on average,
        <span class="d" class:neg={avg(F) < avg(base)}>{avg(F) >= avg(base) ? '+' : '−'}{Math.abs(avg(F) - avg(base)).toFixed(1)}</span> over unedited CLIP{#if wins !== null}; ahead of every {F.kind === 'ours' ? 'other ' : ''}method without the bias in <b>{wins}</b> of 9 panels{/if}.
      {/if}
    </p>
  </div>

  <div class="body">
    <div class="legend" role="list" aria-label="Methods">
      <span class="label grp">Not given the bias</span>
      {#each free as m}
        <button role="listitem" class="lg" class:on={focus === m.name} class:pin={pinned === m.name}
          onpointerenter={() => hover(m.name)} onpointerleave={leave} onfocus={() => hover(m.name)} onblur={leave} onclick={() => pin(m.name)}>
          <span class="mk {m.kind}" class:plus={m.name === 'WεFix+'}></span>{m.name}
        </button>
      {/each}
      <span class="label grp">Given the bias</span>
      {#each given as m}
        <button role="listitem" class="lg" class:on={focus === m.name} class:pin={pinned === m.name}
          onpointerenter={() => hover(m.name)} onpointerleave={leave} onfocus={() => hover(m.name)} onblur={leave} onclick={() => pin(m.name)}>
          <span class="mk {m.kind}" class:plus={m.name === 'WεFix+'}></span>{m.name}
        </button>
      {/each}
      <button class="lg" class:on={focus === 'Base'} class:pin={pinned === 'Base'}
        onpointerenter={() => hover('Base')} onpointerleave={leave} onfocus={() => hover('Base')} onblur={leave} onclick={() => pin('Base')}>
        <span class="mk base"></span>Unedited
      </button>
    </div>

    <div class="grid">
      <span></span>
      {#each BACKBONES as b}<span class="label colh">{b}</span>{/each}
      {#each KEYS as k, bi}
        <span class="rowh">{BENCHMARKS[bi]}</span>
        {#each ARCH as _, a}
          {@const best = Math.max(...given.map((m) => val(m, k, a)))}
          {@const r = rankFree(k, a)}
          {@const bx = x(val(base, k, a))}
          {@const gx = x(val(G, k, a))}
          {@const bestx = x(best)}
          <div class="cell">
            <span class="cellh">{BENCHMARKS[bi]} · {BACKBONES[a]}</span>
            <svg viewBox="0 0 {W} {H}" role="img" aria-label="{BENCHMARKS[bi]}, {BACKBONES[a]}: {F.name} {val(F, k, a)}%">
              {#each TICKS[metric] as t}
                <line class="tk" x1={x(t)} x2={x(t)} y1="6" y2="76" />
                <text class="tkl" x={x(t)} y="88" text-anchor="middle">{t}</text>
              {/each}
              <rect class="band" x={Math.min(bx, bestx)} y="8" width={Math.abs(bestx - bx)} height="66" rx="3" />
              <line class="baseline" x1={bx} x2={bx} y1="4" y2="78" />
              <!-- gap between the bracketed method and the best method given the bias -->
              <g class="gap" class:neg={val(G, k, a) < best}>
                <path d="M{gx},31 V35 H{bestx} V31" />
                <text x={(gx + bestx) / 2} y="45" text-anchor="middle">{val(G, k, a) >= best ? '+' : '−'}{Math.abs(val(G, k, a) - best).toFixed(1)}</text>
              </g>
              {#each others as m, mi (m.name)}
                <g class="pt {m.kind}" class:plus={m.name === 'WεFix+'} class:dim={focus !== m.name} class:hl={focus === m.name}
                  style:transform="translate({shown ? x(val(m, k, a)) : bx}px, {LANE[m.kind]}px)" style:transition-delay="{shown ? mi * 40 : 0}ms"
                  onpointerenter={() => hover(m.name)} onpointerleave={leave} onclick={() => pin(m.name)}>
                  <circle r="11" class="hit" />
                  <circle r={focus === m.name ? 6 : 4} class="dot" />
                </g>
              {/each}
              {#if F && F.kind !== 'base'}
                {@const fx = x(val(F, k, a))}
                <text class="val" x={fx} y={F.kind === 'given' ? 9 : 75} text-anchor="middle">{val(F, k, a).toFixed(1)}</text>
              {:else}
                <text class="val" x={bx} y="-2" text-anchor="middle">{val(base, k, a).toFixed(1)}</text>
              {/if}
            </svg>
            <span class="rk label">{r ? (r === 1 ? 'best without bias' : ord(r) + ' of ' + (F.kind === 'ours' ? free.length - 1 : free.length)) : ''}</span>
          </div>
        {/each}
      {/each}
    </div>
  </div>

  <div class="keys label">
    <span><i class="k-band"></i>From unedited CLIP to the best method given the bias</span>
    <span><i class="k-base"></i>Unedited CLIP</span>
    <span><i class="k-gap"></i>Gap to the best method given the bias</span>
    <span>Top lane: given the bias · bottom lane: not given</span>
  </div>

  <button class="tt label" onclick={() => (showTable = !showTable)} aria-expanded={showTable}>{showTable ? '▾' : '▸'} Show as a table</button>
  {#if showTable}
    <div class="tw">
      <table>
        <thead><tr><th>Method</th>{#each KEYS as _, bi}{#each ARCH as a}<th>{BENCHMARKS[bi].slice(0, 2)} {a}</th>{/each}{/each}<th>Avg.</th></tr></thead>
        <tbody>
          {#each METHODS as m}
            <tr class:ours={m.kind === 'ours'}><td>{m.name}</td>{#each KEYS as k}{#each ARCH as _, a}<td class="num">{val(m, k, a).toFixed(1)}</td>{/each}{/each}<td class="num">{avg(m).toFixed(1)}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-bottom: 26px; }
  .headline { margin: 0; font-size: 17px; color: var(--ink-2); max-width: 560px; line-height: 1.45; }
  .headline b { font-weight: 600; color: var(--ink); }
  .headline b.ours { color: var(--blue); }
  .d { color: var(--blue); font-family: var(--mono); font-size: 14px; }
  .d.neg { color: var(--coral-ink); }
  .body { display: grid; grid-template-columns: 150px 1fr; gap: 28px; }
  .legend { display: flex; flex-direction: column; gap: 2px; }
  .grp { font-size: 9.5px; margin: 10px 0 4px; }
  .grp:first-child { margin-top: 26px; }
  .lg { display: flex; align-items: center; gap: 9px; border: 0; background: none; padding: 4px 6px; margin-left: -6px; border-radius: 6px; font-family: var(--serif); font-size: 15px; color: var(--muted); text-align: left; min-height: 30px; }
  .lg.on { color: var(--ink); background: var(--wash); }
  .lg.pin { font-weight: 600; }
  .mk { width: 9px; height: 9px; border-radius: 50%; flex: none; }
  .mk.ours { background: var(--blue); }
  .mk.ours.plus { background: var(--blue-soft); border: 2px solid var(--blue); }
  .mk.free { background: #8a857c; }
  .mk.given { border: 1.6px solid #67625a; }
  .mk.base { width: 0; height: 12px; border-left: 1.5px dashed var(--ink-2); border-radius: 0; margin: 0 4px; }
  .grid { display: grid; grid-template-columns: 92px repeat(3, 1fr); gap: 6px 14px; align-items: center; }
  .colh { font-size: 10px; text-align: center; }
  .rowh { font-family: var(--serif); font-size: 15px; color: var(--ink); }
  .cell { position: relative; background: var(--bg); border-radius: 10px; padding: 6px 4px 2px; }
  svg { width: 100%; display: block; overflow: visible; }
  .band { fill: var(--blue-wash); opacity: 0.7; transition: x 0.5s, width 0.5s; }
  .baseline { stroke: var(--ink-2); stroke-dasharray: 3 3; transition: all 0.5s; }
  .pt { transition: transform 0.7s cubic-bezier(0.3, 0.7, 0.2, 1); cursor: pointer; }
  .tk { stroke: var(--line-soft); }
  .tkl { font-family: var(--mono); font-size: 9.5px; fill: var(--faint); }
  .gap path { fill: none; stroke: var(--blue-soft); stroke-width: 1; transition: d 0.6s; }
  .gap text { font-family: var(--mono); font-size: 9.5px; fill: var(--blue); }
  .gap.neg text { fill: var(--muted); }
  .cellh { display: none; }
  .pt .hit { fill: transparent; }
  .pt .dot { transition: r 0.2s, opacity 0.2s; stroke: var(--bg); stroke-width: 1.5; }
  .pt.ours .dot { fill: var(--blue); }
  .pt.ours.plus .dot { fill: var(--blue-soft); stroke: var(--blue); stroke-width: 1.8; }
  .pt.free .dot { fill: #8a857c; }
  .pt.given .dot { fill: var(--bg); stroke: #67625a; stroke-width: 1.6; }
  .pt.dim .dot { opacity: 0.32; }
  .pt.dim.ours .dot { opacity: 0.55; }
  .pt.hl { z-index: 2; }
  .pt.hl.given .dot { stroke: var(--ink); stroke-width: 2; }
  .pt.hl.free .dot { fill: var(--ink); }
  .val { font-family: var(--mono); font-size: 10.5px; fill: var(--ink); transition: x 0.6s; }
  .rk { display: block; height: 14px; text-align: center; font-size: 9px; color: var(--muted); }
  .keys { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 18px 0 0 178px; font-size: 10px; align-items: center; }
  .keys i { display: inline-block; vertical-align: middle; margin-right: 7px; }
  .k-band { width: 22px; height: 10px; background: var(--blue-wash); border-radius: 2px; }
  .k-base { width: 0; height: 12px; border-left: 1.5px dashed var(--ink-2); }
  .k-gap { width: 18px; height: 6px; border: 1px solid var(--blue-soft); border-top: 0; }
  .tt { border: 0; background: none; padding: 16px 0 0; font-size: 10.5px; }
  .tw { overflow-x: auto; margin-top: 10px; }
  table { border-collapse: collapse; font-size: 12.5px; width: 100%; }
  th, td { padding: 5px 8px; border-bottom: 1px solid var(--line-soft); text-align: right; white-space: nowrap; }
  th { font-family: var(--mono); font-weight: 400; font-size: 10px; color: var(--muted); }
  th:first-child, td:first-child { text-align: left; }
  tr.ours td { color: var(--blue); }
  @media (max-width: 760px) {
    .body { grid-template-columns: 1fr; gap: 16px; }
    .legend { flex-direction: row; flex-wrap: wrap; gap: 2px 8px; }
    .grp { width: 100%; margin: 6px 0 0; }
    .grp:first-child { margin-top: 0; }
    .grid { grid-template-columns: 1fr; gap: 8px; }
    .grid > span { display: none; }
    .cellh { display: block; font-family: var(--serif); font-size: 14px; color: var(--ink); padding: 2px 6px 0; }
    .keys { margin-left: 0; }
  }
</style>
