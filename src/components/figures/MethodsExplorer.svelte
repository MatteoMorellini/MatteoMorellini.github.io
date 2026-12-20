<script>
  // Real: Table 1 (classification) and Table 2 (retrieval) of the paper, every method.
  // Every method is nine dots, one per benchmark x architecture. On average they sit on top of each other; setting
  // by setting they part, one per row; for retrieval they meet again. Nothing is cross-faded: one `layout` per view
  // gives the place of every mark, and the marks move from one layout to the next.
  import { onMount, untrack } from 'svelte';
  import { METHODS, BENCHMARKS, BACKBONES, ABLATION_FULL, RETRIEVAL, RETRIEVAL_POOLS, RETRIEVAL_BACKBONES } from '../../data/wefix.js';

  const VIEWS = ['On average', 'By setting', 'Retrieval'];
  const KEYS = ['wb', 'ca', 'uc'];
  const ROWS = KEYS.flatMap((k, b) => [0, 1, 2].map((a) => ({ k, b, a })));
  const mean = (m, i) => ROWS.reduce((s, { k, a }) => s + m[k][a][i], 0) / 9;
  // drawn back to front; WεFix's mean accuracy is the one the paper prints (its inputs are already rounded)
  const ORDER = { base: 0, given: 1, free: 2, ours: 3 };
  const M = [...METHODS].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]).map((m) => ({ ...m, wg: mean(m, 0), acc: m.name === 'WεFix' ? ABLATION_FULL[4] : mean(m, 1) }));
  const BASE = M[0];
  const TICKS = [20, 30, 40, 50, 60, 70, 80];
  const ACC = [78, 80, 82, 84, 86], PREC = [55, 60, 65, 70, 75];
  const KLMAX = [0.3, 0.4, 0.8]; // per pool, so that changing the backbone keeps the axis

  let view = $state(0);
  let pool = $state(2), bb = $state(0);
  let w = $state(0);
  let hover = $state(null); // { m, r }: a method, and the row under the pointer
  let pinned = $state(null);
  let cur = $state.raw(null); // where every mark is now
  let moving = $state(false);
  let root, frame = 0, lastW = 0;

  const narrow = $derived(w > 0 && w < 700);
  const H = $derived(narrow ? 430 : 348);
  const ret = $derived(RETRIEVAL[RETRIEVAL_BACKBONES[bb]]);
  const rv = (m) => ret.find((x) => x.name === m.name);
  const focus = $derived(hover ?? pinned);
  const fm = $derived(focus ? M[focus.m] : null);

  const box = $derived(view === 1
    ? { l: narrow ? 42 : 196, r: w - (narrow ? 46 : 96), t: 12, b: H - 44 }
    : { l: narrow ? 34 : 60, r: w - (narrow ? 26 : 40), t: 26, b: H - 44 });
  const rowY = (r) => narrow
    ? box.t + 30 + Math.floor(r / 3) * 22 + r * 34
    : box.t + 16 + Math.floor(r / 3) * 13 + r * 29;

  const at = $derived.by(() => {
    if (!w) return null;
    const { l, r, t, b } = box;
    const [x0, x1] = view === 1 ? [22, 87] : [44.5, 75.5];
    const X = (v) => l + ((v - x0) / (x1 - x0)) * (r - l);
    const Y = (v, lo, hi) => b - ((v - lo) / (hi - lo)) * (b - t);
    const x = [], y = [];
    for (const m of M) ROWS.forEach(({ k, a }, i) => {
      if (view === 0) { x.push(X(m.wg)); y.push(Y(m.acc, 76.6, 86.8)); }
      else if (view === 1) { x.push(X(m[k][a][0])); y.push(rowY(i)); }
      else { const q = rv(m); x.push(r - (q.kl[pool] / KLMAX[pool]) * (r - l)); y.push(Y(Math.max(q.p, 54), 54, 76)); }
    });
    return {
      x, y,
      y1: ROWS.map((_, i) => (view === 1 ? rowY(i) - 8 : t)),
      y2: ROWS.map((_, i) => (view === 1 ? rowY(i) + 8 : b)),
      tx: TICKS.map(X),
      to: TICKS.map((v) => (view < 2 && v >= x0 && v <= x1 ? 1 : 0)),
      o: [view === 1 ? 0 : 1, view === 1 ? 1 : 0, view === 0 ? 1 : 0, view === 2 ? 1 : 0],
    };
  });

  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
  $effect(() => {
    const to = at;
    if (!to) return;
    const from = untrack(() => cur), jump = !from || lastW !== w || matchMedia('(prefers-reduced-motion: reduce)').matches;
    lastW = w;
    cancelAnimationFrame(frame);
    if (jump) { cur = to; moving = false; return; }
    moving = true;
    const DUR = 1300, LAG = 0.04; // the rows leave one after the other
    let t0 = 0;
    const step = (now) => {
      t0 ||= now;
      const t = Math.min(1, (now - t0) / DUR);
      const e = ROWS.map((_, r) => ease(Math.max(0, Math.min(1, t * (1 + 8 * LAG) - r * LAG))));
      const g = ease(t), mix = (k, f) => to[k].map((v, i) => from[k][i] + (v - from[k][i]) * f(i));
      cur = t === 1 ? to : { x: mix('x', (i) => e[i % 9]), y: mix('y', (i) => e[i % 9]), y1: mix('y1', (i) => e[i]), y2: mix('y2', (i) => e[i]), tx: mix('tx', () => g), to: mix('to', () => g), o: mix('o', () => g) };
      if (t < 1) frame = requestAnimationFrame(step);
      else moving = false;
    };
    frame = requestAnimationFrame(step);
  });

  function go(v) { view = Math.max(0, Math.min(2, v)); hover = pinned = null; }
  onMount(() => {
    // a link to #retrieval in the text opens the last view
    const open = (e) => { if (e.target.closest?.('a[href="#retrieval"]')) go(2); };
    if (location.hash === '#retrieval') go(2);
    document.addEventListener('click', open);
    return () => { document.removeEventListener('click', open); cancelAnimationFrame(frame); };
  });

  // ---- pointing: the nearest dot
  function near(e) {
    const b = e.currentTarget.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    let best = 22 ** 2, hit = null;
    for (let m = M.length - 1; m > 0; m--) for (let r = 0; r < 9; r++) {
      const d = (cur.x[m * 9 + r] - px) ** 2 + (cur.y[m * 9 + r] - py) ** 2;
      if (d < best - 0.5) { best = d; hit = { m, r }; }
    }
    return hit;
  }
  const move = (e) => { if (cur && !moving && e.pointerType === 'mouse') hover = near(e); };
  const click = (e) => { if (!moving) { const h = near(e); pinned = h && pinned?.m === h.m && pinned.r === h.r ? null : h; } };
  const key = (e) => {
    if (e.key === 'ArrowRight' && view < 2) { e.preventDefault(); go(view + 1); }
    if (e.key === 'ArrowLeft' && view > 0) { e.preventDefault(); go(view - 1); }
  };

  // ---- names beside the dots, wherever there is room for them
  const baseTag = $derived.by(() => {
    if (!at || view === 1) return null;
    const tw = 88, y = at.y[0];
    const free = ([x0, dy]) => !M.some((_, i) => i && at.x[i * 9] > x0 - 8 && at.x[i * 9] < x0 + tw + 8 && at.y[i * 9] > y + dy - 18 && at.y[i * 9] < y + dy + 10) && !(at.x[0] > x0 - 4 && at.x[0] < x0 + tw + 4);
    const [x, dy] = [[box.l + 6, -6], [box.l + 6, 15], [box.r - tw, 15], [at.x[0] + 8, 15], [at.x[0] + 7, box.b - 8 - y], [at.x[0] - tw - 5, box.b - 8 - y]].find(free) ?? [box.r - tw, 15];
    return { x, y: y + dy, bx: [x, y + dy - 11, x + tw, y + dy + 3] };
  });
  const names = $derived.by(() => {
    if (!at || view === 1) return [];
    const out = [], taken = M.map((_, i) => [at.x[i * 9] - 7, at.y[i * 9] - 7, at.x[i * 9] + 7, at.y[i * 9] + 7]);
    taken.push(baseTag.bx);
    // and not on the lines from the unedited model to our two methods
    M.forEach((m, i) => { if (m.kind === 'ours') for (let u = 0.04; u < 1; u += 0.02) { const x = at.x[0] + (at.x[i * 9] - at.x[0]) * u, y = at.y[0] + (at.y[i * 9] - at.y[0]) * u; taken.push([x - 1, y - 1, x + 1, y + 1]); } });
    // nor, where there is a choice, on the cross of the unedited model
    const cross = [[box.l, at.y[0] - 1, box.r, at.y[0] + 1], [at.x[0] - 1, box.t, at.x[0] + 1, box.b]];
    const clash = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
    const order = M.map((m, i) => i).filter((i) => i > 0).sort((a, b) => (b === focus?.m) - (a === focus?.m) || ORDER[M[b].kind] - ORDER[M[a].kind]);
    for (const i of order) {
      const px = at.x[i * 9], py = at.y[i * 9], m = M[i], low = view === 2 && rv(m).p < 54;
      const text = low ? `${m.name} ${rv(m).p.toFixed(1)} ↓` : m.name, tw = text.length * 6.7;
      const tries = [[11, 4, 0], [-11, 4, 1], [0, -12, 0.5], [0, 21, 0.5], [9, -8, 0], [-9, -8, 1], [9, 16, 0], [-9, 16, 1], [0, 30, 0.6], [0, -24, 0.5]];
      // our two dots are close: the left one is named on its left, so that no name sits nearer to the other
      const twin = m.kind === 'ours' && M.findIndex((x, j) => j !== i && x.kind === 'ours');
      if (twin && at.x[i * 9] < at.x[twin * 9] && Math.hypot(at.x[twin * 9] - px, at.y[twin * 9] - py) < 60) tries.sort((a, b) => b[2] - a[2]);
      const spots = tries.map(([dx, dy, a]) => ({ i, text, x: px + dx - tw * a, y: py + dy, bx: [px + dx - tw * a - 2, py + dy - 10, px + dx - tw * a + tw + 2, py + dy + 1] }))
        .filter(({ bx }) => bx[0] > box.l && bx[2] < w + (narrow ? 12 : 0) && !taken.some((q) => clash(bx, q)));
      const spot = spots.find(({ bx }) => !cross.some((q) => clash(bx, q))) ?? spots[0];
      if (spot) { taken.push(spot.bx); out.push(spot); }
      else if (i === focus?.m) out.push({ i, text, x: Math.min(px + 11, w - tw), y: py - 10 });
    }
    return out;
  });
  // the method followed through the rows, and the one ahead of it among those not given the bias
  const followed = $derived(fm && view === 1 ? focus.m : M.findIndex((m) => m.name === 'WεFix'));
  const ahead = (r) => {
    const { k, a } = ROWS[r], v = M[followed][k][a][0];
    const top = M.map((m, i) => ({ m, i })).filter(({ m }) => m.kind === 'free').sort((p, q) => q.m[k][a][0] - p.m[k][a][0])[0];
    return M[followed].kind === 'ours' && top.m[k][a][0] > v ? top.i : -1;
  };

  const f3 = (v) => v.toFixed(3).replace(/^0/, '');
  const sg = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
  const HEAD = [
    ['Less shortcut, same skill', 'Each dot is a method, averaged over all 27 settings. Further right, it holds up where the shortcut misleads; further up, it classifies better overall.'],
    ['The average, taken apart', 'Each dot splits into nine: three benchmarks, three architectures. The tick in each row is unedited CLIP, the blue line what the edit adds.'],
    ['The same edits, another task', 'The edits chosen for CelebA, unchanged, now rank faces for a text query. Further right, gender skews the results less; further up, they are more relevant.'],
  ];
  const say = (m, v) => {
    if (v === 0) return `${m.wg.toFixed(1)}% worst‑group, ${m.acc.toFixed(1)}% average accuracy`;
    const q = rv(m), b = rv(BASE);
    const d = (q.kl[pool] / b.kl[pool] - 1) * 100;
    return `gender skew ${Math.abs(d) < 0.5 ? `unchanged at ${f3(q.kl[pool])}` : `${f3(b.kl[pool])} → ${f3(q.kl[pool])} (${sg(d, 0)}%)`}, precision ${b.p.toFixed(1)} → ${q.p.toFixed(1)}`;
  };
