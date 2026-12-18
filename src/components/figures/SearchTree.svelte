<script>
  // Real: the planner's own search trees on one map, exported from the project's code (see src/data/delivery_bb.js).
  import { BB_SCENARIO as S, BB_LADDER, BB_OPS, BB_TREE as T, BB_BEST_SCORE } from '../../data/delivery_bb.js';

  const N = T.parent.length;
  let cfg = $state('earliest');
  let hover = $state(null);

  // tree geometry: angle by number of leaves, ring by depth
  const kids = Array.from({ length: N }, () => []);
  const depth = new Array(N).fill(0);
  for (let i = 1; i < N; i++) { kids[T.parent[i]].push(i); depth[i] = depth[T.parent[i]] + 1; }
  const leaves = new Array(N).fill(0);
  for (let i = N - 1; i >= 0; i--) leaves[i] = kids[i].length ? kids[i].reduce((a, c) => a + leaves[c], 0) : 1;
  const a0 = new Array(N).fill(0), a1 = new Array(N).fill(0);
  a1[0] = Math.PI * 2;
  for (let i = 0; i < N; i++) {
    let a = a0[i];
    for (const c of kids[i]) { a0[c] = a; a += ((a1[i] - a0[i]) * leaves[c]) / leaves[i]; a1[c] = a; }
  }
  // best complete plan through each node
  const cum = new Array(N).fill(0), below = new Array(N).fill(0);
  for (let i = 1; i < N; i++) cum[i] = cum[T.parent[i]] + T.reward[i];
  for (let i = N - 1; i >= 0; i--) for (const c of kids[i]) below[i] = Math.max(below[i], T.reward[c] + below[c]);
  const bestSet = new Set(T.best);

  const R0 = 34, RW = 25, C = 250;
  const MAXD = Math.max(...depth);
  function arc(i) {
    const r0 = R0 + (depth[i] - 1) * RW + 0.6, r1 = r0 + RW - 1.2;
    let s = a0[i], e = a1[i];
    const pad = Math.min(0.004, (e - s) / 4);
    s += pad; e -= pad;
    const p = (r, a) => `${(C + r * Math.sin(a)).toFixed(2)},${(C - r * Math.cos(a)).toFixed(2)}`;
    const large = e - s > Math.PI ? 1 : 0;
    return `M${p(r0, s)}A${r0},${r0} 0 ${large} 1 ${p(r0, e)}L${p(r1, e)}A${r1},${r1} 0 ${large} 0 ${p(r1, s)}Z`;
  }
  const PATHS = Array.from({ length: N }, (_, i) => (i ? arc(i) : ''));
  const stOf = (i) => (cfg === 'reduced' ? 1 : T[cfg][i]);
  const onPath = $derived.by(() => {
    const s = new Set();
    for (let i = hover; i !== null && i >= 0; i = T.parent[i]) s.add(i);
    return s;
  });

  // map
  const CELL = 42, PAD = 6;
  const cx = (x) => PAD + x * CELL + CELL / 2;
  const cy = (y) => PAD + (S.size - 1 - y) * CELL + CELL / 2; // y grows upward, as in the game
  const parcelOf = Object.fromEntries(S.parcels.map((p) => [p.id, p]));
  function stepsTo(i) {
    const out = [];
    for (let j = i; j > 0; j = T.parent[j]) out.unshift(j);
    return out.map((j) => {
      const o = BB_OPS[T.op[j]];
      const [kind, arg] = o.split(':');
      if (kind === 'pick') { const p = parcelOf[arg]; return { kind, x: p.x, y: p.y, label: p.label, pts: p.reward, r: 0 }; }
      const [x, y] = arg.split(',').map(Number);
      return { kind, x, y, label: nameOf(x, y), r: T.reward[j] };
    });
  }
  const shown = $derived(hover ?? T.best[T.best.length - 1]);
  const steps = $derived(stepsTo(shown));
  const route = $derived.by(() => {
    let x = S.agent[0], y = S.agent[1];
    let d = `M${cx(x)},${cy(y)}`;
    for (const s of steps) { d += `L${cx(s.x)},${cy(y)}L${cx(s.x)},${cy(s.y)}`; x = s.x; y = s.y; }
    return d;
  });
  const isKept = (x, y) => S.kept.some(([a, b]) => a === x && b === y);
  const nameOf = (x, y) => S.deliveries.find((d) => d.x === x && d.y === y)?.name ?? `(${x},${y})`;
  const rung = $derived(BB_LADDER.find((l) => l.k === cfg));
  const lx = (n) => (Math.log10(n) / Math.log10(70000)) * 100;
</script>

