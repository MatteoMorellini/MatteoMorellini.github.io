<script>
  // Live flights over the landing page. The first screen is treated as a window on the sky above Trento,
  // 120 km along its longer side, centred on the city. Every real airliner inside it whose route is known (from the relay,
  // sky-relay/, data from adsb.lol) drifts along its real heading, sped up ×10; the data is polled every
  // 30 s, so aircraft that enter the window appear as they arrive. Clicking one shows its scheduled
  // route (from adsbdb, kept by the relay only if the aircraft lies near that route), with rays toward the
  // departure and arrival airports. Positions are real when a plane appears; after that they are dead
  // reckoned from its speed and heading. A plane that has been shown is never shown again in the visit,
  // since fresh data would put it back where it really is, behind its sped-up self.
  import { onMount } from 'svelte';
  // avoid: selector of an opaque element the planes pass behind; no plane starts hidden under it
  let { url = '', avoid = '' } = $props();

  const SPAN_KM = 120; // the longer side of the window: a 60 km radius around Trento
  const SPEED = 10;
  const POLL_MS = 30000;
  const KN = 1.852 / 3600; // knots → km per second

  let box = $state(null);
  let W = $state(0), H = $state(0);
  let planes = $state([]); // { id, cs, type, x0, y0, alt, kn, trk, route, t0, born, gone }
  let now = $state(0);
  let sel = $state(null);
  const used = new Set();
  let fetching = false, raf = 0, visible = false, alive = true, last = -Infinity;
  const reduce = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scale = () => Math.max(W, H) / SPAN_KM; // px per km
  const pos = (p, t = now) => {
    const dt = reduce ? 0 : (((p.hold ?? t) - p.t0) / 1000) * SPEED;
    const r = (p.trk * Math.PI) / 180, v = p.kn * KN;
    const e = p.x0 + Math.sin(r) * v * dt, n = p.y0 + Math.cos(r) * v * dt;
    return { e, n, x: W / 2 + e * scale(), y: H / 2 - n * scale() };
  };
  // an open flight holds still while it's read, then carries on from where it stopped
  function close() {
    const p = planes.find((q) => q.id === sel);
    if (p && p.hold != null) { p.t0 += performance.now() - p.hold; p.hold = null; }
    sel = null;
  }
  function pick(p) {
    const again = sel === p.id;
    close();
    if (again) return;
    p.hold = performance.now();
    sel = p.id;
  }
  const inside = (x, y, m = 0) => x > -m && x < W + m && y > -m && y < H + m;
  function covered(x, y) {
    const el = avoid && document.querySelector(avoid);
    if (!el || !box) return false;
    const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    return x > a.left - b.left - 30 && x < a.right - b.left + 30 && y > a.top - b.top - 30 && y < a.bottom - b.top + 30;
  }

  async function refill() {
    if (fetching || !url || !alive || !visible || !W || performance.now() - last < 15000) return;
    fetching = true;
    last = performance.now();
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      const t = performance.now();
      const cands = d.aircraft
        .map(([cs, type, e, n, alt, kn, trk]) => ({ cs, type, x0: e, y0: n, alt, kn, trk, route: d.routes?.[cs] ?? null }))
        // only flights whose route is known: the point of clicking one is to see where it's going
        .filter((a) => a.cs && a.route && (reduce || !used.has(a.cs)) && a.kn > 120)
        .map(aim)
        .map((a) => ({ ...a, x: W / 2 + a.x0 * scale(), y: H / 2 - a.y0 * scale() }))
        // one hidden under the avoided element now is left for a later poll, once it has moved out
        .filter((a) => inside(a.x, a.y, -12) && !covered(a.x, a.y));
      // with reduced motion nothing moves, so each poll simply shows where everything is now
      if (reduce) planes = [];
      for (const a of cands) {
        used.add(a.cs);
        planes.push({ ...a, id: a.cs, t0: t, born: t, gone: false });
      }
    } catch {
      /* the sky stays empty; try again later */
    }
    fetching = false;
  }

  function frame(t) {
    now = t;
    let left = false;
    for (const p of planes) {
      if (p.gone) continue;
      const q = pos(p, t);
      if (!inside(q.x, q.y, 40)) { p.gone = true; left = true; }
    }
    if (left) planes = planes.filter((p) => !p.gone);
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }
  function start() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

  onMount(() => {
    const size = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(box);
    // fetch as soon as the hero is on screen, and again when the reader comes back to it
    let onScreen = false;
    const wake = () => { visible = onScreen && !document.hidden; if (visible) { start(); refill(); } };
    const io = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; wake(); });
    io.observe(box);
    const vis = () => wake();
    document.addEventListener('visibilitychange', vis);
    const key = (e) => { if (e.key === 'Escape') close(); };
    const away = (e) => { if (sel && !e.target.closest?.('.hsky .pl, .hsky-top .card')) close(); };
    addEventListener('keydown', key);
    addEventListener('pointerdown', away);
    // let the page settle first: the flights are background, not the first thing to load
    const poll = setInterval(refill, POLL_MS);
    return () => {
      alive = false; clearInterval(poll); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', vis); removeEventListener('keydown', key); removeEventListener('pointerdown', away);
    };
  });

  // A plane keeps its real position but flies straight toward its arrival airport, so it moves along the
  // line drawn to it. If its real track points back toward the listed departure instead, the database
  // has the legs the other way round, and they are swapped.
  function aim(a) {
    const here = geo({ e: a.x0, n: a.y0 });
    const deg = (x) => ((x * 180) / Math.PI + 360) % 360;
    const off = (b) => Math.abs(((a.trk - b + 540) % 360) - 180);
    let route = a.route;
    if (off(deg(bearing(here, route.to))) > 100 && off(deg(bearing(here, route.from))) < 80) route = { ...route, from: route.to, to: route.from };
    return { ...a, route, trk: deg(bearing(here, route.to)) };
  }

  // initial great-circle bearing from a point (in km from Trento) to an airport
  const TRENTO = { lat: 46.0679, lon: 11.1211 };
  function geo(q) {
    return { lat: TRENTO.lat + q.n / 111.32, lon: TRENTO.lon + q.e / (111.32 * Math.cos((TRENTO.lat * Math.PI) / 180)) };
  }
  function bearing(a, b) {
    const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r);
    const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
    return Math.atan2(y, x);
  }
  // a ray from the plane toward an airport, ending at the airport if it is in the window, else at the edge
  function ray(q, ap) {
    const ax = W / 2 + (ap.lon - TRENTO.lon) * 111.32 * Math.cos((TRENTO.lat * Math.PI) / 180) * scale();
    const ay = H / 2 - (ap.lat - TRENTO.lat) * 111.32 * scale();
    if (inside(ax, ay, -8)) return { x: ax, y: ay, at: true };
    const b = bearing(geo(q), ap), dx = Math.sin(b), dy = -Math.cos(b);
    let t = Infinity;
    if (dx > 0) t = Math.min(t, (W - 16 - q.x) / dx); if (dx < 0) t = Math.min(t, (16 - q.x) / dx);
    if (dy > 0) t = Math.min(t, (H - 28 - q.y) / dy); if (dy < 0) t = Math.min(t, (28 - q.y) / dy);
    return { x: q.x + dx * t, y: q.y + dy * t, at: false };
  }
  const shown = $derived(planes.filter((p) => !p.gone));
  const S = $derived(shown.find((p) => p.id === sel) ?? null);
  const SQ = $derived(S ? pos(S) : null);
  const rays = $derived(S?.route && SQ ? { from: ray(SQ, S.route.from), to: ray(SQ, S.route.to) } : null);
  const fmt = (v) => v.toLocaleString('en-GB');
  const PLANE = 'M0 -10 L1.6 -3.2 L9 1.6 L9 3.2 L1.6 1.2 L1.2 7 L3.6 9 L3.6 10.2 L0 9.2 L-3.6 10.2 L-3.6 9 L-1.2 7 L-1.6 1.2 L-9 3.2 L-9 1.6 L-1.6 -3.2 Z';
  // great-circle distance in km between two { lat, lon }
  function km(a, b) {
    const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  // how far along its trip the plane is, by distance flown over distance flown plus distance left
  function progress(p) {
    const here = geo(pos(p)), done = km(p.route.from, here), left = km(here, p.route.to);
    return Math.min(0.96, Math.max(0.04, done / (done + left)));
  }
  let cardH = $state(170);
  const cardPos = $derived.by(() => {
    if (!SQ) return { x: 0, y: 0 };
    const cw = Math.min(252, W - 16);
    const x = SQ.x + 18 + cw > W - 8 ? SQ.x - 18 - cw : SQ.x + 18;
    const y = SQ.y + 18 + cardH > H - 8 ? SQ.y - 18 - cardH : SQ.y + 18;
    return { x: Math.min(Math.max(x, 8), W - 8 - cw), y: Math.min(Math.max(y, 8), H - 8 - cardH) };
  });
  const labelPos = (r) => ({ anchor: r.x > W * 0.66 ? 'end' : r.x < W * 0.34 ? 'start' : 'middle', dy: r.y < 40 ? 14 : r.y > H - 40 ? -14 : 0 });
</script>

<div class="hsky" bind:this={box} aria-label="Live flights over Trento">
  {#if W}
    <svg width={W} height={H} class="air" aria-hidden="true">
      <defs>
        {#each shown as p (p.id)}
          {@const q = pos(p)}
          {@const r = (p.trk * Math.PI) / 180}
          <linearGradient id="tr-{p.id}" gradientUnits="userSpaceOnUse" x1={q.x - Math.sin(r) * 110} y1={q.y + Math.cos(r) * 110} x2={q.x} y2={q.y}>
            <stop offset="0" stop-color="var(--ink)" stop-opacity="0" /><stop offset="1" stop-color="var(--ink)" stop-opacity="0.28" />
          </linearGradient>
        {/each}
      </defs>
      {#if rays}
        {#each [['from', rays.from], ['to', rays.to]] as [k, rr]}
          <g class="ray {k}">
            <line x1={SQ.x} y1={SQ.y} x2={rr.x} y2={rr.y} />
            {#if rr.at}<circle cx={rr.x} cy={rr.y} r="3.5" />{/if}
          </g>
        {/each}
      {/if}
      {#each shown as p (p.id)}
        {@const q = pos(p)}
        {@const r = (p.trk * Math.PI) / 180}
        <line class="trail" x1={q.x - Math.sin(r) * 110} y1={q.y + Math.cos(r) * 110} x2={q.x} y2={q.y} stroke="url(#tr-{p.id})" />
      {/each}
    </svg>
    {#each shown as p (p.id)}
      {@const q = pos(p)}
      <button class="pl" class:on={sel === p.id} style:left="{q.x}px" style:top="{q.y}px" onclick={() => pick(p)}
        aria-label="Flight {p.cs}{p.route ? `, ${p.route.from.city} to ${p.route.to.city}` : ''}. Show details" aria-expanded={sel === p.id}>
        <svg viewBox="-12 -12 24 24" style:transform="rotate({p.trk}deg)" aria-hidden="true">
          <path d={PLANE} />
        </svg>
        <span class="cs">{p.cs}</span>
      </button>
    {/each}
  {/if}
</div>

<!-- above the text and Fig. 0, only while a flight is open: its airport labels and its card -->
<div class="hsky-top" aria-live="polite">
  {#if rays}
    {#each [['from', rays.from, S.route.from], ['to', rays.to, S.route.to]] as [k, rr, ap]}
      {@const lp = labelPos(rr)}
      <span class="tag" style:left="{rr.x}px" style:top="{rr.y + lp.dy}px"
        style:transform="translate({lp.anchor === 'end' ? '-100%' : lp.anchor === 'middle' ? '-50%' : '0'}, -50%)">{k} {ap.city} <span class="code">{ap.iata}</span></span>
    {/each}
  {/if}
  {#if S && SQ}
    {@const R = S.route}
    <div class="card" role="dialog" aria-label="Flight {S.cs}, {R.from.city} to {R.to.city}" bind:offsetHeight={cardH} style:left="{cardPos.x}px" style:top="{cardPos.y}px">
      <p class="who">{R.airline || 'Flight'} <span>{S.cs}</span></p>
      <div class="route">
        <p class="end"><b>{R.from.iata}</b>{R.from.city}</p>
        <div class="track" style:--done="{progress(S) * 100}%" aria-hidden="true">
          <svg viewBox="-12 -12 24 24"><path d={PLANE} /></svg>
        </div>
        <p class="end to"><b>{R.to.iata}</b>{R.to.city}</p>
      </div>
      <p class="facts">{fmt(Math.round(S.alt / 10) * 10)} m up · {fmt(Math.round((S.kn * 1.852) / 10) * 10)} km/h · {fmt(Math.round(km(R.from, R.to) / 10) * 10)} km trip</p>
      <p class="src">Live position from adsb.lol, route from adsbdb. Shown 10× faster, flying straight to its destination.</p>
    </div>
  {/if}
</div>

<style>
  .hsky { position: absolute; inset: 0 0 auto 0; height: min(100%, 100svh); z-index: 0; pointer-events: none; overflow: hidden; }
  .hsky-top { position: absolute; inset: 0 0 auto 0; height: min(100%, 100svh); z-index: 3; pointer-events: none; overflow: hidden; }
  .tag { position: absolute; white-space: nowrap; font-family: var(--mono); font-size: 11px; letter-spacing: 0.02em; color: var(--ink-2); background: color-mix(in srgb, var(--bg) 88%, transparent); padding: 2px 5px; border-radius: 4px; }
  .tag .code { color: var(--muted); }
  .air { position: absolute; inset: 0; overflow: visible; }
  .trail { stroke-width: 1.4; stroke-linecap: round; }
  .ray line { stroke: var(--ink-2); stroke-width: 1; stroke-dasharray: 3 5; opacity: 0.7; }
  .ray circle { fill: var(--ink-2); }

  .pl { position: absolute; pointer-events: auto; display: flex; align-items: center; gap: 6px; margin: -12px 0 0 -12px; padding: 0; border: 0; background: none; cursor: pointer; color: var(--ink); opacity: 0.5; transition: opacity 0.25s; animation: in 1.2s ease both; }
  .pl:hover, .pl:focus-visible, .pl.on { opacity: 1; }
  .pl svg { width: 24px; height: 24px; flex: none; }
  .pl path { fill: currentColor; stroke: var(--bg); stroke-width: 1.6; paint-order: stroke; stroke-linejoin: round; }
  .cs { font-family: var(--mono); font-size: 10px; letter-spacing: 0.04em; color: var(--ink-2); background: color-mix(in srgb, var(--bg) 80%, transparent); padding: 1px 3px; border-radius: 3px; }
  @keyframes in { from { opacity: 0; } }

  .card { position: absolute; pointer-events: auto; width: min(296px, calc(100% - 16px)); box-sizing: border-box; padding: 14px 16px 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 16px 32px -18px rgba(26, 25, 22, 0.4); color: var(--ink-2); }
  .card p { margin: 0; }
  .who { font-size: 15px; color: var(--ink); }
  .who span { font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; color: var(--faint); margin-left: 4px; }
  .route { display: flex; align-items: flex-start; gap: 10px; margin: 10px 0 12px; }
  .end { display: flex; flex-direction: column; font-size: 13px; line-height: 1.25; color: var(--muted); max-width: 34%; }
  .end.to { text-align: right; }
  .end b { font-family: var(--display); font-weight: 400; font-size: 34px; line-height: 1; letter-spacing: 0.01em; color: var(--ink); margin-bottom: 2px; }
  /* the trip so far is solid, what is left is dotted; the plane sits where it is now */
  .track { position: relative; flex: 1; height: 1px; margin-top: 17px;
    background: linear-gradient(to right, var(--ink-2) var(--done), transparent var(--done)),
      repeating-linear-gradient(to right, var(--faint) 0 2px, transparent 2px 6px); }
  .track svg { position: absolute; left: var(--done); top: 0; width: 18px; height: 18px; transform: translate(-50%, -50%) rotate(90deg); }
  .track path { fill: var(--ink); stroke: var(--surface); stroke-width: 2; paint-order: stroke; }
  .facts { font-family: var(--mono); font-size: 11px; letter-spacing: 0.02em; color: var(--ink-2); padding-top: 10px; border-top: 1px solid var(--line-soft); }
  .src { margin-top: 6px !important; font-size: 12px; line-height: 1.35; color: var(--faint); }

  @media (prefers-reduced-motion: reduce) { .pl { animation: none; } }
</style>
