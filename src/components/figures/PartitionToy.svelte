<script>
  // Schematic, not a benchmark matrix: an 8 x 8 mesh (5-point stencil), 64 rows, split across 4 GPUs.
  // Each node is one row of the matrix; each mesh edge is a pair of non-zeros. A non-zero whose column
  // belongs to another GPU is a remote reference: that vector entry has to travel every product.
  const N = 8, G = 4, NODES = N * N;
  const nodes = Array.from({ length: NODES }, (_, i) => ({ i, r: Math.floor(i / N), c: i % N }));
  const edges = [];
  for (const { i, r, c } of nodes) {
    if (c < N - 1) edges.push([i, i + 1]);
    if (r < N - 1) edges.push([i, i + N]);
  }
  const nbrs = nodes.map(() => []);
  for (const [a, b] of edges) { nbrs[a].push(b); nbrs[b].push(a); }

  // A fixed shuffle of the row numbers (seeded, so every visit sees the same one)
  const shuffled = (() => {
    const p = [...Array(NODES).keys()];
    let s = 7;
    for (let k = NODES - 1; k > 0; k--) {
      s = (s * 1103515245 + 12345) % 2147483648;
      const j = s % (k + 1);
      [p[k], p[j]] = [p[j], p[k]];
    }
    return p;
  })();
  const natural = [...Array(NODES).keys()];

  const STRATS = [
    { k: 'cyclic', l: 'Cyclic' },
    { k: 'block', l: 'Block' },
    { k: 'graph', l: 'Graph' },
  ];
  function owners(k, rowOf) {
    return nodes.map(({ i, r, c }) =>
      k === 'cyclic' ? rowOf[i] % G : k === 'block' ? Math.floor(rowOf[i] / (NODES / G)) : (r >= N / 2) * 2 + (c >= N / 2)
    );
  }
  function measure(own) {
    let remote = 0;
    const ghosts = Array.from({ length: G }, () => new Set());
    const work = Array(G).fill(0);
    for (const { i } of nodes) {
      work[own[i]] += 1 + nbrs[i].length;
      for (const j of nbrs[i]) if (own[j] !== own[i]) { remote++; ghosts[own[i]].add(j); }
    }
    const fetch = Math.max(...ghosts.map((s) => s.size));
    const imb = Math.max(...work) / (work.reduce((a, b) => a + b, 0) / G);
    return { remote, fetch, imb };
  }

  let strat = $state('block');
  let shuffle = $state(false);
  let edits = $state({}); // node -> owner, from clicks
  let hover = $state(null);
  let w = $state(900);

  const rowOf = $derived(shuffle ? shuffled : natural);
  const own = $derived(owners(strat, rowOf).map((o, i) => edits[i] ?? o));
  const edited = $derived(Object.keys(edits).length > 0);
  const met = $derived(measure(own));
  const cmp = $derived(Object.fromEntries(STRATS.map((s) => [s.k, measure(owners(s.k, rowOf))])));
  const maxRemote = $derived(Math.max(...Object.values(cmp).map((m) => m.remote), met.remote));

  const narrow = $derived(w < 700);
  const S = $derived(narrow ? Math.floor((w - 20) / 2) : 232);
  const cell = $derived(S / N);
  const px = $derived(S / NODES);

  function pick(k) { strat = k; edits = {}; }
  function toggleShuffle() { shuffle = !shuffle; edits = {}; }
  function cycle(i) { edits = { ...edits, [i]: (own[i] + 1) % G }; }

  const TINT = ['#f1ece1', '#e0d7c4', '#c9bda5', '#ab9f87'];
</script>