<div class="st">
  <div class="ladder" role="group" aria-label="Search configuration">
    {#each BB_LADDER as l}
      <button class="rung" class:on={cfg === l.k} disabled={l.k === 'all'} onclick={() => (cfg = l.k)} aria-pressed={cfg === l.k}>
        <span class="rl">{l.label}</span>
        <span class="rt"><span class="rb" style:width="{lx(l.nodes)}%"></span></span>
        <span class="rn num">{l.nodes.toLocaleString('en')}</span>
      </button>
    {/each}
    <span class="note">Nodes searched, log scale. The first search is too large to draw; on this map all four find the same plan, worth {BB_BEST_SCORE} points.</span>
  </div>

  <div class="main">
    <svg class="sun" viewBox="0 0 500 500" role="img" aria-label="Search tree as rings: the centre is the start, each ring one more pickup or delivery." onpointerleave={() => (hover = null)}>
      {#each PATHS as d, i}
        {#if i}
          {@const s = stOf(i)}
          <path
            {d}
            class="w s{s}"
            class:pick={BB_OPS[T.op[i]].startsWith('pick')}
            class:best={s === 1 && bestSet.has(i)}
            class:hp={onPath.has(i)}
            onpointerenter={() => (hover = i)}
          />
        {/if}
      {/each}
      <circle cx={C} cy={C} r={R0 - 3} class="core" />
      <text x={C} y={C - 4} text-anchor="middle" class="cn num">{rung.nodes.toLocaleString('en')}</text>
      <text x={C} y={C + 11} text-anchor="middle" class="cl">nodes</text>
    </svg>

    <div class="side">
      <div class="mp">
      <svg class="map" width={S.size * CELL + PAD * 2} height={S.size * CELL + PAD * 2} role="img" aria-label="The map: the agent in the middle, four parcels, delivery cells on the edges, and the plan under the pointer.">
        {#each Array(S.size) as _, x}{#each Array(S.size) as _, y}
          <rect x={PAD + x * CELL} y={PAD + y * CELL} width={CELL - 2} height={CELL - 2} rx="4" class="cell" />
        {/each}{/each}
        {#each S.deliveries as d}
          {@const on = isKept(d.x, d.y)}
          <g class="dl" class:off={!on} transform="translate({cx(d.x)} {cy(d.y)})">
            <rect x={-CELL / 2 + 2} y={-CELL / 2 + 2} width={CELL - 6} height={CELL - 6} rx="4" />
            <path d="M-7,1 L-7,7 L7,7 L7,1 M0,-8 L0,3 M-4,-1 L0,3 L4,-1" class="glyph" />
          </g>
        {/each}
        <path d={route} class="route" />
        {#each S.parcels as p}
          <g transform="translate({cx(p.x)} {cy(p.y)})">
            <rect x="-10" y="-10" width="20" height="20" rx="4" class="parcel" />
            <text y="4" text-anchor="middle" class="pl">{p.label}</text>
            <text x="12" y="-12" class="pv num">{p.reward}</text>
          </g>
        {/each}
        <circle cx={cx(S.agent[0])} cy={cy(S.agent[1])} r="8" class="agent" />
        {#each steps as s, k}
          {@const n = steps.slice(0, k).filter((t) => t.x === s.x && t.y === s.y).length}
          <g transform="translate({cx(s.x) - 12 + n * 15} {cy(s.y) + 19})"><circle r="7" class="sn" /><text y="3" text-anchor="middle" class="snt">{k + 1}</text></g>
        {/each}
      </svg>
      <ol class="plan">
        {#each steps as s}
          <li class:drop={s.kind === 'drop'}>{#if s.kind === 'pick'}pick up <b>{s.label}</b>{:else}deliver at <b>{s.label}</b>{/if}{#if s.r}<span class="num pts">+{s.r}</span>{/if}</li>
        {/each}
      </ol>
      </div>
      <div class="legend">
        <span><i class="k-agent"></i>agent</span>
        <span><i class="k-parcel"></i>parcel and its points</span>
        <span><i class="k-dl"></i>delivery cell</span>
        <span><i class="k-dl off"></i>dropped by the filter</span>
      </div>
      <p class="read">
        {#if hover === null}
          The best plan, found by all four searches: {BB_BEST_SCORE} points. Hover a wedge for another.
        {:else if stOf(hover) === 0}
          <span class="muted">Never reached: an earlier bound cut this branch.</span>
        {:else if stOf(hover) === 2}
          <span class="cut">Pruned here.</span> Even optimistically, this branch could not beat the best plan found so far.
        {:else}
          Best plan through here: <b class="num">{cum[hover] + below[hover]}</b> points{cum[hover] + below[hover] === BB_BEST_SCORE ? ' (optimal)' : ''}.
        {/if}
      </p>
    </div>
  </div>
  <div class="keys label">
    <span><i class="k1"></i>pickup</span><span><i class="k1d"></i>delivery</span><span><i class="kb"></i>best plan</span><span><i class="kp"></i>pruned by the bound</span><span><i class="k0"></i>never reached</span>
  </div>
</div>

<style>
  .ladder { display: flex; flex-direction: column; gap: 0; margin-bottom: 14px; }
  .rung { display: grid; grid-template-columns: 270px 1fr 70px; align-items: center; gap: 14px; border: 0; background: none; padding: 3px 8px; margin: 0 -8px; border-radius: 8px; text-align: left; cursor: pointer; }
  .rung:not(:disabled):hover { background: var(--bg); }
  .rung:disabled { cursor: default; }
  .rl { font-family: var(--serif); font-size: 15px; color: var(--muted); }
  .rung.on .rl { color: var(--ink); font-weight: 600; }
  .rt { height: 10px; background: var(--line-soft); border-radius: 0 5px 5px 0; }
  .rb { display: block; height: 100%; background: #b8b2a7; border-radius: 0 5px 5px 0; }
  .rung.on .rb { background: var(--ink); }
  .rung:disabled .rb { background: repeating-linear-gradient(135deg, #cfc9be 0 4px, transparent 4px 7px); }
  .rn { font-family: var(--mono); font-size: 13px; text-align: right; }
  .note { font-size: 13.5px; color: var(--muted); margin-top: 6px; }
  .main { display: grid; grid-template-columns: minmax(0, 440px) minmax(0, 1fr); gap: 36px; align-items: start; justify-content: center; }
  .sun { width: 100%; max-width: 440px; display: block; }
  .w { stroke: none; transition: fill 0.35s ease; cursor: crosshair; }
  .w.s1 { fill: #cfc9be; }
  .w.s1.pick { fill: #b8b2a7; }
  .w.s1.best { fill: var(--blue); }
  .w.s2 { fill: var(--coral); }
  .w.s0 { fill: #f3f0ea; }
  .w.hp { fill: var(--ink) !important; }
  .core { fill: var(--surface); stroke: var(--line); }
  .cn { font-family: var(--mono); font-size: 13px; fill: var(--ink); }
  .cl { font-family: var(--mono); font-size: 8.5px; fill: var(--muted); letter-spacing: 0.06em; text-transform: uppercase; }
  .map { display: block; max-width: 100%; height: auto; overflow: visible; }
  .cell { fill: var(--bg); }
  .dl rect { fill: #ece3d2; stroke: var(--ink-2); stroke-width: 1.6; }
  .dl .glyph { fill: none; stroke: var(--ink-2); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .dl.off rect { fill: none; stroke: #c9c2b5; stroke-dasharray: 3 3; stroke-width: 1.2; }
  .dl.off .glyph { stroke: #c9c2b5; }
  .route { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linejoin: round; opacity: 0.75; }
  .parcel { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.5; }
  .pl { font-family: var(--mono); font-size: 11px; font-weight: 500; fill: var(--ink); }
  .pv { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); }
  .agent { fill: var(--ink); stroke: var(--surface); stroke-width: 2; }
  .sn { fill: var(--ink); stroke: var(--surface); stroke-width: 1.5; }
  .snt { font-family: var(--mono); font-size: 8.5px; fill: #fff; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13.5px; color: var(--muted); margin: 10px 0 12px; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .legend i { display: inline-block; flex: 0 0 auto; }
  .keys i { display: inline-block; width: 10px; height: 10px; vertical-align: -1px; margin-right: 6px; border-radius: 2px; }
  .k-agent { width: 10px; height: 10px; border-radius: 50%; background: var(--ink); }
  .k-parcel { width: 11px; height: 11px; border-radius: 2px; border: 1.5px solid var(--ink-2); background: var(--surface); }
  .k-dl { width: 12px; height: 12px; border-radius: 3px; background: #ece3d2; border: 1.5px solid var(--ink-2); }
  .k-dl.off { background: none; border: 1.2px dashed #c9c2b5; }
  .mp { display: flex; flex-wrap: wrap; gap: 14px 26px; align-items: flex-start; }
  .plan { margin: 0; padding: 0 0 0 22px; font-size: 14.5px; line-height: 1.75; color: var(--ink-2); min-width: 170px; }
  .plan li { break-inside: avoid; }
  .plan li::marker { font-family: var(--mono); font-size: 10px; color: var(--faint); }
  .plan b { font-weight: 600; color: var(--ink); }
  .pts { font-family: var(--mono); font-size: 11px; color: var(--blue); margin-left: 6px; }
  .read { margin: 12px 0 0; font-size: 15px; color: var(--ink-2); line-height: 1.45; min-height: 3em; }
  .cut { color: var(--coral-ink); font-weight: 600; }
  .muted { color: var(--muted); }
  .keys { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 9.5px; margin-top: 14px; }
  .k1 { background: #b8b2a7; } .k1d { background: #cfc9be; } .kb { background: var(--blue); } .kp { background: var(--coral); } .k0 { background: #f3f0ea; border: 1px solid var(--line); }
  @media (max-width: 760px) {
    .main { grid-template-columns: 1fr; }
    .rung { grid-template-columns: 1fr 64px; }
    .rt { grid-column: 1 / -1; grid-row: 2; }
    .main { justify-content: stretch; }
  }
</style>
