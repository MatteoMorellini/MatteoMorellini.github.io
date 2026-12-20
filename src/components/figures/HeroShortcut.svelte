<script>
  // Homepage FIG. 0: a shortcut you can see, and an edit you can watch. It is a short version of the write-up's
  // Figs. 1 and 2: the words that name the shortcut, read by a few components in the late layers of an encoder.
  // Real: the first two images, their gradient maps and their outcomes (Fig. 3 of the paper, LAION-2B ViT-L/14);
  // the other photos (Waterbirds test images from Fig. 6); the words (the first four of Table 14, for the backbone and method each
  // photo comes from); the accuracy line (Table 1).
  // Illustrative: eight layers, one component per word, where they sit, the axis, and the outcome of the Fig. 6 photos.
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import { Tween } from 'svelte/motion';
  import { cubicInOut, linear } from 'svelte/easing';

  const BASE = import.meta.env.BASE_URL;
  // at: where the image sits between landbird (0) and waterbird (1), before and after the edit
  const EXAMPLES = [
    { truth: 'landbird', paper: true, title: 'A landbird, pasted on open water', img: 'wefix/minority-1-base.jpg', fix: 'wefix/minority-1-fix.jpg', words: ['swimming', 'flooded', 'drowning', 'flooding'], why: 'water', at: [0.73, 0.21] },
    { truth: 'waterbird', paper: true, title: 'A waterbird, pasted on a pine forest', img: 'wefix/minority-2-base.jpg', fix: 'wefix/minority-2-fix.jpg', words: ['hedge', 'ivy', 'trees', 'tree'], why: 'trees', at: [0.3, 0.78] },
    { truth: 'waterbird', title: 'A puffin, on a flowering bush', img: 'hero/puffin-flowers.jpg', words: ['ivy', 'oak', 'vines', 'vine'], why: 'leaves', at: [0.23, 0.82] },
    { truth: 'landbird', title: 'A warbler, by a harbour', img: 'hero/warbler-harbour.jpg', words: ['hms', 'dolphins', 'uss', 'drowning'], why: 'harbour', at: [0.73, 0.2] },
    { truth: 'waterbird', title: 'A guillemot, in an autumn forest', img: 'hero/guillemot-leaves.jpg', words: ['hedge', 'ivy', 'trees', 'tree'], why: 'forest', at: [0.29, 0.79] },
    { truth: 'landbird', title: 'A thrush, by a ship', img: 'hero/thrush-ship.jpg', words: ['swimming', 'swim', 'flooded', 'drowning'], why: 'water', at: [0.69, 0.23] },
  ];
  const LAYERS = 8, ROWS = 7, K = 4;
  const IN = [4, 7, 5, 6]; // the layer that holds the component of each word
  const L0 = LAYERS - 4; // WεFix searches the heads of the last four layers
  const SWEEP = 2200; // ms for the search to cross them

  let ex = $state(0);
  let cut = $state([false, false, false, false]);
  let hover = $state(null);
  let busy = $state(false);
  let scanning = $state(false);
  const scan = new Tween(0, { duration: SWEEP, easing: linear });
  let w = $state(0);
  let timers = [], reduce = false;
  onMount(() => { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; return clear; });

  const E = $derived(EXAMPLES[ex]);
  const wrong = $derived(E.truth === 'landbird' ? 'waterbird' : 'landbird');
  const nCut = $derived(cut.filter(Boolean).length);
  const all = $derived(nCut === K);
  // every component left pulls the image a quarter of the way to the wrong side
  const target = $derived(E.at[1] + (E.at[0] - E.at[1]) * (1 - nCut / K));
  const pos = new Tween(EXAMPLES[0].at[0], { duration: 650, easing: cubicInOut });
  $effect(() => { pos.set(target, reduce ? { duration: 0 } : undefined); });
  const says = $derived(pos.current > 0.5 ? 'waterbird' : 'landbird');
  const right = $derived(says === E.truth);

  function clear() { timers.forEach(clearTimeout); timers = []; busy = false; scanning = false; }
  function toggle(i) { clear(); cut[i] = !cut[i]; }
  function edit() {
    clear();
    if (all) { cut = cut.map(() => false); return; }
    if (reduce) { cut = cut.map(() => true); return; }
    // the search sweeps the last four layers, and each component is reset as it is found
    busy = scanning = true;
    scan.set(0, { duration: 0 }).then(() => scan.set(1));
    untrack(() => [0, 1, 2, 3].filter((i) => !cut[i])).forEach((i) =>
      timers.push(setTimeout(() => (cut[i] = true), ((cx(i) - bx0) / (bx1 - bx0)) * SWEEP)));
    timers.push(setTimeout(() => (scanning = busy = false), SWEEP + 150));
  }
  function next() { clear(); cut = cut.map(() => false); hover = null; ex = (ex + 1) % EXAMPLES.length; }

  // ---- geometry, in CSS pixels
  const small = $derived(w < 360);
  const P = $derived(small ? 98 : 136); // the photo
  const LX = $derived(w - (small ? 72 : 86)); // the words
  const S0 = $derived(P + (small ? 18 : 30)), S1 = $derived(LX - (small ? 14 : 24));
  const pitch = $derived((S1 - S0) / LAYERS), sw = $derived(small ? 6 : 7.5);
  const sx = (l) => S0 + (l + 0.5) * pitch;
  const row = (k) => P / 2 + (k - (ROWS - 1) / 2) * (small ? 13.5 : 18.5); // the components of a layer
  const wy = (i) => row(2 * i);
  const AY = $derived(P + (small ? 84 : 98)), H = $derived(AY + 32);
  const ax = (v) => 8 + v * (w - 16);
  const mx = $derived(ax(pos.current)), bird = $derived(ax(E.at[1]));
  const cx = (i) => sx(IN[i]);
  const bx0 = $derived(sx(L0) - pitch * 0.42), bx1 = $derived(sx(LAYERS - 1) + pitch * 0.42); // the searched band
  const wire = (i) => `M${cx(i)} ${wy(i)} V${P + 4} C${cx(i)} ${P + 48} ${mx} ${AY - 56} ${mx} ${AY - 11}`;
