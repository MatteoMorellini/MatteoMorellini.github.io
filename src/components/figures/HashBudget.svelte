<script>
  // Fig. 3: the query hash budget as one trade-off. Each budget is a point (query time, confidence);
  // the last stop processes every hash, as Wang's original formulation does. Table 6 of the report.
  import { BUDGET } from '../../data/songfinder.js';
  const AVG_HASHES = 12964; // hashes per 10 s query, on average (Table 6 note)
  const pts = BUDGET.map((b) => ({ n: b[0], all: b[0] === 'all', conf: b[2], ms: b[3] }));
  const budget = pts.filter((p) => !p.all);
  const ALL = pts.find((p) => p.all);

  let i = $state(8);
  let w = $state(640);
  // animate the marker only once the width is measured, so it never slides in from the default width
  let ready = $state(false);
  $effect(() => { const t = setTimeout(() => (ready = true), 150); return () => clearTimeout(t); });
  const cur = $derived(pts[i]);
  const H = 250, P = { l: 40, r: 22, t: 16, b: 34 };
  const LO = Math.log10(60), HI = Math.log10(3.6e6);
  const x = (ms) => P.l + ((Math.log10(ms) - LO) / (HI - LO)) * (w - P.l - P.r);
  const y = (c) => P.t + (1 - c / 0.7) * (H - P.t - P.b);
  const TICKS = [[100, '0.1 s'], [1000, '1 s'], [1e4, '10 s'], [6e4, '1 min'], [6e5, '10 min'], [3.6e6, '1 h']];
  const path = $derived(budget.map((p, k) => `${k ? 'L' : 'M'}${x(p.ms)},${y(p.conf)}`).join(' '));
  const used = $derived(cur.all ? 1 : cur.n / AVG_HASHES);
  const human = (ms) => (ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60000)} min`);
  const name = (p) => (p.all ? 'every hash' : `${p.n.toLocaleString('en')} hashes`);
</script>

<div class="hb">
  <div class="top">
    <label class="slider">
      <span class="label">Hashes kept per query · <b class="num">{cur.all ? 'all' : cur.n.toLocaleString('en')}</b></span>
      <input type="range" min="0" max={pts.length - 1} step="1" bind:value={i} aria-valuetext={name(cur)} />
    </label>
    <div class="share">
      <span class="sl">{cur.all ? 'All' : `About ${(used * 100).toFixed(used < 0.01 ? 1 : 0)}%`} of the {AVG_HASHES.toLocaleString('en')} hashes in an average query</span>
      <span class="strip" aria-hidden="true"><i class:all={cur.all} style:width="{Math.max(used * 100, 0.6)}%"></i></span>
    </div>
  </div>

  <div class="plot" bind:clientWidth={w}>
    <svg width={w} height={H} role="img" aria-label="Confidence against query time for each hash budget. With {name(cur)}: confidence {cur.conf}, {human(cur.ms)} per query.">
      {#each [0, 0.35, 0.7] as t}
        <line x1={P.l} x2={w - P.r} y1={y(t)} y2={y(t)} class="g" />
        <text x={P.l - 8} y={y(t) + 3.5} class="tk" text-anchor="end">{t}</text>
      {/each}
      {#each TICKS.filter((_, k) => w > 520 || k % 2 === 1 || k === 0) as [ms, l]}
        <line x1={x(ms)} x2={x(ms)} y1={H - P.b} y2={H - P.b + 4} class="ax" />
        <text x={x(ms)} y={H - P.b + 17} class="tk" text-anchor="middle">{l}</text>
      {/each}
      <text x={P.l} y={P.t - 4} class="at">confidence</text>
      <text x={w - P.r} y={H - 2} class="at" text-anchor="end">query time (log) →</text>

      <path d="M{x(budget.at(-1).ms)},{y(budget.at(-1).conf)} L{x(ALL.ms)},{y(ALL.conf)}" class="jump" />
      <path d={path} class="ln" />
      {#each budget as p, k}
        <circle cx={x(p.ms)} cy={y(p.conf)} r="3" class="d" />
      {/each}
      <circle cx={x(ALL.ms)} cy={y(ALL.conf)} r="4" class="d all" />
      <text x={x(ALL.ms)} y={y(ALL.conf) + 20} class="lab c" text-anchor="end">every hash · {human(ALL.ms)}</text>
      <text x={x(budget[0].ms) + 6} y={y(budget[0].conf) + 16} class="lab">50</text>
      <text x={x(budget.at(-1).ms) + 8} y={y(budget.at(-1).conf) - 8} class="lab">2,000</text>

      <g class="cur" class:ready style:transform="translate({x(cur.ms)}px, {y(cur.conf)}px)">
        <circle r="8" class="halo" class:all={cur.all} />
      </g>
    </svg>
  </div>

  <p class="read">
    With <b>{name(cur)}</b>, the confidence score was <b class="num">{cur.conf.toFixed(3)}</b> and each query took <b class="num">{human(cur.ms)}</b>. {#if cur.all}Processing all hashes took about <b class="num">{Math.round(ALL.ms / budget.at(-1).ms)}</b> times as long as using 2,000. {/if}Every budget identified all ten songs.
  </p>
</div>

<style>
  .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px 32px; margin-bottom: 10px; }
  .slider { display: flex; flex-direction: column; gap: 6px; flex: 1 1 240px; max-width: 340px; }
  .slider .label { font-size: 11px; }
  .slider b { color: var(--ink); font-weight: 500; }
  input[type='range'] { width: 100%; accent-color: var(--blue); }
  .share { flex: 1 1 220px; max-width: 300px; display: flex; flex-direction: column; gap: 7px; font-size: 14px; color: var(--muted); }
  .strip { display: block; height: 8px; border-radius: 4px; background: var(--wash); overflow: hidden; }
  .strip i { display: block; height: 100%; background: var(--blue); border-radius: 4px; transition: width 0.4s cubic-bezier(0.3, 0.7, 0.2, 1), background-color 0.2s; }
  .strip i.all { background: var(--coral); }
  .plot { width: 100%; }
  svg { display: block; overflow: visible; }
  .g { stroke: var(--line-soft); }
  .ax { stroke: var(--line); }
  .tk { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); }
  .at { font-family: var(--mono); font-size: 10px; letter-spacing: 0.05em; text-transform: uppercase; fill: var(--faint); }
  .ln { fill: none; stroke: var(--blue); stroke-width: 2; stroke-linejoin: round; }
  .jump { fill: none; stroke: var(--coral); stroke-width: 1.5; stroke-dasharray: 3 4; opacity: 0.7; }
  .d { fill: var(--blue); stroke: var(--surface); stroke-width: 1.5; }
  .d.all { fill: var(--coral); }
  .lab { font-family: var(--mono); font-size: 11px; fill: var(--muted); }
  .lab.c { fill: var(--coral-ink); }
  .cur.ready { transition: transform 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .halo { fill: none; stroke: var(--blue); stroke-width: 2; }
  .halo.all { stroke: var(--coral); }
  .read { font-size: 16px; line-height: 1.5; color: var(--ink-2); margin: 8px 0 0; min-height: 3em; }
  .read b { font-weight: 500; color: var(--ink); }
  @media (prefers-reduced-motion: reduce) { .cur.ready, .strip i { transition: none; } }
</style>