<div class="pt" bind:clientWidth={w}>
  <div class="controls">
    <div class="seg" role="group" aria-label="Ownership rule">
      {#each STRATS as s}<button aria-pressed={!edited && strat === s.k} onclick={() => pick(s.k)}>{s.l}</button>{/each}
    </div>
    <button class="tog" aria-pressed={shuffle} onclick={toggleShuffle}>
      <span class="box" aria-hidden="true">{shuffle ? '✓' : ''}</span> Shuffle the row numbers
    </button>
    {#if edited}<button class="reset" onclick={() => (edits = {})}>Undo my changes</button>{/if}
  </div>

  <div class="views" class:narrow>
    <div class="view">
      <span class="vl label">The mesh · click a node to move it</span>
      <svg width={S} height={S} viewBox="0 0 {S} {S}" role="group" aria-label="Mesh of 64 nodes coloured by owning GPU">
        {#each edges as [a, b]}
          {@const cut = own[a] !== own[b]}
          <line
            x1={(nodes[a].c + 0.5) * cell} y1={(nodes[a].r + 0.5) * cell}
            x2={(nodes[b].c + 0.5) * cell} y2={(nodes[b].r + 0.5) * cell}
            class="edge" class:cut class:lit={hover !== null && (a === hover || b === hover)}
          />
        {/each}
        {#each nodes as n}
          <g
            class="node" class:hl={hover === n.i}
            role="button" tabindex="0"
            aria-label="Row {rowOf[n.i]}, GPU {own[n.i] + 1}. Press to move it to the next GPU."
            onpointerenter={() => (hover = n.i)} onpointerleave={() => (hover = null)}
            onfocus={() => (hover = n.i)} onblur={() => (hover = null)}
            onclick={() => cycle(n.i)}
            onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), cycle(n.i))}
          >
            <rect x={n.c * cell + cell * 0.17} y={n.r * cell + cell * 0.17} width={cell * 0.66} height={cell * 0.66} rx="4" fill={TINT[own[n.i]]} class="nb" />
            {#if cell > 22}<text x={(n.c + 0.5) * cell} y={(n.r + 0.5) * cell + 3.5} text-anchor="middle" class="gn">{own[n.i] + 1}</text>{/if}
          </g>
        {/each}
      </svg>
    </div>

    <div class="view">
      <span class="vl label">The matrix · row by row</span>
      <svg width={S} height={S} viewBox="0 0 {S} {S}" role="img" aria-label="Sparsity pattern of the 64 by 64 matrix; remote references in coral">
        <rect x="0" y="0" width={S} height={S} class="frame" />
        {#each nodes as n}
          <rect x="0" y={rowOf[n.i] * px} width={S} height={px} fill={TINT[own[n.i]]} opacity="0.45" />
        {/each}
        {#if hover !== null}<rect x="0" y={rowOf[hover] * px - 1} width={S} height={px + 2} class="rowhl" />{/if}
        {#each nodes as n}
          {@const y = rowOf[n.i] * px}
          <rect x={rowOf[n.i] * px} {y} width={px} height={px} class="nz" />
          {#each nbrs[n.i] as j}
            <rect x={rowOf[j] * px} {y} width={px} height={px} class="nz" class:remote={own[j] !== own[n.i]} />
          {/each}
        {/each}
      </svg>
    </div>

    <div class="side">
      <div class="nums">
        <div><span class="n num" class:bad={met.remote > 60}>{met.remote}</span><span class="d">remote references per product</span></div>
        <div><span class="n num">{met.fetch}</span><span class="d">entries the busiest GPU fetches</span></div>
        <div><span class="n num">{met.imb.toFixed(2)}×</span><span class="d">work on the busiest GPU, over the average</span></div>
      </div>
      <div class="cmp" aria-label="Remote references under each rule">
        {#each STRATS as s}
          <button class="cr" class:on={!edited && strat === s.k} onclick={() => pick(s.k)}>
            <span class="cl label">{s.l}</span>
            <span class="ct"><span class="cb" style:width="{(cmp[s.k].remote / maxRemote) * 100}%"></span></span>
            <span class="cv num">{cmp[s.k].remote}</span>
          </button>
        {/each}
        {#if edited}
          <div class="cr on"><span class="cl label">Yours</span><span class="ct"><span class="cb" style:width="{(met.remote / maxRemote) * 100}%"></span></span><span class="cv num">{met.remote}</span></div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin-bottom: 20px; }
  .seg button { font-size: 11px; padding: 8px 14px; min-height: 38px; }
  .tog, .reset { display: inline-flex; align-items: center; gap: 8px; border: 0; background: none; padding: 6px 0; font-size: 15px; color: var(--ink-2); min-height: 38px; }
  .box { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--ink); border-radius: 4px; font-size: 11px; line-height: 1; }
  .reset { font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; }
  .views { display: grid; grid-template-columns: auto auto 1fr; gap: 20px 40px; align-items: start; }
  .views.narrow { grid-template-columns: auto auto; gap: 16px 20px; }
  .views.narrow .side { grid-column: 1 / -1; }
  .view { display: flex; flex-direction: column; gap: 8px; }
  .vl { font-size: 10px; }
  svg { display: block; overflow: visible; }
  .edge { stroke: #d9d2c4; stroke-width: 1.5; transition: stroke 0.3s; }
  .edge.cut { stroke: var(--coral); stroke-width: 2.5; }
  .edge.lit { stroke: var(--ink); }
  .edge.cut.lit { stroke: var(--coral-ink); }
  .node { cursor: pointer; outline: none; }
  .nb { stroke: var(--surface); stroke-width: 1; transition: fill 0.3s; }
  .node.hl .nb, .node:focus-visible .nb { stroke: var(--ink); stroke-width: 1.5; }
  .gn { font-family: var(--mono); font-size: 10px; fill: var(--ink-2); pointer-events: none; }
  .frame { fill: var(--surface); stroke: var(--line); }
  .rowhl { fill: none; stroke: var(--ink); stroke-width: 1; }
  .nz { fill: var(--ink-2); transition: fill 0.3s; }
  .nz.remote { fill: var(--coral); }
  .side { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
  .nums { display: grid; gap: 12px; }
  .views.narrow .nums { grid-template-columns: repeat(3, 1fr); }
  .n { display: block; font-family: var(--display); font-size: 38px; line-height: 1; color: var(--ink); }
  .n.bad { color: var(--coral-ink); }
  .d { display: block; font-size: 14px; line-height: 1.35; color: var(--muted); margin-top: 3px; }
  .cmp { display: flex; flex-direction: column; gap: 6px; }
  .cr { display: grid; grid-template-columns: 54px 1fr 32px; gap: 10px; align-items: center; border: 0; background: none; padding: 2px 0; text-align: left; }
  .cl { font-size: 10px; }
  .ct { height: 9px; background: var(--line-soft); border-radius: 0 5px 5px 0; }
  .cb { display: block; height: 100%; background: #c9c2b4; border-radius: 0 5px 5px 0; transition: width 0.35s ease; }
  .cr.on .cb { background: var(--ink); }
  .cr.on .cl { color: var(--ink); }
  .cv { font-family: var(--mono); font-size: 12px; text-align: right; }
  @media (max-width: 480px) {
    .n { font-size: 30px; }
    .d { font-size: 12px; }
  }
</style>