</script>

<figure class="hs">
  <div class="card">
    <div class="hd">
      <span class="h">{E.title}</span>
      <span class="sub" aria-live="polite">
        {#if hover !== null}It reads <i>{E.words[hover]}</i> and writes toward {wrong}. Click to {cut[hover] ? 'restore' : 'reset'}.
        {:else if all && E.paper}CLIP now calls it a <b class="ok">{E.truth}</b>. Same image, no retraining.
        {:else if all}Only the bird is left to decide: <b class="ok">{E.truth}</b>.
        {:else if nCut}{nCut} of {K} components reset{#if right}: the bird now outweighs the {E.why}{/if}.
        {:else if E.paper}CLIP calls it a <b>{wrong}</b>. It is reading the {E.why}, not the bird.
        {:else}CLIP is pulled toward <b>{wrong}</b> by the {E.why}.{/if}
      </span>
    </div>

    <div class="draw" bind:clientWidth={w} style:height="{H}px">
      {#if w}
        <div class="photo" style:width="{P}px" style:height="{P}px">
          {#key ex}
            <div class="im" in:fade={{ duration: reduce ? 0 : 350 }}>
              <img src={BASE + E.img} alt={E.paper ? `Gradient map of unedited CLIP: ${E.title}` : E.title} />
              {#if E.fix}<img src={BASE + E.fix} alt="" class="fix" class:on={all} />{/if}
            </div>
          {/key}
        </div>
        <svg width={w} height={H} role="group" aria-label="The image enters CLIP's layers; WεFix searches the last ones and finds four components that read the background and push the decision. Press a word to reset its component.">
          <!-- the encoder: the image in, a few layers, and the many components that are left alone -->
          <rect x={bx0} y="-6" width={bx1 - bx0} height={P + 12} rx="8" class="band" />
          <path d="M{bx0} -12 V-17 H{bx1} V-12" class="brace" />
          <text x={(bx0 + bx1) / 2} y="-24" text-anchor="middle" class="cap blue">searched by WεFix</text>
          {#each [1, 3, 5] as k}<line x1={P + 8} x2={sx(LAYERS - 1)} y1={row(k)} y2={row(k)} class="lane" />{/each}
          {#each E.words as _, i}<line x1={cx(i)} x2={LX - 8} y1={wy(i)} y2={wy(i)} class="lead" class:off={cut[i]} class:hl={hover === i} />{/each}
          {#each { length: LAYERS } as _, l}<rect x={sx(l) - sw / 2} y="0" width={sw} height={P} rx={sw / 2} class="slab" />{/each}
          {#each { length: LAYERS } as _, l}{#each { length: ROWS } as _, k}<circle cx={sx(l)} cy={row(k)} r={small ? 1.1 : 1.4} class="other" />{/each}{/each}
          {#if E.paper}<text x="0" y={P + 17} class="cap">gradient map</text>{/if}
          <line x1={bx0 + scan.current * (bx1 - bx0)} x2={bx0 + scan.current * (bx1 - bx0)} y1="-6" y2={P + 6} class="scan" class:on={scanning} />

          <!-- what the shortcut writes into the decision -->
          {#each E.words as _, i}
            <path d={wire(i)} pathLength="1" class="wire" class:off={cut[i]} class:hl={hover === i} />
            <path d={wire(i)} class="flow" class:off={cut[i]} />
          {/each}

          {#each E.words as word, i (ex + word)}
            <g class="comp" class:off={cut[i]} class:hl={hover === i} role="button" tabindex="0" aria-pressed={cut[i]} aria-label="Component reading {word}: {cut[i] ? 'reset, press to restore' : 'press to reset'}"
              onclick={() => toggle(i)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); } }}
              onpointerenter={(e) => { if (e.pointerType === 'mouse') hover = i; }} onpointerleave={() => (hover = null)}>
              <rect x={cx(i) - 12} y={wy(i) - (small ? 13.5 : 18.5)} width={w - cx(i) + 12} height={small ? 27 : 37} class="hit" />
              <circle cx={cx(i)} cy={wy(i)} r={small ? 4.6 : 5.6} class="core" />
              <text x={LX} y={wy(i) + 5} class="word" in:fade={{ duration: reduce ? 0 : 300, delay: reduce ? 0 : 60 * i }}>{word}</text>
            </g>
          {/each}

          <!-- the decision: what the bird alone gives, and how far the background pulls it -->
          <line x1="3" x2={w - 3} y1={AY} y2={AY} class="axis" />
          <line x1={w / 2} x2={w / 2} y1={AY - 5} y2={AY + 5} class="mid" />
          <line x1={bird} x2={mx} y1={AY} y2={AY} class="pull" />
          <line x1={bird} x2={bird} y1={AY - 7} y2={AY + 7} class="bird" />
          <text x={bird} y={AY - 15} text-anchor="middle" class="cap blue" style:opacity={all ? 0 : 1}>the bird alone</text>
          <text x="0" y={AY + 25} class="pole" class:truth={E.truth === 'landbird'}>← landbird</text>
          <text x={w} y={AY + 25} text-anchor="end" class="pole" class:truth={E.truth === 'waterbird'}>waterbird →</text>
          <circle cx={mx} cy={AY} r="8.5" class="marker" class:ok={right} />
        </svg>
      {/if}
    </div>
  </div>

  <div class="row">
    <button class="go" aria-pressed={all} onclick={edit} disabled={busy}>{all ? 'Restore' : 'Edit the shortcut out'}</button>
    <button class="ghost" onclick={next}>Another image</button>
  </div>

  <figcaption>
    <span class="fig">FIG. 0</span><i>A shortcut, and the edit that removes it.</i> In the paper, worst‑group accuracy rises from <b>53.2%</b> to <b>66.7%</b> on average. Images, words and the first two outcomes are the paper’s; the rest is a sketch. <a class="u" href="{BASE}research/wefix/">How it works →</a>
  </figcaption>
</figure>

<style>
  .hs { margin: 0; }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: 26px 28px 20px; }
  .hd { display: flex; flex-direction: column; gap: 6px; min-height: 58px; }
  .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); }
  .sub b { font-weight: 500; color: var(--coral-ink); } .sub b.ok { color: var(--blue); }
  .draw { position: relative; margin-top: 46px; }
  .photo { position: absolute; left: 0; border-radius: 10px; overflow: hidden; background: var(--line-soft); }
  .im { position: absolute; inset: 0; }
  .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .photo .fix { opacity: 0; transition: opacity 0.7s ease; } .photo .fix.on { opacity: 1; }
  svg { position: absolute; inset: 0; display: block; overflow: visible; touch-action: manipulation; }
  .cap { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); letter-spacing: 0.02em; transition: opacity 0.3s; }
  .cap.blue { fill: var(--blue); }
  .lane { stroke: #ddd6c9; stroke-width: 1; }
  .band { fill: var(--blue-wash); opacity: 0.35; }
  .brace { fill: none; stroke: var(--blue-soft); stroke-width: 1; }
  .scan { stroke: var(--blue); stroke-width: 2; stroke-linecap: round; opacity: 0; transition: opacity 0.25s; } .scan.on { opacity: 0.85; }
  .slab { fill: var(--surface); stroke: #cfc8bb; stroke-width: 1; }
  .other { fill: #c3bcae; }
  .wire { fill: none; stroke: var(--coral); stroke-width: 1.5; opacity: 0.55; stroke-dasharray: 1; stroke-dashoffset: 0; transition: stroke-dashoffset 0.5s cubic-bezier(0.5, 0, 0.3, 1), opacity 0.2s; }
  .wire.hl { opacity: 1; stroke-width: 2; }
  .wire.off { stroke-dashoffset: -1; }
  .flow { fill: none; stroke: var(--coral); stroke-width: 2.6; stroke-linecap: round; stroke-dasharray: 0.1 34; animation: flow 2.6s linear infinite; transition: opacity 0.2s; }
  .flow.off { opacity: 0; }
  @keyframes flow { to { stroke-dashoffset: -34.1; } }
  .comp { cursor: pointer; outline: none; }
  .hit { fill: transparent; }
  .lead { stroke: var(--coral); stroke-width: 1; opacity: 0.45; transition: opacity 0.3s, stroke 0.3s; }
  .core { fill: var(--coral); transition: fill 0.3s; }
  .word { font-family: var(--serif); font-style: italic; font-size: 19px; fill: var(--coral-ink); transition: fill 0.3s; }
  .comp.off .core { fill: #b8b2a7; } .comp.off .word { fill: var(--faint); text-decoration: line-through; } .lead.off { stroke: var(--faint); }
  .lead.hl { opacity: 1; } .comp.hl .core { stroke: var(--coral-wash); stroke-width: 3; }
  .comp:focus-visible .core { stroke: var(--ink); stroke-width: 1.6; }
  .comp:focus-visible .word { text-decoration: underline; text-underline-offset: 3px; }
  .axis { stroke: var(--line); stroke-width: 3; stroke-linecap: round; }
  .mid { stroke: var(--faint); }
  .pull { stroke: var(--coral); stroke-width: 3; }
  .bird { stroke: var(--blue); stroke-width: 1.8; }
  .pole { font-family: var(--serif); font-size: 15px; fill: var(--muted); } .pole.truth { fill: var(--blue); }
  .marker { fill: var(--coral); stroke: var(--surface); stroke-width: 2.5; transition: fill 0.3s; } .marker.ok { fill: var(--blue); }

  .row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
  .row button { border-radius: 999px; padding: 11px 20px; min-height: 44px; font-family: var(--mono); font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; }
  .go { border: 1px solid var(--ink); background: var(--ink); color: #fff; } .go[aria-pressed='true'] { background: transparent; color: var(--ink); } .go:disabled { opacity: 0.6; cursor: default; }
  .ghost { border: 1px solid var(--line); background: transparent; color: var(--ink); } .ghost:hover { border-color: var(--ink); }
  figcaption { margin-top: 18px; font-size: 15px; line-height: 1.5; color: var(--muted); }
  figcaption b { font-weight: 500; color: var(--ink-2); }
  figcaption a { color: var(--ink); white-space: nowrap; }
  .fig { font-family: var(--mono); font-size: 11px; letter-spacing: 0.06em; color: var(--ink); margin-right: 8px; }
  @media (max-width: 640px) {
    .card { padding: 20px 18px 16px; }
    .h { font-size: 23px; }
    .hd { min-height: 70px; }
    .word { font-size: 16.5px; }
    .row button { padding: 11px 14px; letter-spacing: 0.02em; }
  }
  @media (prefers-reduced-motion: reduce) { .flow { animation: none; opacity: 0; } .wire, .photo .fix { transition: none; } }
</style>
