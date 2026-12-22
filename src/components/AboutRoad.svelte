<script>
  // The /about page as a road. The road is drawn through the stops' markers (measured from the page, so it
  // follows any layout); as the reader scrolls, a marker walks it, the walked part is inked in, and
  // each stop comes into full view as it is reached. Asides are roadside signs: life outside research.
  import { onMount, tick } from 'svelte';
  import { ROAD } from '../data/about.js';
  import ContactCta from './ContactCta.svelte';
  import '@fontsource/caveat/500.css';

  const BASE = import.meta.env.BASE_URL;

  // stops alternate sides; an aside sits opposite the stop before it
  let s = 0, last = 'right';
  const SIDES = ROAD.map((it) => {
    if (it.type === 'stop') return (last = s++ % 2 === 0 ? 'left' : 'right');
    return last === 'left' ? 'right' : 'left';
  });

  let root = $state(null);
  let trail = $state(null);
  let ready = $state(false);
  let W = $state(0), H = $state(0);
  let d = $state('');
  let total = $state(0);
  let len = $state(0);
  let walker = $state({ x: 0, y: 0 });
  let seen = $state(ROAD.map(() => false));
  // notes are written once, the first time their photos come into view, and then stay written
  let inked = $state(ROAD.map(() => false));
  // the walker's label: where on the road the reader is, like a map pin
  const pin = (it) => it.pin ?? `${it.where.split(',')[0]}, ${it.when}`;
  let year = $state(pin(ROAD[0]));
  let samples = [];
  let itemY = [];

  async function measure() {
    if (!root) return;
    const rr = root.getBoundingClientRect();
    W = rr.width;
    H = rr.height;
    const rows = [...root.querySelectorAll('[data-row]')];
    itemY = rows.map((r) => r.getBoundingClientRect().top - rr.top + 24);
    const pts = [...root.querySelectorAll('[data-node]')].map((n) => {
      const b = n.getBoundingClientRect();
      return { x: b.left + b.width / 2 - rr.left, y: b.top + b.height / 2 - rr.top };
    });
    if (!pts.length) return;
    const lane = root.querySelector('[data-lane]').getBoundingClientRect();
    const cx = lane.left + lane.width / 2 - rr.left;
    const all = [{ x: cx, y: 0 }, ...pts, { x: cx, y: H }];
    let path = `M${all[0].x},${all[0].y}`;
    for (let k = 1; k < all.length; k++) {
      const a = all[k - 1], b = all[k], m = (b.y - a.y) * 0.5;
      path += ` C${a.x},${a.y + m} ${b.x},${b.y - m} ${b.x},${b.y}`;
    }
    d = path;
    await tick();
    total = trail.getTotalLength();
    samples = [];
    const N = 400;
    for (let i = 0; i <= N; i++) {
      const l = (total * i) / N;
      samples.push({ l, y: trail.getPointAtLength(l).y });
    }
    update();
  }

  function lengthAt(y) {
    if (!samples.length) return 0;
    if (y <= samples[0].y) return 0;
    for (let i = 1; i < samples.length; i++) {
      if (samples[i].y >= y) {
        const a = samples[i - 1], b = samples[i];
        return a.l + ((y - a.y) / Math.max(b.y - a.y, 1e-6)) * (b.l - a.l);
      }
    }
    return total;
  }

  function update() {
    if (!root || !trail || !total) return;
    const rr = root.getBoundingClientRect();
    const t = innerHeight * 0.6 - rr.top;
    len = Math.max(0, Math.min(total, lengthAt(t)));
    const p = trail.getPointAtLength(len);
    walker = { x: p.x, y: p.y };
    seen = itemY.map((y) => y <= t + 60);
    if (seen.some((v, i) => v && !inked[i])) inked = inked.map((v, i) => v || seen[i]);
    let yr = pin(ROAD[0]);
    ROAD.forEach((it, i) => { if (it.type === 'stop' && itemY[i] <= t + 60) yr = pin(it); });
    year = yr;
  }

  onMount(() => {
    ready = true;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    document.fonts?.ready.then(measure);
    measure();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { ro.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  });

  const href = (h) => (h.startsWith('http') ? h : BASE + h);
  // a slightly wobbly, overshooting ring, in % of the photo
  function ring([cx, cy, rx, ry]) {
    let d = '';
    for (let k = 0; k <= 48; k++) {
      const t = -0.5 + (k / 48) * (Math.PI * 2 + 0.9);
      const w = 1 + 0.07 * Math.sin(3 * t + 1) + 0.04 * (t / 7);
      d += `${k ? 'L' : 'M'}${(cx + rx * w * Math.cos(t)).toFixed(2)},${(cy + ry * w * Math.sin(t)).toFixed(2)} `;
    }
    return d;
  }
  const flip = $derived(walker.x > W / 2);

  // A note is split into letters so it can be written one stroke at a time: each letter is revealed
  // left to right, at a hand's pace, with short pauses between words. Returns words of [char, delay].
  const PACE = 0.038, GAP = 0.09;
  function letters(text) {
    let t = 0;
    const words = text.split(' ').map((w) => {
      const out = [...w].map((c) => { const d = t; t += PACE * (0.75 + ((c.charCodeAt(0) * 37) % 10) / 20); return [c, d]; });
      t += GAP;
      return out;
    });
    return { words, dur: t };
  }
  // the notes of a gallery overlap in a cascade: each starts when the previous one is about a third written
  const NOTES = ROAD.map((it) => {
    let t0 = 0.6;
    return (it.photos ?? []).map((ph) => {
      const n = { ...letters(ph.note), t0 };
      t0 += n.dur * 0.35;
      return n;
    });
  });
</script>

<div class="road" class:ready bind:this={root}>
  <svg class="defs" width="0" height="0" aria-hidden="true">
    <!-- colored pencil: a slight wobble, then grain eaten out of the stroke by paper-like noise -->
    <filter id="pencil" x="-10%" y="-25%" width="120%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="wob" />
      <feDisplacementMap in="SourceGraphic" in2="wob" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="shaky" />
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="9" result="paper" />
      <feColorMatrix in="paper" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -0.55" result="grain" />
      <feComposite in="shaky" in2="grain" operator="in" />
    </filter>
  </svg>
  <svg class="lines" width={W} height={H} viewBox="0 0 {W} {H}" aria-hidden="true">
    <defs>
      <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1={H - 220} x2="0" y2={H}>
        <stop offset="0" stop-color="#ffffff" /><stop offset="1" stop-color="#000000" />
      </linearGradient>
      <mask id="roadmask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
        <rect width={W} height={H} fill="url(#fade)" />
      </mask>
    </defs>
    <g mask="url(#roadmask)">
      <path {d} class="band" />
      <path {d} class="marks" />
      <path {d} bind:this={trail} class="trail" style:stroke-dasharray="{total} {total}" style:stroke-dashoffset={total - len} />
    </g>
    {#if total}
      <g class="walker" transform="translate({walker.x} {walker.y})">
        <circle r="12" class="halo" />
        <circle r="5.5" class="me" />
        <text x={flip ? -18 : 18} y="4" text-anchor={flip ? 'end' : 'start'} class="you">{year}</text>
      </g>
    {/if}
  </svg>

  {#each ROAD as it, i}
    <div class="row {SIDES[i]} {it.type}" class:seen={seen[i]} class:inked={inked[i]} data-row>
      <div class="lane" data-lane>
        {#if it.type === 'stop'}
          <span class="node {it.kind ?? ''}" data-node aria-hidden="true"></span>
        {:else}
          <span class="sign" aria-hidden="true">
            {#if it.icon === 'books'}
              <svg viewBox="0 0 24 24"><path d="M4 20V6h4v14 M8 20V4h4v16 M13.6 6.4l3.8-1 3.8 14.2-3.8 1z M3 20.5h18" /></svg>
            {:else if it.icon === 'mountain'}
              <svg viewBox="0 0 24 24"><path d="M2 20 L9 7.5 L12.6 13.5 L15.6 9.5 L22 20 Z M7.2 10.8 L9 12 L10.6 10.6" /></svg>
            {:else}
              <svg viewBox="0 0 24 24"><path d="M4 4h16v16H4z M4 9.33h16 M4 14.66h16 M9.33 4v16 M14.66 4v16" /><circle cx="12" cy="12" r="1.6" class="pip" /></svg>
            {/if}
          </span>
        {/if}
      </div>
      <div class="body">
        {#if it.type === 'stop'}
          <p class="when label">{it.when} · {it.where}</p>
          <h2>{it.title}</h2>
          <p class="text">{@html it.body}</p>
          {#if it.links}
            <p class="links label">{#each it.links as l}<a href={href(l.href)}>{l.label} →</a>{/each}</p>
          {/if}
          {#if it.cta}<div class="cta"><ContactCta /></div>{/if}
        {:else}
          <p class="when label">Off the road</p>
          <h3>{it.title}</h3>
          <p class="text">{@html it.body}</p>
        {/if}
      </div>
      {#if it.photos}
        <div class="gallery" style:--ar="460 / {it.h ?? 1}">
          {#each it.photos as ph, k}
            <figure class="snap" style:--r="{ph.rot}deg" style:--w="{(ph.w / 4.6).toFixed(2)}%" style:--wpx="{ph.w}px" style:--x="{(ph.x / 4.6).toFixed(2)}%" style:--y="{(ph.y / it.h * 100).toFixed(2)}%" style:--nx="{ph.nx ?? 4}px" style:--i={k}>
              <div class="frame">
                <img src={BASE + ph.src} alt={ph.alt} loading="lazy" decoding="async" />
                {#if ph.ring}
                  <svg class="ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={ring(ph.ring)} /></svg>
                {/if}
              </div>
              <figcaption class="note {ph.at}" style:--wd="{NOTES[i][k].dur.toFixed(2)}s" style:--t0="{NOTES[i][k].t0.toFixed(2)}s">
                <span class="hand" aria-label={ph.note}>{#each NOTES[i][k].words as w, wi}{#if wi}{' '}{/if}<span class="word" aria-hidden="true">{#each w as [c, dl]}<span class="ch" style:--d="{dl.toFixed(3)}s">{c}</span>{/each}</span>{/each}</span>
                <svg class="arrow" viewBox="0 0 40 36" aria-hidden="true"><g filter="url(#pencil)"><path d="M5 2 C 3 13, 9 24, 23 32" /><path d="M5.8 2.6 C 4.4 13.6, 10.2 23.4, 22.4 31.2" class="pass" /><path d="M15 32.5 L23.5 32.5 L21 24" /><path d="M15.6 31.8 L22.8 32 L20.6 24.8" class="pass" /></g></svg>
              </figcaption>
            </figure>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .road { position: relative; padding: 72px 0 160px; margin-top: 16px; }
  .lines { position: absolute; inset: 0; overflow: visible; pointer-events: none; z-index: 0; }
  .band { fill: none; stroke: #e2e7ed; stroke-width: 16; stroke-linecap: round; }
  .marks { fill: none; stroke: var(--bg); stroke-width: 1.4; stroke-dasharray: 6 11; }
  .trail { fill: none; stroke: var(--ink); stroke-width: 2.2; stroke-linecap: round; }
  .walker .halo { fill: var(--blue-wash); opacity: 0.9; }
  .walker .me { fill: var(--blue); stroke: var(--surface); stroke-width: 2; }
  .walker .you { font-family: var(--serif); font-size: 13.5px; fill: var(--blue); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; font-variant-numeric: lining-nums; }

  .row { position: relative; z-index: 1; display: grid; grid-template-columns: 1fr 240px 1fr; align-items: start; }
  .row + .row { margin-top: 56px; }
  .row.aside { margin-top: 40px; }
  .row.aside + .row { margin-top: 40px; }
  .lane { grid-column: 2; grid-row: 1; position: relative; height: 1px; }
  .left .body { grid-column: 1; grid-row: 1; text-align: right; justify-self: end; }
  .right .body { grid-column: 3; grid-row: 1; }
  .body { max-width: 440px; }

  .node { position: absolute; top: 30px; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: var(--bg); border: 2px solid #cdd4db; transition: border-color 0.4s, background 0.4s, box-shadow 0.4s; }
  .left .node { left: 24%; }
  .right .node { left: 76%; }
  .seen .node { border-color: var(--ink); background: var(--surface); box-shadow: inset 0 0 0 4px var(--surface), inset 0 0 0 10px var(--ink); }
  .node.now { border-color: var(--blue); }
  .seen .node.now { border-color: var(--blue); box-shadow: inset 0 0 0 4px var(--surface), inset 0 0 0 10px var(--blue), 0 0 0 6px var(--blue-wash); }
  .node.next, .seen .node.next { border-style: dashed; border-color: var(--faint); background: var(--bg); box-shadow: none; }

  .sign { position: absolute; top: 4px; width: 34px; height: 34px; border-radius: 50%; background: var(--bg); display: grid; place-items: center; }
  .left .sign { right: 4px; }
  .right .sign { left: 4px; }
  .sign svg { width: 22px; height: 22px; fill: none; stroke: var(--faint); stroke-width: 1.3; stroke-linejoin: round; stroke-linecap: round; }
  .sign .pip { fill: var(--faint); stroke: none; }

  .when { margin: 0 0 8px; font-size: 14px; color: var(--faint); }
  h2 { font-family: var(--display); font-weight: 400; font-size: clamp(27px, 2.9vw, 34px); line-height: 1.12; letter-spacing: -0.015em; margin: 0 0 12px; color: var(--ink); }
  h3 { font-family: var(--serif); font-style: italic; font-weight: 400; font-size: 21px; margin: 0 0 4px; color: var(--ink-2); }
  .text { margin: 0; font-size: 18px; line-height: 1.6; color: var(--ink-2); }
  .aside .text { font-size: 16px; color: var(--muted); max-width: 340px; }
  .left.aside .text { margin-left: auto; }
  .links { margin: 14px 0 0; display: flex; gap: 18px; flex-wrap: wrap; font-size: 14px; }
  .left .links { justify-content: flex-end; }
  .links a { color: var(--blue); }
  .cta { margin-top: 26px; }

  /* photo scrapbook: prints with notes in warm colored pencil */
  .defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .road { --sketch: #b46b68; }
  .gallery { grid-row: 1; position: relative; z-index: 1; width: 100%; max-width: 460px; aspect-ratio: var(--ar); margin-top: 84px; }
  .left .gallery { grid-column: 3; }
  .right .gallery { grid-column: 1; }
  .snap { --k: 1; position: absolute; left: var(--x); top: var(--y); margin: 0; width: var(--w); transform: rotate(var(--r)); transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1), opacity 0.6s; transition-delay: calc(var(--i) * 0.14s); z-index: calc(5 - var(--i)); }
  .frame { position: relative; background: #ffffff; padding: 7px 7px 24px; box-shadow: 0 1px 2px rgba(40, 45, 52, 0.1), 0 16px 30px -18px rgba(40, 45, 52, 0.5); }
  .frame img { display: block; width: 100%; height: auto; }
  .snap:hover { transform: rotate(0deg) translateY(-4px) scale(1.03); z-index: 6; transition-delay: 0s; }
  .ring { position: absolute; inset: 7px 7px 24px; width: calc(100% - 14px); height: calc(100% - 31px); overflow: visible; pointer-events: none; }
  .ring path { fill: none; stroke: #f8c3bf; stroke-width: 2.2; stroke-linecap: round; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 1px rgba(59, 31, 30, 0.85)); }
  .note { position: absolute; left: var(--nx); width: calc(100% - var(--nx)); min-width: 120px; margin: 0; font-family: 'Caveat', var(--display); font-weight: 500; font-size: clamp(20px, 1.9vw, 25px); line-height: 0.95; color: var(--sketch); text-align: left; filter: url(#pencil); transform: rotate(calc(var(--r) * -0.6)); }
  .note.top { bottom: calc(100% + 34px); }
  .note.bottom { top: calc(100% + 36px); }
  .arrow { position: absolute; left: 22px; width: 36px; height: 32px; overflow: visible; fill: none; stroke: var(--sketch); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .arrow .pass { stroke-width: 1; opacity: 0.55; }
  .note.top .arrow { top: calc(100% + 2px); }
  .note.bottom .arrow { bottom: calc(100% + 2px); transform: scaleY(-1); }
    .word { white-space: nowrap; }
  .ch { display: inline-block; }
  .ready .ch { clip-path: inset(-30% 100% -30% -30%); opacity: 0.3; transition: clip-path 0.16s linear, opacity 0.3s ease; transition-delay: calc(var(--t0) + var(--d)); }
  .ready .inked .ch { clip-path: inset(-30% -30% -30% -30%); opacity: 1; }
  .arrow path { stroke-dasharray: 60; stroke-dashoffset: 0; transition: stroke-dashoffset 0.7s ease; }
  .ready .row:not(.inked) .arrow path { stroke-dashoffset: 60; }
  .ready .inked .arrow path { stroke-dashoffset: 0; transition-delay: calc(var(--t0) + var(--wd)); }
  .ready .inked .arrow .pass { transition-delay: calc(var(--t0) + var(--wd) + 0.12s); }
  .ready .row:not(.seen) .snap { opacity: 0; transform: translateY(26px) rotate(calc(var(--r) * 3)); }
  .left .cta :global(.cta) { justify-content: flex-end; }

  .ready .row { transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1); }
  .ready .row:not(.seen) { opacity: 0.22; transform: translateY(14px); }

  @media (max-width: 900px) {
    .road { padding-bottom: 120px; }
    .row { grid-template-columns: 52px 1fr; }
    .lane { grid-column: 1; }
    .left .body, .right .body { grid-column: 2; text-align: left; justify-self: start; }
    .left .node { left: 16px; }
    .right .node { left: 34px; }
    .left .sign, .right .sign { left: 8px; right: auto; }
    .left .links { justify-content: flex-start; }
    .left.aside .text { margin-left: 0; }
    .left .cta :global(.cta) { justify-content: flex-start; }
    .row + .row { margin-top: 44px; }
    .walker .you { display: none; }
    .left .gallery, .right .gallery { grid-column: 2; grid-row: 2; height: auto; aspect-ratio: auto; max-width: none; margin-top: 0; padding: 70px 0 60px; display: flex; flex-direction: column; gap: 96px; }
    .snap { --k: 1; position: relative; left: auto; top: auto; width: min(calc(var(--wpx) * 1.05), 82%); }
    .snap:nth-child(even) { align-self: flex-end; }
    .note { font-size: 23px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ready .row, .node, .snap, .arrow path, .ready .ch { transition: none; }
    .ready .row:not(.seen) .snap { opacity: 1; transform: rotate(var(--r)); }
    .arrow path, .ready .row .arrow path { stroke-dashoffset: 0; }
    .ready .ch { clip-path: none; opacity: 1; }
    .ready .row:not(.seen) { opacity: 1; transform: none; }
  }
</style>