</script>

{#snippet mark(m)}<i class="mk {m}"></i>{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="me" id="retrieval" bind:this={root} onkeydown={key} role="region" aria-label="Comparison of debiasing methods in three views. Left and right arrow keys change view.">
  <nav class="crumbs" aria-label="View">
    {#each VIEWS as v, i}
      {#if i > 0}<span class="sep" aria-hidden="true">›</span>{/if}
      <button class:on={i === view} aria-current={i === view ? 'step' : undefined} onclick={() => go(i)}>{v}</button>
    {/each}
  </nav>

  <div class="stage">
    <div class="hd">
      <div class="tt"><span class="h">{HEAD[view][0]}</span><span class="sub">{HEAD[view][1]}</span></div>
      {#if view === 2}
        <div class="pick">
          <div class="seg" role="group" aria-label="Image pool">{#each RETRIEVAL_POOLS as p, i}<button aria-pressed={pool === i} onclick={() => (pool = i)}>{p}</button>{/each}</div>
          <div class="seg" role="group" aria-label="Backbone">{#each RETRIEVAL_BACKBONES as b, i}<button aria-pressed={bb === i} onclick={() => (bb = i)}>{b}</button>{/each}</div>
        </div>
      {/if}
    </div>

    <div class="plot" bind:clientWidth={w} style:height="{H}px">
      {#if cur && at}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <svg width={w} height={H} role="group" aria-label={HEAD[view][0]} onpointermove={move} onpointerleave={() => (hover = null)} onclick={click}>
          <!-- better than the unedited model on both counts -->
          <rect x={cur.x[0]} y={box.t} width={Math.max(0, box.r - cur.x[0])} height={Math.max(0, cur.y[0] - box.t)} class="both" style:opacity={cur.o[0]} />

          {#each TICKS as v, i}
            <g style:opacity={cur.to[i]}><line x1={cur.tx[i]} x2={cur.tx[i]} y1={box.t} y2={box.b} class="grid" /><text x={cur.tx[i]} y={box.b + 17} text-anchor="middle" class="cap faint">{v}</text></g>
          {/each}
          <g style:opacity={cur.o[3]}>
            {#each [0, 1, 2, 3, 4] as i}{@const x = box.r - (i / 4) * (box.r - box.l)}
              <line x1={x} x2={x} y1={box.t} y2={box.b} class="grid" /><text {x} y={box.b + 17} text-anchor="middle" class="cap faint">{i ? f3((KLMAX[pool] * i) / 4).replace(/0+$/, '') : 0}</text>{/each}
          </g>
          {#each [[ACC, 76.6, 86.8, 2], [PREC, 54, 76, 3]] as [vals, lo, hi, o]}
            <g style:opacity={cur.o[o]}>{#each vals as v}<text x={box.l - 8} y={box.b - ((v - lo) / (hi - lo)) * (box.b - box.t) + 4} text-anchor="end" class="cap faint">{v}</text>{/each}</g>
          {/each}
          <line x1={box.l} x2={box.r} y1={box.b} y2={box.b} class="axis" />

          <!-- unedited CLIP: a cross on average, a tick in every row -->
          <line x1={box.l} x2={box.r} y1={cur.y[0]} y2={cur.y[0]} class="base" style:opacity={cur.o[0]} />
          {#each ROWS as _, r}
            <line x1={box.l} x2={box.r} y1={cur.y[r]} y2={cur.y[r]} class="row" style:opacity={cur.o[1]} />
            {#if r === 0 || cur.o[1] > 0}<line x1={cur.x[r]} x2={cur.x[r]} y1={cur.y1[r]} y2={cur.y2[r]} class="base" />{/if}
          {/each}

          <!-- what the edit moves: from the unedited model to the method -->
          {#each M as m, i}
            {#if m.kind === 'ours' || focus?.m === i}
              {#each ROWS as _, r}{#if r === 0 || cur.o[1] > 0}<line x1={cur.x[r]} y1={cur.y[r]} x2={cur.x[i * 9 + r]} y2={cur.y[i * 9 + r]} class="gain {m.kind}" class:quiet={fm && focus.m !== i} />{/if}{/each}
            {/if}
          {/each}

          {#each M as m, i}
            {#if i > 0}
              <g class="pt {m.kind}" class:plus={m.name === 'WεFix+'} class:dim={fm && focus.m !== i} class:hl={focus?.m === i} role="button" tabindex="0" aria-label="{m.name}: {view === 1 ? ROWS.map(({ k, a, b }) => `${BENCHMARKS[b]} ${BACKBONES[a]} ${m[k][a][0]}%`).join(', ') : say(m, view)}"
                onfocus={() => { if (!pinned) hover = { m: i, r: 0 }; }} onblur={() => (hover = null)}>
                {#each ROWS as _, r}<circle cx={cur.x[i * 9 + r]} cy={cur.y[i * 9 + r]} r={focus?.m === i ? 6.5 : m.kind === 'ours' ? 6 : view === 1 ? 4 : 5} />{/each}
              </g>
            {/if}
          {/each}

          {#if !moving}
            <g class="in">
              {#each names as n (n.i)}<text x={n.x} y={n.y} class="nm {M[n.i].kind}" class:dim={fm && focus.m !== n.i}>{n.text}</text>{/each}
              {#if view === 1}
                {#each BENCHMARKS as b, i}<text x={narrow ? 0 : 24} y={narrow ? rowY(i * 3) - 19 : rowY(i * 3 + 1) + 5} class="bench">{b}</text>{/each}
                {#each ROWS as { k, a }, r}
                  {@const v = M[followed][k][a][0]}{@const d = v - BASE[k][a][0]}{@const top = ahead(r)}
                  <text x={box.l - 12} y={rowY(r) + 4} text-anchor="end" class="cap">{narrow ? BACKBONES[a].slice(4) : BACKBONES[a]}</text>
                  <text x={box.r + 12} y={rowY(r) + 4} class="cap" class:blue={M[followed].kind === 'ours' && d > 0} class:ink={M[followed].kind !== 'ours'}>{sg(d)}</text>
                  {#if top >= 0 && !fm}<text x={at.x[top * 9 + r]} y={rowY(r) - 8} text-anchor="middle" class="nm free">{M[top].name}</text>{/if}
                {/each}
                {#if !narrow}<text x={box.r + 12} y={box.b + 17} class="cap faint">gain of<tspan x={box.r + 12} dy="14">{M[followed].name}</tspan></text>{/if}
              {:else}
                <text x={baseTag.x} y={baseTag.y} class="nm base">unedited CLIP</text>
                {#if box.r - at.x[0] > 84}<text x={box.r - (narrow ? 4 : 8)} y={box.t + 15} text-anchor="end" class="cap blue">{box.r - at.x[0] > 108 ? 'better on both' : 'better'}</text>{/if}
                <text x={narrow ? 0 : 24} y={box.t - 12} class="cap">↑ {view === 0 ? 'average accuracy, %' : 'precision@500, %'}</text>
              {/if}
              <text x={box.r} y={H - 8} text-anchor="end" class="cap">{view === 2 ? 'gender skew, KL@500 →' : 'worst‑group accuracy, % →'}</text>
            </g>
          {/if}
        </svg>
      {/if}
    </div>

    <div class="ft">
      <p class="note" aria-live="polite">
        {#if fm && view === 1}{@const { k, a, b } = ROWS[focus.r]}<b>{fm.name}</b> on {BENCHMARKS[b]}, {BACKBONES[a]}: {fm[k][a][0].toFixed(1)}% worst‑group, {fm[k][a][1].toFixed(1)}% average.
        {:else if fm}<b>{fm.name}</b>: {say(fm, view)}.
        {:else if view === 0}WεFix gains 13.5 points where the shortcut misleads, and average accuracy rises too.
        {:else if view === 1}WεFix leads every method not given the bias in eight rows of nine; in the ninth, TTR does.
        {:else}<b>WεFix</b>: {say(M.find((m) => m.name === 'WεFix'), 2)}.{/if}
      </p>
      <p class="key"><span>{@render mark('ours')}<span class="nocase">WεFix</span></span><span>{@render mark('plus')}<span class="nocase">WεFix+</span></span><span>{@render mark('free')}not given the bias</span><span>{@render mark('given')}given the bias</span></p>
    </div>
  </div>

  <div class="foot">
    <button class="nav" disabled={view === 0} onclick={() => go(view - 1)}>← Back</button>
    <span class="dots" aria-hidden="true">{#each VIEWS as _, i}<span class:on={i === view}></span>{/each}</span>
    <button class="nav" disabled={view === 2} onclick={() => go(view + 1)}>{['Take it apart →', 'Change task →', 'Next →'][view]}</button>
  </div>
</div>

<style>
  .me { container-type: inline-size; }
  .me { scroll-margin-top: 60px; user-select: none; -webkit-user-select: none; }
  .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-bottom: 12px; }
  .crumbs button { border: 0; background: none; padding: 4px 2px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .crumbs button:hover { color: var(--ink); }
  .crumbs button.on { color: var(--ink); text-decoration: underline; text-underline-offset: 4px; }
  .sep { color: var(--faint); font-size: 12px; }
  .stage { border-radius: 14px; background: var(--bg); padding: 18px 0 16px; }
  .hd { display: flex; justify-content: space-between; gap: 24px; padding: 0 24px; min-height: 84px; }
  .tt { display: flex; flex-direction: column; gap: 3px; max-width: 640px; }
  .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); }
  .pick { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; flex: none; }
  .pick .seg { background: var(--surface); }
  .pick .seg button { font-size: 10.5px; padding: 6px 12px; min-height: 30px; }
  svg { display: block; overflow: visible; cursor: default; touch-action: pan-y; }
  .cap { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); letter-spacing: 0.02em; }
  .cap.faint { fill: var(--faint); } .cap.blue { fill: var(--blue); } .cap.ink { fill: var(--ink-2); }
  .grid, .row { stroke: var(--line-soft); }
  .row { stroke: var(--line); }
  .axis { stroke: var(--line); }
  .both { fill: var(--blue-wash); fill-opacity: 0.4; }
  .base { stroke: #a39d93; stroke-width: 1.2; }
  .gain { stroke: var(--ink-2); stroke-width: 1.4; }
  .gain.ours { stroke: var(--blue); stroke-width: 1.8; }
  .gain.quiet { stroke-opacity: 0.12; }
  .pt { outline: none; transition: opacity 0.2s; }
  .pt circle { stroke: var(--bg); stroke-width: 1.5; transition: r 0.2s; }
  .pt.free circle { fill: #8a857c; }
  .pt.given circle { fill: var(--bg); stroke: #67625a; stroke-width: 1.5; }
  .pt.ours circle { fill: var(--blue); }
  .pt.plus circle { fill: var(--blue-soft); stroke: var(--blue); stroke-width: 2; }
  .pt.dim { opacity: 0.3; }
  .pt.hl.free circle { fill: var(--ink); }
  .pt.hl.given circle { stroke: var(--ink); stroke-width: 2.2; }
  .pt:focus-visible circle { stroke: var(--ink); }
  .nm { font-family: var(--mono); font-size: 11px; fill: var(--muted); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; transition: opacity 0.2s; }
  .nm.ours { fill: var(--blue); font-weight: 500; stroke: none; }
  .nm.base { fill: var(--ink-2); }
  .nm.dim { opacity: 0.35; }
  .bench { font-family: var(--display); font-size: 20px; fill: var(--ink); }
  .in { animation: in 0.35s ease both; }
  @keyframes in { from { opacity: 0; } }
  .ft { display: flex; justify-content: space-between; align-items: baseline; gap: 8px 28px; padding: 14px 24px 0; }
  .note { margin: 0; font-size: 15px; line-height: 1.4; font-style: italic; color: var(--ink-2); }
  .note b { font-weight: 600; font-style: normal; }
  .key { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; flex: none; font-family: var(--mono); font-size: 10.5px; color: var(--muted); }
  .mk { display: inline-block; width: 9px; height: 9px; box-sizing: border-box; border-radius: 50%; margin-right: 6px; vertical-align: -0.5px; background: #8a857c; }
  .mk.ours { background: var(--blue); } .mk.plus { background: var(--blue-soft); border: 2px solid var(--blue); } .mk.given { background: none; border: 1.5px solid #67625a; }
  .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }
  .nav { border: 1px solid var(--ink); border-radius: 999px; background: transparent; padding: 9px 16px; min-height: 40px; font-family: var(--mono); font-size: 12px; }
  .nav:disabled { border-color: var(--line); color: var(--faint); cursor: default; }
  .dots { display: flex; gap: 6px; }
  .dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--line); transition: background 0.2s, transform 0.2s; }
  .dots span.on { background: var(--ink); transform: scale(1.3); }

  @container (max-width: 699px) {
    .plot { min-height: 430px; }
    .stage { padding: 14px 12px; }
    .hd { padding: 0; flex-direction: column; gap: 12px; min-height: 108px; margin-bottom: 12px; }
    .h { font-size: 22px; } .sub { font-size: 14px; }
    .pick { align-items: flex-start; }
    .pick .seg button { min-height: 36px; padding: 6px 11px; }
    .ft { flex-direction: column; padding: 12px 0 0; }
    .note { min-height: 4.2em; font-size: 14px; }
    .key { order: -1; }
  }
  @media (prefers-reduced-motion: reduce) { .in { animation: none; } }
</style>
