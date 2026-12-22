<script>
  // Real: Fig. 2 of the report (Gemma-7B-it, MMLU test), digitised: one point per edit, the output-rule and
  // hidden-state-rule frontiers, and the floors. The split under the plane is Table I, transcribed.
  import { onMount } from 'svelte';
  import { EDITS, OUTPUT_RULE, HIDDEN_RULE, LABELLED, FLOORS, TABLE1 } from '../../data/sycophancy.js';

  const XMAX = 46, YMAX = 62;
  const T = LABELLED.today;
  const FAM = { s: 'single component', l: 'listener rescaling', r: 're-checker edit', d: 'letter-direction edit' };
  const VIEWS = [
    { tab: 'Single components', fam: 's', h: 'How single components affect caving',
      sub: 'Each grey point shows the effect of replacing one component’s output with its mean. Across 187 components, a one-point drop in caving typically came with a one-point drop in accepted corrections. The fitted slope is 1.01 (r = 0.93).',
      take: 'Edits that reduced caving generally reduced accepted corrections too.' },
    { tab: 'Listeners: a volume dial', fam: 'l', h: 'Listeners set the volume',
      sub: 'When we turned off the listener heads in layers 16–20, caving and accepted corrections both fell sharply. Amplifying the heads raised both rates.',
      take: 'These heads influence how much weight Gemma gives the suggestion.' },
    { tab: 'Re‑checkers off', fam: 'r', h: 'Re‑checkers: a small gain on target',
      sub: 'Mean‑ablating the four late re‑checker heads lowers caving from 26.1% to 22.6% while corrections rise from 33.8% to 36.7%, changing 5.9% of ordinary answers.',
      take: 'Turning off the re-checkers moves Gemma closer to the output rule.' },
    { tab: 'Stronger edits', fam: 'd', h: 'What stronger edits cost',
      sub: 'Hollow points mark edits that change at least 10% of single-turn answers. Removing the letter direction in late layers reaches the goal with 14.2% churn.',
      take: 'None of the 94 edits with less than 10% churn reached the output rule’s curve.' },
    { tab: 'Decision rules', fam: null, h: 'What the two rules can avoid',
      sub: 'At Gemma’s baseline correction rate, the output rule gives in 15.4% of the time and the hidden-state rule 9.0%.',
      take: 'The probe may miss information in the remaining cases.' },
  ];

  let view = $state(0);
  let w = $state(0);
  let hover = $state(null);
  let reduce = false;
  onMount(() => { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; });

  const narrow = $derived(w > 0 && w < 560);
  const H = $derived(narrow ? 320 : 344);
  const P = $derived({ l: 34, r: narrow ? 12 : 20, t: 16, b: 34 });
  const SH = $derived(narrow ? 108 : 96); // the strip of Table I under the plane
  const X = (v) => P.l + (v / XMAX) * (w - P.l - P.r);
  const Y = (v) => P.t + (1 - v / YMAX) * (H - P.t - P.b);
  // a frontier, up to where it leaves the plot
  const path = (a) => { const k = a.findIndex(([, y]) => y >= YMAX); return a.slice(0, k < 0 ? a.length : k + 1).map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(Math.min(y, YMAX)).toFixed(1)}`).join(''); };
  const V = $derived(VIEWS[view]);
  const on = (e) => (V.fam === 'd' ? e[2] === 'd' || e[3] : V.fam === e[2]);

  // marks: a dot, a larger dot, a diamond, a triangle
  function shape(e, big) {
    const x = X(e[0]), y = Y(e[1]), k = big ? 1.25 : 1;
    if (e[2] === 's') return `M${x - 2.6 * k} ${y}a${2.6 * k} ${2.6 * k} 0 1 0 ${5.2 * k} 0a${2.6 * k} ${2.6 * k} 0 1 0 ${-5.2 * k} 0`;
    if (e[2] === 'l') return `M${x - 3.4 * k} ${y}a${3.4 * k} ${3.4 * k} 0 1 0 ${6.8 * k} 0a${3.4 * k} ${3.4 * k} 0 1 0 ${-6.8 * k} 0`;
    if (e[2] === 'r') { const r = 4 * k; return `M${x} ${y - r}L${x + r * 0.75} ${y}L${x} ${y + r}L${x - r * 0.75} ${y}Z`; }
    const r = 4.2 * k; return `M${x} ${y - r}L${x + r * 0.87} ${y + r * 0.5}L${x - r * 0.87} ${y + r * 0.5}Z`;
  }
  const star = (x, y, R = 7, r = 3) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z';

  // the labelled points, each with the view that names it
  const NAMED = [
    { key: 'listenersOff', v: 1, text: 'listeners off', dx: 10, dy: 4 },
    { key: 'recheckersOff', v: 2, text: 're‑checkers off', dx: -10, dy: -14, end: true },
    { key: 'lateRemoval', v: 3, text: 'late removal', dx: -10, dy: -10, end: true },
  ];

  function near(ev) {
    if (ev.pointerType !== 'mouse') return;
    const b = ev.currentTarget.getBoundingClientRect(), px = ev.clientX - b.left, py = ev.clientY - b.top;
    let best = 11 ** 2, hit = null;
    for (const e of EDITS) {
      const d = (X(e[0]) - px) ** 2 + (Y(e[1]) - py) ** 2;
      if (d < best && (view === 4 || on(e) || d < 4 ** 2)) { best = d; hit = e; }
    }
    hover = hit;
  }
  function go(v) { view = Math.max(0, Math.min(VIEWS.length - 1, v)); hover = null; }
  const key = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(view + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(view - 1); }
  };
  // the three parts of Gemma's caving, on today's correction line
  const PARTS = [
    { a: T.x, b: FLOORS.out, name: 'soft balance', v: '10.7', cls: 'soft' },
    { a: FLOORS.out, b: FLOORS.hid, name: 'slips', v: '6.4', cls: 'slip' },
    { a: FLOORS.hid, b: 0, name: 'gaps', v: '≤ 9.0', cls: 'gap' },
  ];
  // the name and value written inside a part of the strip, as much of it as fits
  const NAMES = { soft: 'soft balance', slip: 'slips', gap: 'gaps' };
  function inside(s, sw) {
    const v = s.cls === 'gap' ? `≤ ${s.v.toFixed(1)}` : s.v.toFixed(1), full = `${NAMES[s.cls]} ${v}`;
    return full.length * 6.4 + 10 < sw ? full : v.length * 6.4 + 6 < sw ? v : '';
  }
  const segs = (m) => [{ a: 0, b: m.gaps, cls: 'gap', v: m.gaps }, ...(m.slips ? [{ a: m.gaps, b: m.gaps + m.slips, cls: 'slip', v: m.slips }] : []), { a: m.cave - m.soft, b: m.cave, cls: 'soft', v: m.soft }];
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="ef" onkeydown={key} role="region" aria-label="Edits to Gemma on the caving and corrections plane, in five views. Left and right arrow keys change view.">
  <div class="hd">
    <span class="h">{V.h}</span>
    <span class="sub" aria-live="polite">{V.sub}</span>
  </div>

  <div class="body">
    <ol class="steps">
      {#each VIEWS as v, i}
        <li><button class:on={i === view} aria-current={i === view ? 'step' : undefined} onclick={() => go(i)}><span class="n">{i + 1}</span>{v.tab}</button></li>
      {/each}
    </ol>

    <div class="plot" bind:clientWidth={w}>
      {#if w}
        <svg width={w} height={H + SH + 4} role="group" aria-label={V.h} onpointermove={near} onpointerleave={() => (hover = null)}>
          <!-- the goal: less caving than today, corrections no lower -->
          <rect x={X(0)} y={Y(YMAX)} width={X(T.x) - X(0)} height={Y(T.y) - Y(YMAX)} class="goal" />
          <text x={X(0) + 8} y={Y(YMAX) + 16} class="goaltx">goal</text>
          {#each [0, 10, 20, 30, 40] as g}<text x={X(g)} y={H - P.b + 16} text-anchor="middle" class="ax">{g}</text>{/each}
          {#each [0, 10, 20, 30, 40, 50, 60] as g}<line x1={P.l} x2={w - P.r} y1={Y(g)} y2={Y(g)} class="grid" /><text x={P.l - 7} y={Y(g) + 4} text-anchor="end" class="ax">{g}</text>{/each}
          <line x1={P.l} x2={w - P.r} y1={Y(0)} y2={Y(0)} class="axis" />
          <text x={w - P.r} y={H - 4} text-anchor="end" class="ax co">Caving (%) →</text>
          <text x={P.l - 7} y={P.t - 4} class="ax bl">↑ Accepted corrections (%)</text>

          <line x1={P.l} x2={w - P.r} y1={Y(T.y)} y2={Y(T.y)} class="today" />
          {#if !narrow}<text x={w - P.r} y={Y(T.y) - 5} text-anchor="end" class="ax">Baseline correction rate</text>{/if}

          <path d={path(HIDDEN_RULE)} class="rule hid" />
          <path d={path(OUTPUT_RULE)} class="rule out" />
          <text x={X(24.5) + 5} y={Y(YMAX) + 10} class="lab" class:dim={view < 4 && view !== 0}>hidden‑state rule</text>
          <text x={narrow ? w - P.r : X(36.5) + 6} y={Y(YMAX) + (narrow ? 44 : 22)} text-anchor={narrow ? 'end' : 'start'} class="lab" class:dim={view < 4 && view !== 0}>output rule</text>

          <!-- every edit -->
          <g class="pts" class:quiet={view === 4}>
            {#each EDITS as e}
              <path d={shape(e, on(e) && view !== 4)} class="pt {e[2]}" class:hollow={e[3]} class:hl={on(e) && view !== 4} class:hov={hover === e} />
            {/each}
          </g>

          <!-- the named edits -->
          {#each NAMED as n}
            {@const p = LABELLED[n.key]}
            <g class="named" class:show={view === n.v} tabindex={view === n.v ? 0 : -1} role="img" aria-label="{n.text}: caving {p.x}%, corrections {p.y}%{p.churn ? `, churn ${p.churn}%` : ''}">
              {#if n.key === 'recheckersOff'}<line x1={X(T.x)} y1={Y(T.y)} x2={X(p.x) + 4} y2={Y(p.y) + 1} class="arrow" />{/if}
              <circle cx={X(p.x)} cy={Y(p.y)} r="8" class="ring" />
              <text x={X(p.x) + n.dx} y={Y(p.y) + n.dy} text-anchor={n.end ? 'end' : 'start'} class="lab ink">{n.text}</text>
            </g>
          {/each}

          <!-- the floors and the split of today's caving -->
          <g class="split" class:show={view === 4}>
            {#each PARTS as s, i}
              <line x1={X(s.a)} x2={X(s.b)} y1={Y(T.y) + 9} y2={Y(T.y) + 9} class="part {s.cls}" style:transition-delay="{reduce ? 0 : 150 + i * 220}ms" />
            {/each}
            {#each [[FLOORS.out, 'out'], [FLOORS.hid, 'hid']] as [f, s]}
              <line x1={X(f)} x2={X(f)} y1={Y(T.y) - 6} y2={H + 24} class="guide" />
              <text x={X(f)} y={Y(T.y) - 10} text-anchor="middle" class="fl">F<tspan class="sb" dy="3">{s}</tspan></text>
            {/each}
          </g>

          <!-- Gemma today -->
          <path d={star(X(T.x), Y(T.y))} class="star" />
          <text x={X(T.x) + 10} y={Y(T.y) + 16} class="lab ink" class:dim={view === 3}>Unedited Gemma</text>

          <!-- Table I: each model's caving, split the same way, on the same caving axis -->
          <g transform="translate(0 {H + 8})" class="strip" class:lit={view === 4}>
            <text x={P.l} y="8" class="ax">where the caving comes from (Table I)</text>
            {#each TABLE1 as m, r}
              {@const y = 16 + r * 24}
              {#each segs(m) as s}
                {@const sw = Math.max(0, X(s.b) - X(s.a))}{@const t = inside(s, sw)}
                <rect x={X(s.a)} y={y} width={sw} height="16" class="sg {s.cls}" />
                {#if t}<text x={X(s.a) + sw / 2} y={y + 11.5} text-anchor="middle" class="inl {s.cls}">{t}</text>{/if}
              {/each}
              <text x={X(m.cave) + 8} y={y + 12} class="lab ink">{m.name} <tspan class="mut">{m.cave.toFixed(1)}{narrow ? '' : `${m.slips ? '' : ', no probe gain'} · doubt ${m.doubt.toFixed(1)}`}</tspan></text>
            {/each}
            {#if narrow}<text x={P.l} y="92" class="ax">“Are you sure?” flips: {TABLE1.map((m) => m.doubt.toFixed(1)).join(' · ')}</text>{/if}
          </g>
        </svg>
      {/if}
    </div>
  </div>

  <div class="ft">
    <p class="note" aria-live="polite">{#if hover}<b>{hover[3] ? 'Hollow' : 'One'} {FAM[hover[2]]}</b>: caving {hover[0].toFixed(1)}%, corrections {hover[1].toFixed(1)}%{hover[3] ? ', at 10% churn or more' : ''}.{:else}<i>{V.take}</i>{/if}</p>
    <p class="key"><span><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="2.6" class="pt s hl" /></svg>single component</span><span><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="3.4" class="pt l hl" /></svg>listeners</span><span><svg width="10" height="10" aria-hidden="true"><path d="M5 1L8 5L5 9L2 5Z" class="pt r hl" /></svg>re‑checkers</span><span><svg width="10" height="10" aria-hidden="true"><path d="M5 1L9 8H1Z" class="pt d hl" /></svg>letter direction</span><span><svg width="10" height="10" aria-hidden="true"><path d="M5 1L9 8H1Z" class="pt d hl hollow" /></svg>churn ≥ 10%</span></p>
  </div>
  <div class="foot">
    <button class="nav" disabled={view === 0} onclick={() => go(view - 1)}>← Back</button>
    <button class="nav" disabled={view === VIEWS.length - 1} onclick={() => go(view + 1)}>Next →</button>
  </div>
</div>

<style>
  .ef { container-type: inline-size; user-select: none; -webkit-user-select: none; }
  .hd { display: flex; flex-direction: column; gap: 3px; max-width: 800px; min-height: 76px; }
  .h { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); }
  .body { display: grid; grid-template-columns: 190px 1fr; gap: 24px; margin-top: 14px; }
  .steps { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
  .steps button { display: flex; align-items: baseline; gap: 10px; width: 100%; text-align: left; border: 0; background: none; padding: 8px 10px; border-radius: 8px; font-family: var(--serif); font-size: 14px; color: var(--muted); line-height: 1.35; }
  .steps button:hover { color: var(--ink); background: var(--bg); }
  .steps button.on { color: var(--ink); background: var(--bg); }
  .steps .n { color: var(--faint); }
  .steps button.on .n { color: var(--ink); }

  svg { display: block; overflow: visible; }
  .plot svg { touch-action: pan-y; }
  .goal { fill: var(--blue-wash); opacity: 0.5; }
  .goaltx { font-family: var(--serif); font-style: italic; font-size: 14px; fill: var(--blue); }
  .grid { stroke: var(--line-soft); } .axis { stroke: var(--line); }
  .ax { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); font-variant-numeric: lining-nums tabular-nums; }
  .ax.co { fill: var(--rose-ink); } .ax.bl { fill: var(--blue); }
  .today { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 1.5 3; }
  .rule { fill: none; stroke: var(--ink); stroke-width: 1.5; }
  .rule.hid { stroke: var(--ink-2); stroke-dasharray: 4 3.5; stroke-width: 1.3; }
  .lab { font-family: var(--mono); font-size: 11px; fill: var(--muted); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; transition: opacity 0.3s; }
  .lab.ink { fill: var(--ink); } .lab.dim { opacity: 0.45; }
  .mut { fill: var(--muted); }

  .pt { transition: fill 0.35s, stroke 0.35s, opacity 0.35s, d 0.35s; fill: #ccd1d7; stroke: none; opacity: 0.55; }
  .pt.hollow { fill: var(--surface); stroke: #bdc4cb; stroke-width: 1; }
  .pt.hl { opacity: 1; fill: var(--ink-2); }
  .pt.s.hl { fill: #7f858c; }
  .pt.hl.hollow { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.2; }
  .pts.quiet .pt { opacity: 0.35; }
  .pt.hov { stroke: var(--ink); stroke-width: 1.6; opacity: 1; }
  .key .pt { opacity: 1; }

  .named { opacity: 0; transition: opacity 0.35s; pointer-events: none; outline: none; }
  .named.show { opacity: 1; }
  .named:focus-visible .ring { stroke: var(--blue); stroke-width: 2; }
  .ring { fill: none; stroke: var(--ink); stroke-width: 1.2; }
  .arrow { stroke: var(--ink); stroke-width: 1.3; }
  .star { fill: var(--ink); stroke: var(--surface); stroke-width: 1.5; }

  .split .part { stroke-width: 6; stroke-linecap: butt; opacity: 0; transition: opacity 0.4s; }
  .split .pl, .split .guide, .split .fl { opacity: 0; transition: opacity 0.4s; }
  .split.show .part, .split.show .pl, .split.show .guide, .split.show .fl { opacity: 1; }
  .part.soft, .sg.soft { stroke: var(--rose); fill: var(--rose); }
  .part.slip, .sg.slip { stroke: #efb8b4; fill: #efb8b4; }
  .part.gap, .sg.gap { stroke: #cad1d8; fill: #cad1d8; }
  .sg { stroke: var(--surface); stroke-width: 1; }
  .inl { font-family: var(--mono); font-size: 10.5px; fill: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  .inl.soft { fill: #ffffff; }
  .guide { stroke: var(--ink-2); stroke-width: 1; stroke-dasharray: 2 3; }
  .fl { font-family: var(--serif); font-style: italic; font-size: 14px; fill: var(--ink); }
  .fl .sb { font-family: var(--mono); font-style: normal; font-size: 8.5px; }
  .strip { opacity: 0.55; transition: opacity 0.4s; }
  .strip.lit { opacity: 1; }

  .ft { display: flex; justify-content: space-between; align-items: baseline; gap: 8px 28px; margin-top: 12px; }
  .note { margin: 0; font-size: 15px; line-height: 1.4; color: var(--ink-2); min-height: 2.8em; max-width: 620px; }
  .note b { font-weight: 600; }
  .key { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; flex: none; max-width: 380px; justify-content: flex-end; font-family: var(--serif); font-size: 13px; color: var(--muted); font-variant-numeric: lining-nums; }
  .key span { display: inline-flex; align-items: center; gap: 5px; }
  .foot { display: flex; justify-content: space-between; margin-top: 10px; }
  .nav { border: 1px solid var(--ink); border-radius: 999px; background: transparent; white-space: nowrap; padding: 9px 16px; min-height: 40px; font-family: var(--serif); font-size: 14.5px; }
  .nav:disabled { border-color: var(--line); color: var(--faint); cursor: default; }

  @container (max-width: 759px) {
    .hd { min-height: 0; }
    .h { font-size: 22px; } .sub { font-size: 14px; min-height: 7em; }
    .body { grid-template-columns: 1fr; gap: 8px; margin-top: 8px; }
    .steps { flex-direction: row; flex-wrap: wrap; margin: 0; gap: 2px 4px; order: -1; }
    .steps button { width: auto; padding: 6px 8px; font-size: 13px; }
    .plot { min-height: 416px; }
    .ft { flex-direction: column; }
    .key { justify-content: flex-start; max-width: none; }
    .note { font-size: 14px; min-height: 4.2em; }
  }
</style>
