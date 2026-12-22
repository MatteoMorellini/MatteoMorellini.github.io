<script>
  // Zoom from CLIP's image encoder down to one read-write component, and its fix.
  // Real: the ViT-L/14 architecture (14 px patches, 256 + 1 tokens, width 1024, 24 blocks of 16 heads with
  // 64-d heads, MLP 4096, ln_pre / ln_post, a 1024 -> 768 projection P), the OV decomposition and the
  // mean ablation of Sec. 3 of the paper, that WεFix analyses the heads of the last four layers, and the
  // example of the paper's Fig. 1 (layer 21, head 11: reads "lake", writes "waterbird"; the paper doesn't name its
  // backbone). The photos and words are from its Figs. 3 and 6. The last level's margin ignores later layers.
  // Illustrative: every matrix entry, attention weight, singular value, coefficient and margin.
  // Each level is drawn in CSS pixels from the measured width. Moving between two levels is one continuous move,
  // never a cross-fade: see encoder/morph.js.
  import { onDestroy, tick } from 'svelte';
  import { createMove } from './encoder/morph.js';
  import EzEncoder from './encoder/EzEncoder.svelte';
  import EzLayer from './encoder/EzLayer.svelte';
  import EzHead from './encoder/EzHead.svelte';
  import EzSvd from './encoder/EzSvd.svelte';
  import EzComponent from './encoder/EzComponent.svelte';

  const LEVELS = ['Encoder', 'Layer 21', 'Head 11', 'Components', 'One component'];
  const VIEWS = [EzEncoder, EzLayer, EzHead, EzSvd, EzComponent];
  const DUR = [2600, 2300, 2000, 2300]; // ms from level i to level i + 1
  const BACK = 1.3; // zooming out goes over known ground: a little quicker

  let level = $state(0); // where the figure is, or is heading
  let shown = $state([0]); // the levels in the page: one at rest, two during a move
  let faded = $state(false); // reduced motion: the new level fades in on its own
  let w = $state(0);
  let root, stage;
  let mid = $state(), over = $state(), head = $state();
  let at = 0; // the last level reached
  let running = false, frame = 0, cut = false;

  // the wide layout needs about 940 px; below that the levels are stacked, in a column of at most 460 px
  const narrow = $derived(w > 0 && w < 940);
  const sw = $derived(narrow ? Math.min(w, 460) : w); // the width of the stage
  const stageH = $derived(narrow ? 690 : Math.round(Math.max(540, Math.min(560, w * 0.5))));

  const layer = (l) => stage.querySelector(`.layer[data-lv="${l}"]`);
  onDestroy(() => { cut = true; if (frame) cancelAnimationFrame(frame); });
  // the levels are redrawn when the width changes: finish a move at once rather than play it on old positions
  $effect(() => { sw; return () => { if (running) cut = true; }; });

  function go(l) {
    if (l === level || l < 0 || l > 4) return;
    // the focused target leaves with its level: keep the focus in the figure, then give it to the new target
    const refocus = stage.contains(document.activeElement);
    if (refocus) root.focus({ preventScroll: true });
    level = l;
    if (!running) run(refocus);
  }

  async function run(refocus) {
    running = true;
    let pace = 1; // several levels at once: each move is quicker
    while (at !== level) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        faded = true;
        at = level;
        shown = [at];
        await tick();
        break;
      }
      faded = false;
      const a = level > at ? at : at - 1;
      let p = at === a ? 0 : 1;
      cut = false;
      shown = [a, a + 1];
      // twice: the levels measure their header once they are in the page
      await tick();
      await tick();
      const move = createMove(a, { stage, parent: layer(a), child: layer(a + 1), mid, over, head, vertical: narrow });
      move.render(p);
      await new Promise((done) => {
        let last = 0;
        const step = (now) => {
          const dt = last ? Math.min(40, now - last) : 0;
          last = now;
          const dir = level > a ? 1 : -1; // the goal may change on the way: the move then turns round
          pace = Math.max(pace, Math.min(4, Math.abs(level - (a + 0.5)) + 0.5));
          p = cut ? (dir > 0 ? 1 : 0) : Math.max(0, Math.min(1, p + (dir * pace * (dir < 0 ? BACK : 1) * dt) / DUR[a]));
          if (p === (dir > 0 ? 1 : 0)) { frame = 0; done(); return; }
          move.render(p);
          frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      });
      move.destroy();
      at = p === 1 ? a + 1 : a;
      shown = [at];
      await tick();
    }
    running = false;
    if (refocus && document.activeElement === root) (layer(at)?.querySelector('.zt') ?? root).focus({ preventScroll: true });
  }

  function onkey(e) {
    if (e.target.closest('input, [data-ownkeys]')) return;
    if (e.key === 'ArrowRight' && level < 4) { e.preventDefault(); go(level + 1); }
    if ((e.key === 'ArrowLeft' || e.key === 'Escape') && level > 0) { e.preventDefault(); go(level - 1); }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="ez" class:narrow bind:this={root} bind:clientWidth={w} onkeydown={onkey} tabindex="-1" role="region" aria-label="Zoomable diagram of CLIP's image encoder. Left and right arrow keys zoom out and in.">
  <svg width="0" height="0" class="defs" aria-hidden="true">
    <defs>
      <marker id="ez-ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#3c4248" />
      </marker>
      <marker id="ez-ah-c" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#d6726f" />
      </marker>
      <marker id="ez-ah-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#2d4e7b" />
      </marker>
      <marker id="ez-ah-f" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#7f858c" />
      </marker>
    </defs>
  </svg>

  <nav class="crumbs" aria-label="Zoom level">
    {#each LEVELS as l, i}
      {#if i > 0}<span class="sep" aria-hidden="true">›</span>{/if}
      <button class:on={i === level} aria-current={i === level ? 'step' : undefined} onclick={() => go(i)}>{l}</button>
    {/each}
  </nav>

  <div class="stage" bind:this={stage} style:height="{stageH}px" style:width={sw ? `${sw}px` : undefined}>
    {#if w > 0}
      {#each shown as lv (lv)}
        {@const View = VIEWS[lv]}
        <div class="layer" class:new={shown.length > 1 && lv === shown[1]} class:faded data-lv={lv} inert={shown.length > 1}>
          <View w={sw} h={stageH} {narrow} zoom={() => go(lv + 1)} />
        </div>
      {/each}
      <svg class="ov mid" bind:this={mid} width={sw} height={stageH} aria-hidden="true"></svg>
      <svg class="ov over" bind:this={over} width={sw} height={stageH} aria-hidden="true"></svg>
      <div class="ov head" bind:this={head} aria-hidden="true"></div>
    {/if}
  </div>

  <div class="foot">
    <button class="nav" disabled={level === 0} onclick={() => go(level - 1)}>Zoom out</button>
    <span class="dots" aria-hidden="true">{#each LEVELS as _, i}<span class:on={i === level}></span>{/each}</span>
    <button class="nav" disabled={level === 4} onclick={() => go(level + 1)}>Zoom in</button>
  </div>
</div>

<style>
  .ez:focus { outline: none; }
  .defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .ez { user-select: none; -webkit-user-select: none; }
  .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-bottom: 12px; }
  .crumbs button { border: 0; background: none; padding: 4px 2px; font-family: var(--serif); font-size: 14px; color: var(--muted); }
  .crumbs button:hover { color: var(--ink); }
  .crumbs button.on { color: var(--ink); text-decoration: underline; text-underline-offset: 4px; }
  .sep { color: var(--faint); font-size: 12px; }
  .stage { position: relative; margin: 0 auto; overflow: hidden; border-radius: 14px; background: var(--bg); }
  .layer { position: absolute; inset: 0; }
  /* during a move, from back to front: the old level, the opening, the new level, the travelling objects, the old header */
  .ov { position: absolute; inset: 0; pointer-events: none; }
  .mid { z-index: 1; }
  .layer.new { z-index: 2; }
  .over { z-index: 3; }
  .head { z-index: 4; }
  .layer.faded { animation: ez-in 0.2s; }
  @keyframes ez-in { from { opacity: 0; } }

  .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }
  .nav { border: 1px solid var(--ink); border-radius: 999px; background: transparent; white-space: nowrap; padding: 9px 16px; min-height: 40px; font-family: var(--serif); font-size: 14.5px; }
  .nav:disabled { border-color: var(--line); color: var(--faint); cursor: default; }
  .dots { display: flex; gap: 6px; }
  .dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--line); transition: background 0.2s, transform 0.2s; }
  .dots span.on { background: var(--ink); transform: scale(1.3); }

  /* ---- shared by the five levels ---- */
  .ez :global(.lvl) { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .ez :global(.hd) { padding: 18px 24px 0; display: flex; flex-direction: column; gap: 3px; flex: none; }
  .ez.narrow :global(.hd) { padding: 14px 14px 0; }
  .ez :global(.hd .h) { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .ez.narrow :global(.hd .h) { font-size: 22px; }
  .ez :global(.hd .sub) { font-size: 15px; line-height: 1.4; color: var(--muted); max-width: 760px; }
  .ez.narrow :global(.hd .sub) { font-size: 13.5px; }
  .ez :global(.lvl > svg) { display: block; flex: 1; min-height: 0; overflow: visible; }
  .ez :global(.cap) { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); letter-spacing: 0.02em; }
  .ez :global(.cap.ink) { fill: var(--ink-2); }
  .ez :global(.cap.faint) { fill: var(--faint); }
  .ez :global(.cap.blue) { fill: var(--blue); }
  .ez :global(.cap.rose) { fill: var(--rose-ink); }
  .ez :global(.lbl) { font-family: var(--mono); font-size: 11px; fill: var(--ink); letter-spacing: 0.02em; }
  .ez :global(.lbl.rose) { fill: var(--rose-ink); }
  .ez :global(.m) { font-family: var(--serif); font-size: 16px; fill: var(--ink); font-style: italic; }
  .ez :global(.m.sm) { font-size: 13.5px; }
  .ez :global(.m .sb), .ez :global(.sb) { font-size: 72%; font-style: normal; font-family: var(--mono); }
  .ez :global(.up) { font-size: 72%; }
  .ez :global(.note) { font-family: var(--serif); font-size: 14px; fill: var(--ink-2); font-style: italic; }
  .ez :global(.arrow) { stroke: var(--ink-2); stroke-width: 1.3; fill: none; marker-end: url(#ez-ah); }
  .ez :global(.arrow.faint) { stroke: var(--faint); stroke-width: 1; marker-end: url(#ez-ah-f); }
  .ez :global(.arrow.rose) { stroke: var(--rose); stroke-width: 1.6; marker-end: url(#ez-ah-c); }
  .ez :global(.arrow.blue) { stroke: var(--blue); stroke-width: 1.6; marker-end: url(#ez-ah-b); }
  .ez :global(.box) { fill: var(--surface); stroke: var(--line); stroke-width: 1.2; }
  .ez :global(.box.hot) { stroke: var(--rose); }
  .ez :global(.op) { fill: var(--wash); stroke: #c3cad0; stroke-width: 1; }
  .ez :global(.optx) { font-family: var(--mono); font-size: 10px; fill: var(--ink-2); letter-spacing: 0.03em; }
  .ez :global(.lane) { stroke: #c3cad0; stroke-width: 1.4; fill: none; }
  .ez :global(.lane.cls) { stroke: var(--ink-2); stroke-width: 1.8; }
  .ez :global(.fade) { stroke-width: 1.4; fill: none; }
  .ez :global(.flow) { stroke-dasharray: 2 10; stroke-linecap: round; animation: ez-flow 1.6s linear infinite; }
  .ez :global(.plus) { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.2; }
  .ez :global(.plustx) { font-family: var(--mono); font-size: 13px; fill: var(--ink); }
  .ez :global(.brk) { fill: none; stroke: var(--blue-soft); stroke-width: 1.2; }
  .ez :global(.pulse) { fill: none; stroke: var(--rose); stroke-width: 1.5; animation: ez-pulse 1.8s ease-in-out infinite; pointer-events: none; }
  .ez :global(.zt) { cursor: pointer; outline: none; }
  .ez :global(.zt:focus-visible .ring), .ez :global(.zt:focus-visible) { outline: 2px solid var(--blue); outline-offset: 3px; }
  .ez :global(.tipbox) { fill: var(--ink); }
  .ez :global(.tiptx) { font-family: var(--mono); font-size: 10.5px; fill: #ffffff; }
  @keyframes -global-ez-flow { to { stroke-dashoffset: -12; } }
  @keyframes -global-ez-pulse { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.95; } }
  @media (max-width: 480px) { .nav { padding: 9px 12px; } }
</style>
