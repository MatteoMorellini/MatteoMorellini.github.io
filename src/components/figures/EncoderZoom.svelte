<script>
  // Zoom from CLIP's image encoder down to one read-write component, and its fix.
  // Real: the ViT-L/14 architecture (14 px patches, 256 + 1 tokens, width 1024, 24 blocks of 16 heads with
  // 64-d heads, MLP 4096, ln_pre / ln_post, a 1024 -> 768 projection P), the OV decomposition and the
  // mean ablation of Sec. 3 of the paper, that WεFix analyses the heads of the last four layers, and the
  // example of the paper's Fig. 1 (layer 21, head 11: reads "lake", writes "waterbird").
  // Illustrative: every matrix entry, attention weight, singular value, coefficient and margin.
  // Each level is drawn in CSS pixels from the measured width; moving between levels scales the view
  // about the clicked element, so the next level grows out of it.
  import { onMount, tick } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import EzEncoder from './encoder/EzEncoder.svelte';
  import EzLayer from './encoder/EzLayer.svelte';
  import EzHead from './encoder/EzHead.svelte';
  import EzSvd from './encoder/EzSvd.svelte';
  import EzComponent from './encoder/EzComponent.svelte';

  const LEVELS = ['Encoder', 'Layer 21', 'Head 11', 'Components', 'One component'];
  const VIEWS = [EzEncoder, EzLayer, EzHead, EzSvd, EzComponent];
  const DUR = 900;

  let level = $state(0);
  let w = $state(0);
  let stage;
  let root;
  let reduced = false;
  // where each level's zoom target sits in the stage, measured while the level is shown
  const measured = {};
  // the zoom in progress: fixed point (px), scale of the child inside its parent, direction
  let fx = { x: 0, y: 0, s: 0, d: 1 };

  const narrow = $derived(w > 0 && w < 620);
  const stageH = $derived(narrow ? 690 : Math.round(Math.max(470, Math.min(560, w * 0.5))));

  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  // forget measurements when the width changes; they are taken again on the next level shown
  $effect(() => {
    w;
    for (const k in measured) delete measured[k];
    tick().then(() => measure());
  });

  function measure() {
    const t = stage?.querySelector(`.layer[data-lv="${level}"] .zt`);
    if (!t) return;
    const s = stage.getBoundingClientRect(), r = t.getBoundingClientRect();
    if (!r.width || !s.width) return;
    measured[level] = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, W: s.width, H: s.height };
  }

  // the scaling that maps the full stage onto the target rectangle, written as a scale about a fixed point
  function setZoom(m, d) {
    if (!m) { fx = { x: w / 2, y: stageH / 2, s: 0.25, d }; return; }
    const s = Math.min(0.6, Math.max(0.03, Math.max(m.w / m.W, m.h / m.H)));
    const cx = m.x + m.w / 2, cy = m.y + m.h / 2;
    fx = { x: (cx - (s * m.W) / 2) / (1 - s), y: (cy - (s * m.H) / 2) / (1 - s), s, d };
  }

  function go(l) {
    if (l === level || l < 0 || l > 4) return;
    if (l > level) { measure(); setZoom(measured[level], 1); }
    else setZoom(measured[l], -1);
    // the focused target leaves with its level: move focus to the new level's target, or to the figure
    const refocus = stage?.contains(document.activeElement);
    level = l;
    if (refocus) tick().then(() => (stage.querySelector(`.layer[data-lv="${l}"] .zt`) ?? root)?.focus({ preventScroll: true }));
  }

  const clamp = (v) => Math.max(0, Math.min(1, v));
  // incoming level: grows out of the target (in) or shrinks down from a close-up (out)
  function zin(node) {
    const { x, y, s, d } = fx;
    node.style.transformOrigin = `${x}px ${y}px`;
    if (reduced) return { duration: 200, css: (t) => `opacity: ${t}` };
    return {
      duration: DUR,
      css: (t) => {
        const e = cubicInOut(t);
        const k = d > 0 ? Math.pow(s, 1 - e) : Math.pow(s, -(1 - e));
        const o = d > 0 ? clamp(t * 2.4 - 0.35) : clamp(t * 1.8 - 0.2);
        return `transform: scale(${k}); opacity: ${o};`;
      },
    };
  }
  // outgoing level: the camera flies into the target (in) or pulls back out of it (out)
  function zout(node) {
    const { x, y, s, d } = fx;
    node.style.transformOrigin = `${x}px ${y}px`;
    if (reduced) return { duration: 200, css: (t) => `opacity: ${t}` };
    return {
      duration: DUR,
      css: (t) => {
        const u = 1 - t, e = cubicInOut(u);
        const k = d > 0 ? Math.pow(s, -e) : Math.pow(s, e);
        const o = d > 0 ? clamp(1 - (u - 0.3) / 0.35) : clamp(1 - u * 2.2);
        return `transform: scale(${k}); opacity: ${o};`;
      },
    };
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
        <path d="M0,1 L9,5 L0,9 z" fill="#45413a" />
      </marker>
      <marker id="ez-ah-c" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#e0552f" />
      </marker>
      <marker id="ez-ah-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#1f4e8c" />
      </marker>
      <marker id="ez-ah-f" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,1 L9,5 L0,9 z" fill="#8a857c" />
      </marker>
    </defs>
  </svg>

  <nav class="crumbs" aria-label="Zoom level">
    {#each LEVELS as l, i}
      {#if i > 0}<span class="sep" aria-hidden="true">›</span>{/if}
      <button class:on={i === level} aria-current={i === level ? 'step' : undefined} disabled={i > level + 1} onclick={() => go(i)}>{l}</button>
    {/each}
  </nav>

  <div class="stage" bind:this={stage} style:height="{stageH}px">
    {#if w > 0}
      {#each [level] as lv (lv)}
        {@const View = VIEWS[lv]}
        <div class="layer" data-lv={lv} in:zin out:zout onintroend={measure}>
          <View {w} h={stageH} {narrow} zoom={() => go(lv + 1)} />
        </div>
      {/each}
    {/if}
  </div>

  <div class="foot">
    <button class="nav" disabled={level === 0} onclick={() => go(level - 1)}>← Zoom out</button>
    <span class="dots" aria-hidden="true">{#each LEVELS as _, i}<span class:on={i === level}></span>{/each}</span>
    <button class="nav" disabled={level === 4} onclick={() => go(level + 1)}>Zoom in →</button>
  </div>
</div>

<style>
  .ez:focus { outline: none; }
  .defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .ez { user-select: none; -webkit-user-select: none; }
  .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-bottom: 12px; }
  .crumbs button { border: 0; background: none; padding: 4px 2px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .crumbs button:disabled { color: var(--line); cursor: default; }
  .crumbs button.on { color: var(--ink); text-decoration: underline; text-underline-offset: 4px; }
  .sep { color: var(--faint); font-size: 12px; }
  .stage { position: relative; overflow: hidden; border-radius: 14px; background: var(--bg); }
  .layer { position: absolute; inset: 0; will-change: transform, opacity; }

  .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }
  .nav { border: 1px solid var(--ink); border-radius: 999px; background: transparent; padding: 9px 16px; min-height: 40px; font-family: var(--mono); font-size: 12px; }
  .nav:disabled { border-color: var(--line); color: var(--faint); cursor: default; }
  .dots { display: flex; gap: 6px; }
  .dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--line); transition: background 0.2s, transform 0.2s; }
  .dots span.on { background: var(--ink); transform: scale(1.3); }

  /* ---- shared by the five levels ---- */
  .ez :global(.lvl) { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .ez :global(.hd) { padding: 18px 24px 0; display: flex; flex-direction: column; gap: 3px; flex: none; }
  .ez.narrow :global(.hd) { padding: 14px 14px 0; }
  .ez :global(.hd .h) { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .ez.narrow :global(.hd .h) { font-size: 22px; }
  .ez :global(.hd .sub) { font-size: 15px; line-height: 1.4; color: var(--muted); max-width: 760px; }
  .ez.narrow :global(.hd .sub) { font-size: 13.5px; }
  .ez :global(.lvl > svg) { display: block; flex: 1; min-height: 0; overflow: visible; }
  .ez :global(.cap) { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); letter-spacing: 0.02em; }
  .ez :global(.cap.ink) { fill: var(--ink-2); }
  .ez :global(.cap.faint) { fill: var(--faint); }
  .ez :global(.cap.blue) { fill: var(--blue); }
  .ez :global(.cap.coral) { fill: var(--coral-ink); }
  .ez :global(.lbl) { font-family: var(--mono); font-size: 11px; fill: var(--ink); letter-spacing: 0.05em; text-transform: uppercase; }
  .ez :global(.lbl.coral) { fill: var(--coral-ink); }
  .ez :global(.m) { font-family: var(--serif); font-size: 16px; fill: var(--ink); font-style: italic; }
  .ez :global(.m.sm) { font-size: 13.5px; }
  .ez :global(.m .sb), .ez :global(.sb) { font-size: 72%; font-style: normal; font-family: var(--mono); }
  .ez :global(.up) { font-size: 72%; }
  .ez :global(.note) { font-family: var(--serif); font-size: 14px; fill: var(--ink-2); font-style: italic; }
  .ez :global(.arrow) { stroke: var(--ink-2); stroke-width: 1.3; fill: none; marker-end: url(#ez-ah); }
  .ez :global(.arrow.faint) { stroke: var(--faint); stroke-width: 1; marker-end: url(#ez-ah-f); }
  .ez :global(.arrow.coral) { stroke: var(--coral); stroke-width: 1.6; marker-end: url(#ez-ah-c); }
  .ez :global(.arrow.blue) { stroke: var(--blue); stroke-width: 1.6; marker-end: url(#ez-ah-b); }
  .ez :global(.box) { fill: var(--surface); stroke: var(--line); stroke-width: 1.2; }
  .ez :global(.box.hot) { stroke: var(--coral); }
  .ez :global(.op) { fill: var(--wash); stroke: #cfc8bb; stroke-width: 1; }
  .ez :global(.optx) { font-family: var(--mono); font-size: 10px; fill: var(--ink-2); letter-spacing: 0.03em; }
  .ez :global(.lane) { stroke: #cfc8bb; stroke-width: 1.4; fill: none; }
  .ez :global(.lane.cls) { stroke: var(--ink-2); stroke-width: 1.8; }
  .ez :global(.flow) { stroke-dasharray: 2 10; stroke-linecap: round; animation: ez-flow 1.6s linear infinite; }
  .ez :global(.plus) { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.2; }
  .ez :global(.plustx) { font-family: var(--mono); font-size: 13px; fill: var(--ink); }
  .ez :global(.brk) { fill: none; stroke: var(--blue-soft); stroke-width: 1.2; }
  .ez :global(.pulse) { fill: none; stroke: var(--coral); stroke-width: 1.5; animation: ez-pulse 1.8s ease-in-out infinite; pointer-events: none; }
  .ez :global(.zt) { cursor: pointer; outline: none; }
  .ez :global(.zt:focus-visible .ring), .ez :global(.zt:focus-visible) { outline: 2px solid var(--blue); outline-offset: 3px; }
  .ez :global(.tipbox) { fill: var(--ink); }
  .ez :global(.tiptx) { font-family: var(--mono); font-size: 10.5px; fill: #fff; }
  @keyframes -global-ez-flow { to { stroke-dashoffset: -12; } }
  @keyframes -global-ez-pulse { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.95; } }
</style>
