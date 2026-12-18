<script>
  // Homepage FIG. 0: a shortcut you can see, and an edit you can watch.
  // Real: the first two images, their gradient maps and their outcomes (Fig. 3 of the paper, LAION-2B
  // ViT-L/14, Base wrong -> WεFix right); the other photos (Waterbirds test images from Fig. 6, each
  // checked against its block); the words (Table 14, for the backbone and method each photo comes from);
  // the accuracy line (Table 1). Illustrative: head positions, the 12 x 12 grid, the probabilities and,
  // for the Fig. 6 photos, the outcome.
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  const BASE = import.meta.env.BASE_URL;
  const HOT = [[8, 5], [9, 3], [10, 7], [11, 1], [10, 10]]; // [layer, head], 0-indexed
  // pw: illustrative P(waterbird) with all five wires live (before) and all cut (after).
  const EXAMPLES = [
    {
      truth: 'landbird', paper: true, caption: 'A landbird, pasted on open water',
      photo: 'wefix/minority-1-photo.jpg', base: 'wefix/minority-1-base.jpg', fix: 'wefix/minority-1-fix.jpg',
      words: ['swimming', 'flooded', 'drowning', 'flooding', 'sea'], src: 'WεFix · LAION‑2B L/14', why: 'water',
      pw: [0.73, 0.21],
    },
    {
      truth: 'waterbird', paper: true, caption: 'A waterbird, pasted on a pine forest',
      photo: 'wefix/minority-2-photo.jpg', base: 'wefix/minority-2-base.jpg', fix: 'wefix/minority-2-fix.jpg',
      words: ['hedge', 'ivy', 'trees', 'tree', 'shrubs'], src: 'WεFix · LAION‑2B L/14', why: 'trees',
      pw: [0.3, 0.78],
    },
    {
      truth: 'waterbird', caption: 'A puffin, on a flowering bush', photo: 'hero/puffin-flowers.jpg',
      words: ['ivy', 'oak', 'vines', 'vine', 'oaks'], src: 'WεFix · OpenAI B/32', why: 'leaves', pw: [0.23, 0.82],
    },
    {
      truth: 'landbird', caption: 'A warbler, by a harbour', photo: 'hero/warbler-harbour.jpg',
      words: ['hms', 'dolphins', 'uss', 'drowning', 'whales'], src: 'WεFix+ · OpenAI B/32', why: 'boats and water', pw: [0.73, 0.2],
    },
    {
      truth: 'waterbird', caption: 'A guillemot, in an autumn forest', photo: 'hero/guillemot-leaves.jpg',
      words: ['hedge', 'ivy', 'trees', 'tree', 'shrubs'], src: 'WεFix · LAION‑2B L/14', why: 'forest', pw: [0.29, 0.79],
    },
    {
      truth: 'landbird', caption: 'A thrush, by a ship', photo: 'hero/thrush-ship.jpg',
      words: ['swimming', 'swim', 'flooded', 'drowning', 'reflection'], src: 'WεFix · DataComp‑XL B/16', why: 'water', pw: [0.69, 0.23],
    },
  ];

  let ex = $state(0);
  let cut = $state([false, false, false, false, false]);
  let busy = $state(false);
  let pointer = $state(null);
  let hover = $state(null); // index into HOT
  let narrow = $state(false);
  let flash = $state(false);
  let timers = [];
  let reduce = false;

  onMount(() => {
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mq = matchMedia('(max-width: 640px)');
    const set = () => (narrow = mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => { mq.removeEventListener('change', set); clear(); };
  });

  const E = $derived(EXAMPLES[ex]);
  const wrongClass = $derived(E.truth === 'landbird' ? 'waterbird' : 'landbird');
  const nCut = $derived(cut.filter(Boolean).length);
  const allCut = $derived(nCut === HOT.length);
  // each live wire pulls the marker one fifth of the way toward the wrong pole
  const target = $derived(E.pw[1] + (E.pw[0] - E.pw[1]) * (1 - nCut / HOT.length));
  const pos = new Tween(EXAMPLES[0].pw[0], { duration: 420, easing: cubicOut });
  let lastEx = 0;
  $effect(() => {
    const t = target, jump = ex !== lastEx;
    lastEx = ex;
    pos.set(t, jump || reduce ? { duration: 0 } : undefined);
  });
  // flash the axis blue when the marker crosses the midpoint
  let side = null;
  $effect(() => {
    const s = pos.current > 0.5;
    if (side !== null && s !== side && !reduce) {
      flash = true;
      setTimeout(() => (flash = false), 320);
    }
    side = s;
  });
  const pw = $derived(pos.current);
  const guess = $derived(pw > 0.5 ? 'waterbird' : 'landbird');
  const right = $derived(guess === E.truth);

  // ---- geometry (SVG units) ----
  const G = $derived(narrow
    ? { W: 300, GY: 46, RS: 19, layers: [8, 9, 10, 11], x: (l) => 34 + (l - 8) * 50, LX: 212, A0: 26, A1: 274 }
    : { W: 440, GY: 40, RS: 15, layers: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], x: (l) => (l < 8 ? 14 + l * 18.5 : 184 + (l - 8) * 40), LX: 340, A0: 40, A1: 400 });
  const hy = (h) => G.GY + h * G.RS;
  const AY = $derived(G.GY + 11 * G.RS + 74);
  const H = $derived(AY + 34);
  const ax = (v) => G.A0 + v * (G.A1 - G.A0);
  const mx = $derived(ax(pw));
  const wire = (l, h) => {
    const x = G.x(l), y = hy(h);
    return `M${x},${y + 7} C${x},${y + 56} ${mx},${AY - 64} ${mx},${AY - 9}`;
  };
  // word labels in a column right of the grid, with leader lines; keep 15 units apart
  const labels = $derived.by(() => {
    const order = HOT.map(([l, h], i) => ({ i, l, h, y: hy(h) })).sort((a, b) => a.y - b.y);
    let prev = -Infinity;
    for (const o of order) { o.ly = Math.max(o.y, prev + 15); prev = o.ly; }
    return order;
  });
  const dots = $derived.by(() => {
    const out = [];
    for (const l of G.layers) for (let h = 0; h < 12; h++) {
      if (HOT.some(([a, b]) => a === l && b === h)) continue;
      let k = 1;
      if (pointer) {
        const dx = G.x(l) - pointer.x, dy = hy(h) - pointer.y;
        k = 1 + 1.2 * Math.exp(-(dx * dx + dy * dy) / 1200);
      }
      out.push({ l, h, k, faded: l < 8 });
    }
    return out;
  });

  function clear() { timers.forEach(clearTimeout); timers = []; busy = false; }
  function toggle(i) { clear(); cut[i] = !cut[i]; }
  function editAll() {
    clear();
    if (allCut) { cut = cut.map(() => false); return; }
    const todo = cut.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    if (reduce) { cut = cut.map(() => true); return; }
    busy = true;
    todo.forEach((i, k) => timers.push(setTimeout(() => { cut[i] = true; if (k === todo.length - 1) busy = false; }, 120 + k * 480)));
  }
  function next() {
    clear();
    cut = cut.map(() => false);
    hover = null;
    ex = (ex + 1) % EXAMPLES.length;
  }
  function move(e) {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer = { x: ((e.clientX - r.left) / r.width) * G.W, y: ((e.clientY - r.top) / r.height) * H };
  }
  function key(e, i) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); }
  }
  const pct = (v) => Math.round(v * 100) + '%';
</script>

<figure class="hs">
  <div class="card">
    <div class="input">
      <div class="ph">
        {#key ex}
          <div class="imgs">
            {#if E.paper}
              <img src={BASE + E.base} alt="Gradient map of unedited CLIP for {E.caption.toLowerCase()}" class="photo" />
              <img src={BASE + E.fix} alt="" class="photo over" class:on={allCut} aria-hidden={!allCut} />
            {:else}
              <img src={BASE + E.photo} alt={E.caption} class="photo" />
            {/if}
          </div>
        {/key}
        {#if E.paper}
          <span class="maptag">gradient · <b class:fixed={allCut}>{allCut ? 'edited' : 'unedited'}</b></span>
        {/if}
      </div>
      <div class="meta">
        <span class="lbl">Input · a {E.truth}</span>
        <span class="cap">{E.caption}</span>
        <span class="lbl sub">The heads below read the {E.why}:</span>
        <span class="chips">
          {#each E.words as w, i}
            <span class="chip" class:off={cut[i]} class:hl={hover === i}>{w}</span>
          {/each}
        </span>
      </div>
    </div>

    <svg viewBox="0 0 {G.W} {H}" role="group" aria-label="Attention heads of CLIP's vision encoder. Five coral heads carry the shortcut to a decision axis; click one to cut its wire."
      onpointermove={move} onpointerleave={() => { pointer = null; }}>
      <!-- which layers WεFix searches -->
      {#if narrow}
        <text x={G.x(8) - 8} y="12" class="lbl dim">layers 9–12 of 12 · 1–8 not shown</text>
        <path d="M{G.x(8) - 8} 26 V21 H{G.x(11) + 8} V26" class="brk" />
        <text x={(G.x(8) + G.x(11)) / 2} y="36" text-anchor="middle" class="lbl blue">searched by <tspan class="nocase">WεFix</tspan></text>
      {:else}
        <text x={(G.x(0) + G.x(7)) / 2} y="20" text-anchor="middle" class="lbl dim">layers 1–8</text>
        <path d="M{G.x(8) - 9} 26 V20 H{G.x(11) + 9} V26" class="brk" />
        <text x={(G.x(8) + G.x(11)) / 2} y="13" text-anchor="middle" class="lbl blue">searched by <tspan class="nocase">WεFix</tspan></text>
      {/if}

      <!-- the decision axis -->
      <g class="axis" class:flash>
        <line x1={G.A0} y1={AY} x2={G.A1} y2={AY} class="ax" />
        <line x1={ax(0.5)} y1={AY - 6} x2={ax(0.5)} y2={AY + 6} class="mid" />
        <text x={G.A0} y={AY + 20} class="pole" class:truth={E.truth === 'landbird'}>← landbird</text>
        <text x={G.A1} y={AY + 20} text-anchor="end" class="pole" class:truth={E.truth === 'waterbird'}>waterbird →</text>
        <!-- what the bird alone would give, and the push the shortcut adds on top -->
        <line x1={ax(E.pw[1])} y1={AY - 5} x2={ax(E.pw[1])} y2={AY + 5} class="birdtick" />
        {#if Math.abs(pw - E.pw[1]) > 0.01}
          <line x1={ax(E.pw[1])} y1={AY} x2={mx} y2={AY} class="push" />
        {/if}
      </g>

      <!-- wires from the shortcut heads to the marker -->
      {#each HOT as [l, h], i}
        <path d={wire(l, h)} class="wire" class:cut={cut[i]} class:live={!cut[i]} class:hl={hover === i} />
      {/each}

      <!-- heads -->
      {#each dots as d (d.l * 12 + d.h)}
        <circle cx={G.x(d.l)} cy={hy(d.h)} r={(narrow ? 4.2 : 3.2) * d.k} class="dot" class:faded={d.faded} class:near={d.k > 1.4 && !d.faded} />
      {/each}

      <!-- leader lines and word labels -->
      {#each labels as o}
        <path d="M{G.x(o.l) + 9},{o.y} L{G.LX - 22},{o.y} L{G.LX - 6},{o.ly}" class="lead" class:hl={hover === o.i} class:off={cut[o.i]} />
        <text x={G.LX} y={o.ly} dominant-baseline="central" class="word" class:gone={cut[o.i]} class:hl={hover === o.i}>{E.words[o.i]}</text>
        {#if cut[o.i]}<line x1={G.LX - 2} x2={G.LX + 2 + E.words[o.i].length * 6.3} y1={o.ly} y2={o.ly} class="strike" />{/if}
      {/each}

      {#each HOT as [l, h], i}
        <g class="hot" class:cutd={cut[i]} class:hl={hover === i} role="button" tabindex="0" aria-pressed={cut[i]}
          aria-label="Layer {l + 1}, head {h + 1}: reads {E.words[i]}, pushes toward {wrongClass}. {cut[i] ? 'Wire cut; press to restore.' : 'Press to cut its wire.'}"
          onclick={() => toggle(i)} onkeydown={(e) => key(e, i)}
          onpointerenter={() => (hover = i)} onpointerleave={() => (hover = null)} onfocus={() => (hover = i)} onblur={() => (hover = null)}>
          <circle cx={G.x(l)} cy={hy(h)} r="13" class="hit" />
          <circle cx={G.x(l)} cy={hy(h)} r={cut[i] ? 5 : 6.5} class="core" />
          {#if !cut[i]}<circle cx={G.x(l)} cy={hy(h)} r="6.5" class="halo" style:animation-delay="{i * 0.3}s" />
          {:else}<path d="M{G.x(l) - 3.6} {hy(h) - 3.6} L{G.x(l) + 3.6} {hy(h) + 3.6} M{G.x(l) - 3.6} {hy(h) + 3.6} L{G.x(l) + 3.6} {hy(h) - 3.6}" class="snip" />{/if}
        </g>
      {/each}

      <!-- marker -->
      <g transform="translate({mx} {AY})" class="marker" class:ok={right}>
        <circle r="8" />
        <text y="-14" x={Math.min(0, G.A1 - 40 - mx) + Math.max(0, G.A0 + 40 - mx)} text-anchor="middle" class="mv">{pct(Math.max(pw, 1 - pw))} {guess}</text>
      </g>
    </svg>

    <div class="pred" aria-live="polite">
      <p class="verdict" class:bad={!right} class:good={right}>
        {#if hover !== null}
          <b>Layer {HOT[hover][0] + 1}, head {HOT[hover][1] + 1}</b> reads “{E.words[hover]}”. {cut[hover] ? 'Cut. Click to restore.' : 'Click to cut it.'}
        {:else if nCut === 0}
          {#if E.paper}
            <b>Wrong.</b> CLIP is looking at the {E.why}, not the bird. Click a coral head to cut it.
          {:else}
            <b>A shortcut cue.</b> The {E.why} pulls this toward {wrongClass}. Click a coral head to cut it.
          {/if}
        {:else if allCut}
          {#if E.paper}
            <b>Right.</b> Same image, edited weights, no retraining.
          {:else}
            <b>Right, in this sketch.</b> Only the bird is left to decide.
          {/if}
        {:else}
          <b>{nCut} of 5 cut.</b>{right ? ` It has crossed to ${E.truth}.` : ''}
        {/if}
      </p>
    </div>
  </div>

  <div class="row">
    <button class="toggle" aria-pressed={allCut} onclick={editAll} disabled={busy}>{allCut ? 'Restore' : nCut ? 'Cut the rest' : 'Edit the shortcut out'}</button>
    <button class="ghost" onclick={next}>Another image ↻</button>
  </div>
  <p class="real" class:on={allCut}>
    In the paper: worst‑group accuracy <b>53.2% → 66.7%</b>, averaged over nine CLIP backbones.
  </p>

  <figcaption>
    <span class="fig">FIG. 0</span>
    <i>A shortcut, and the edit that removes it.</i> Dots are attention heads of CLIP's vision encoder. Images and words are from the paper, as are the outcomes for the first two images; the grid and the five‑wire edit are schematic. <a class="u" href="{BASE}research/wefix/">How it really works →</a>
  </figcaption>
</figure>

<style>
  .hs { margin: 0; }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: 16px 18px 18px; }
  .input { display: grid; grid-template-columns: 150px 1fr; gap: 16px; align-items: start; }
  .ph { position: relative; }
  .imgs { position: relative; width: 150px; height: 150px; border-radius: 10px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(26, 25, 22, 0.08); }
  .photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: photo 0.45s ease both; }
  .photo.over { opacity: 0; transition: opacity 0.6s ease; animation: none; }
  .photo.over.on { opacity: 1; }
  @keyframes photo { from { opacity: 0; } }
  .maptag { display: block; margin-top: 6px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.02em; color: var(--faint); line-height: 1.35; }
  .maptag b { font-weight: 500; color: var(--coral-ink); transition: color 0.4s; }
  .maptag b.fixed { color: var(--blue); }
  .meta { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); fill: var(--muted); }
  .lbl.sub { margin-top: 6px; text-transform: none; letter-spacing: 0.02em; }
  .lbl.dim { fill: var(--faint); }
  .lbl.blue { fill: var(--blue); }
  .cap { font-family: var(--display); font-size: 21px; line-height: 1.1; color: var(--ink); }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; }
  .chip { font-family: var(--mono); font-size: 11px; padding: 2px 7px; border-radius: 999px; background: var(--coral-wash); color: var(--coral-ink); transition: background 0.3s, color 0.3s, opacity 0.3s; }
  .chip.hl { background: var(--coral); color: #fff; }
  .chip.off { background: var(--line-soft); color: var(--faint); text-decoration: line-through; opacity: 0.8; }

  svg { width: 100%; display: block; overflow: visible; margin-top: 14px; touch-action: manipulation; }
  .brk { fill: none; stroke: var(--blue-soft); stroke-width: 1.2; }
  .dot { fill: var(--blue-soft); transition: r 0.15s ease; }
  .dot.faded { opacity: 0.35; }
  .dot.near { fill: var(--blue); }
  .wire { fill: none; stroke-width: 1.6; stroke-linecap: round; transition: opacity 0.4s ease, stroke 0.3s; }
  .wire.live { stroke: var(--coral); stroke-dasharray: 3 6; animation: flow 1.1s linear infinite; opacity: 0.85; }
  .wire.hl { stroke-width: 2.6; opacity: 1; }
  .wire.cut { stroke: var(--line); stroke-dasharray: 2 5; opacity: 0.7; }
  @keyframes flow { to { stroke-dashoffset: -18; } }
  .snip { stroke: var(--coral-ink); stroke-width: 1.6; stroke-linecap: round; animation: pop 0.35s ease both; transform-box: fill-box; transform-origin: center; pointer-events: none; }
  .strike { stroke: var(--faint); stroke-width: 1; animation: grow 0.3s ease both; transform-box: fill-box; transform-origin: left center; }
  @keyframes grow { from { transform: scaleX(0); } }
  @keyframes pop { from { opacity: 0; transform: scale(2.2); } }
  .lead { fill: none; stroke: var(--coral); stroke-width: 0.8; opacity: 0.45; transition: opacity 0.3s, stroke 0.3s; }
  .lead.hl { opacity: 1; stroke-width: 1.2; }
  .lead.off { stroke: var(--line); opacity: 1; }
  .word { font-family: var(--mono); font-size: 10.5px; fill: var(--coral-ink); transition: opacity 0.3s; }
  .word.hl { font-weight: 600; }
  .word.gone { opacity: 0.6; fill: var(--faint); }
  .hot { cursor: pointer; outline: none; }
  .hot .hit { fill: transparent; }
  .hot .core { fill: var(--coral); transition: r 0.3s ease, fill 0.3s ease, stroke 0.3s; }
  .hot.cutd .core { fill: var(--surface); stroke: var(--coral); stroke-width: 1.8; }
  .hot .halo { fill: none; stroke: var(--coral); stroke-width: 1.2; animation: halo 2.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes halo { 0% { opacity: 0.7; transform: scale(1); } 80%, 100% { opacity: 0; transform: scale(2.6); } }
  .hot.hl .core, .hot:focus-visible .core { stroke: var(--ink); stroke-width: 2; }
  .ax { stroke: var(--line); stroke-width: 3; stroke-linecap: round; transition: stroke 0.3s; }
  .axis.flash .ax { stroke: var(--blue); }
  .mid { stroke: var(--faint); stroke-width: 1; }
  .pole { font-family: var(--serif); font-size: 14px; fill: var(--muted); }
  .pole.truth { fill: var(--blue); }
  .birdtick { stroke: var(--blue); stroke-width: 1.6; }
  .push { stroke: var(--coral); stroke-width: 3; stroke-linecap: round; opacity: 0.8; }
  .marker circle { fill: var(--coral); stroke: var(--surface); stroke-width: 2.5; transition: fill 0.3s; }
  .marker.ok circle { fill: var(--blue); }
  .mv { font-family: var(--mono); font-size: 10.5px; fill: var(--coral-ink); transition: fill 0.3s; }
  .marker.ok .mv { fill: var(--blue); }

  .pred { margin-top: 4px; }
  .verdict { margin: 6px 0 0; font-size: 15px; line-height: 1.45; color: var(--ink-2); min-height: 2.9em; }
  .verdict.bad b { color: var(--coral-ink); }
  .verdict.good b { color: var(--blue); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 16px; }
  .toggle { border: 1px solid var(--ink); border-radius: 999px; padding: 12px 22px; min-height: 46px; font-family: var(--mono); font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; background: var(--ink); color: #fff; }
  .toggle[aria-pressed='true'] { background: transparent; color: var(--ink); }
  .toggle:disabled { opacity: 0.6; cursor: default; }
  .ghost { border: 1px solid var(--line); border-radius: 999px; padding: 12px 18px; min-height: 46px; background: transparent; font-family: var(--mono); font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink); }
  .ghost:hover { border-color: var(--ink); }
  .real { margin: 12px 0 0; font-size: 15px; color: var(--muted); opacity: 0.55; transition: opacity 0.5s, color 0.5s; }
  .real b { font-family: var(--mono); font-size: 13px; font-weight: 500; color: var(--ink-2); }
  .real.on { opacity: 1; color: var(--ink-2); }
  .real.on b { color: var(--blue); }
  figcaption { font-size: 15px; line-height: 1.5; color: var(--muted); margin-top: 14px; }
  figcaption a { color: var(--ink); white-space: nowrap; }
  .fig { font-family: var(--mono); font-size: 11px; letter-spacing: 0.06em; color: var(--ink); margin-right: 6px; }
  @media (max-width: 640px) {
    .card { padding: 14px 14px 16px; }
    .input { grid-template-columns: 120px 1fr; gap: 12px; }
    .imgs { width: 120px; height: 120px; }
    .cap { font-size: 18px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .wire.live, .hot .halo, .snip, .strike { animation: none; }
    .hot .halo { display: none; }
  }
</style>
