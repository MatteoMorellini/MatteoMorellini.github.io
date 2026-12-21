<script>
  // Live flights over the landing page. The first screen is treated as a window on the sky above Trento,
  // 120 km along its longer side, centred on the city. Every real airliner inside it whose route is known (from the relay,
  // sky-relay/, data from adsb.lol) drifts parallel to its route, sped up ×10; the data is polled every
  // 30 s, so aircraft that enter the window appear as they arrive. Clicking one shows its scheduled
  // route (from adsbdb, kept by the relay only if the aircraft lies near that route), with rays toward the
  // departure and arrival airports. Positions are real when a plane appears; after that they are dead
  // reckoned from its speed and route. A plane that has been shown is never shown again in the visit,
  // since fresh data would put it back where it really is, behind its sped-up self.
  // The map is north-up. On a phone, the compass needle turns it with the device: a page can only read the
  // compass after a tap (iOS asks for permission then), so it is never requested on its own.
  import { onMount, tick } from 'svelte';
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
  let trigger, info;
  const used = new Set();
  let fetching = false, raf = 0, visible = false, alive = true, last = -Infinity;
  const reduce = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- the compass: `turn` is the bearing of the top of the screen, 0 while the map is north-up
  let compass = $state('none'); // none (not a phone) | off | on
  let turn = $state(0);
  let aimed = 0, heard = false; // the latest reading, and whether there has been one
  const following = $derived(compass === 'on');
  const RAD = Math.PI / 180;
  // km east and north of Trento → px on the screen
  function place(e, n) {
    const a = turn * RAD, c = Math.cos(a), s = Math.sin(a);
    return { x: W / 2 + (e * c - n * s) * scale(), y: H / 2 - (e * s + n * c) * scale() };
  }
  const up = (bearing) => bearing - turn; // a bearing, in degrees, as an angle from the top of the screen
  function reading(e) {
    // iOS gives the bearing of the top of the phone; elsewhere alpha runs the other way, from north if absolute
    const b = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (b == null || b < 0) return;
    heard = true;
    aimed = b + (screen.orientation?.angle ?? window.orientation ?? 0); // the page itself may have turned
    if (reduce) turn = aimed;
  }
  const SENSORS = ['deviceorientation', 'deviceorientationabsolute'];
  function unfollow() {
    SENSORS.forEach((s) => removeEventListener(s, reading));
    compass = 'off';
    aimed = 0;
    if (reduce) turn = 0;
  }
  async function follow() {
    if (following) return unfollow();
    try {
      const ask = DeviceOrientationEvent.requestPermission;
      if (ask && (await ask.call(DeviceOrientationEvent)) !== 'granted') return;
    } catch { return; }
    heard = false;
    SENSORS.forEach((s) => addEventListener(s, reading));
    compass = 'on';
    setTimeout(() => { if (following && !heard) unfollow(); }, 2500); // no compass in this device
    last = -Infinity;
    refill(); // planes just outside the screen can now turn into view
  }

  const scale = () => Math.max(W, H) / SPAN_KM; // px per km
  const pos = (p, t = now) => {
    const dt = reduce ? 0 : (((p.hold ?? t) - p.t0) / 1000) * SPEED;
    const r = p.trk * RAD, v = p.kn * KN;
    const e = p.x0 + Math.sin(r) * v * dt, n = p.y0 + Math.cos(r) * v * dt;
    return { e, n, ...place(e, n) };
  };
  // an open flight holds still while it's read, then carries on from where it stopped
  function close() {
    const p = planes.find((q) => q.id === sel);
    if (p && p.hold != null) { p.t0 += performance.now() - p.hold; p.hold = null; }
    sel = null;
  }
  async function pick(p, event) {
    const again = sel === p.id;
    close();
    if (again) return;
    p.hold = performance.now();
    sel = p.id;
    trigger = event.currentTarget;
    if (event.detail === 0) {
      await tick();
      info?.focus();
    }
  }
  const inside = (x, y, m = 0) => x > -m && x < W + m && y > -m && y < H + m;
  // while the map turns, a plane beside the screen may come back: keep all those within reach of its corners
  const near = (x, y, m) => (turn || following ? Math.hypot(x - W / 2, y - H / 2) < Math.hypot(W, H) / 2 + m : inside(x, y, m));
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
        .filter(Boolean)
        .map((a) => ({ ...a, ...place(a.x0, a.y0) }))
        // one hidden under the avoided element now is left for a later poll, once it has moved out
        .filter((a) => near(a.x, a.y, -12) && !covered(a.x, a.y));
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
    const dt = Math.min(100, t - now);
    now = t;
    // ease toward the compass along the shorter way round, which also steadies its noise
    const off = ((((aimed - turn) % 360) + 540) % 360) - 180;
    if (off) turn = Math.abs(off) < 0.05 ? aimed : turn + off * (1 - Math.exp(-dt / 160));
    let left = false;
    for (const p of planes) {
      if (p.gone) continue;
      const q = pos(p, t);
      if (!near(q.x, q.y, 40)) { p.gone = true; left = true; }
    }
    if (left) planes = planes.filter((p) => !p.gone);
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }
  function start() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

  onMount(() => {
    if (window.isSecureContext && 'DeviceOrientationEvent' in window && matchMedia('(hover: none) and (pointer: coarse)').matches) compass = 'off';
    // if the area had no size when the hero came into view, fetch as soon as it gets one
    const size = () => { const b = box.getBoundingClientRect(), was = W; W = b.width; H = b.height; if (!was && W) refill(); };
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
    const key = (e) => {
      if (e.key !== 'Escape' || !sel) return;
      if (document.activeElement?.closest('.hsky-top .card')) trigger?.focus({ preventScroll: true });
      close();
    };
    const away = (e) => { if (sel && !e.target.closest?.('.hsky .pl, .hsky-top .card')) close(); };
    const focusAway = (e) => {
      if (sel && e.target !== trigger && !e.target.closest('.hsky-top .card')) close();
    };
    addEventListener('keydown', key);
    addEventListener('pointerdown', away);
    addEventListener('focusin', focusAway);
    // let the page settle first: the flights are background, not the first thing to load
    const poll = setInterval(refill, POLL_MS);
    return () => {
      alive = false; SENSORS.forEach((s) => removeEventListener(s, reading)); clearInterval(poll); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', vis); removeEventListener('keydown', key); removeEventListener('pointerdown', away);
      removeEventListener('focusin', focusAway);
    };
  });

  // A plane keeps its real position and flies parallel to its scheduled route: in the direction of the
  // great circle between its two airports, at the point of it nearest the plane. Its line runs straight
  // through it, departure behind and arrival ahead (real flights sit 10–90 km off the direct line, on
  // airways). A route more than 150 km away from the plane is taken as stale and the flight is skipped.
  // If the real track points back toward
  // the listed departure, the database has the legs the other way round, and they are swapped.
  function aim(a) {
    const here = geo({ e: a.x0, n: a.y0 });
    const deg = (x) => ((x * 180) / Math.PI + 360) % 360;
    const off = (b) => Math.abs(((a.trk - b + 540) % 360) - 180);
    let route = a.route;
    if (off(deg(bearing(here, route.to))) > 100 && off(deg(bearing(here, route.from))) < 80) route = { ...route, from: route.to, to: route.from };
    const on = nearestOnRoute(route.from, route.to, here);
    if (km(on, here) > 150) return null;
    return { ...a, route, trk: deg(bearing(on, route.to)) };
  }
  // the point of the great circle from A to B nearest to P (all { lat, lon } in degrees)
  function nearestOnRoute(A, B, P) {
    const r = Math.PI / 180;
    const ang = (u, v) => 2 * Math.asin(Math.sqrt(Math.sin(((v.lat - u.lat) * r) / 2) ** 2 + Math.cos(u.lat * r) * Math.cos(v.lat * r) * Math.sin(((v.lon - u.lon) * r) / 2) ** 2));
    const d13 = ang(A, P), t13 = bearing(A, P), t12 = bearing(A, B);
    const xt = Math.asin(Math.sin(d13) * Math.sin(t13 - t12));
    const at = Math.min(ang(A, B), Math.max(0, Math.acos(Math.min(1, Math.cos(d13) / Math.cos(xt)))));
    const f1 = A.lat * r, l1 = A.lon * r;
    const f2 = Math.asin(Math.sin(f1) * Math.cos(at) + Math.cos(f1) * Math.sin(at) * Math.cos(t12));
    const l2 = l1 + Math.atan2(Math.sin(t12) * Math.sin(at) * Math.cos(f1), Math.cos(at) - Math.sin(f1) * Math.sin(f2));
    return { lat: f2 / r, lon: l2 / r };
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
  function ray(q, ap, dir) {
    const { x: ax, y: ay } = place((ap.lon - TRENTO.lon) * 111.32 * Math.cos(TRENTO.lat * RAD), (ap.lat - TRENTO.lat) * 111.32);
    if (inside(ax, ay, -8)) return { x: ax, y: ay, at: true };
    const b = up(dir) * RAD, dx = Math.sin(b), dy = -Math.cos(b);
    let t = Infinity;
    if (dx > 0) t = Math.min(t, (W - 16 - q.x) / dx); if (dx < 0) t = Math.min(t, (16 - q.x) / dx);
    if (dy > 0) t = Math.min(t, (H - 28 - q.y) / dy); if (dy < 0) t = Math.min(t, (28 - q.y) / dy);
    return { x: q.x + dx * t, y: q.y + dy * t, at: false };
  }
  const shown = $derived(planes.filter((p) => !p.gone));
  const S = $derived(shown.find((p) => p.id === sel) ?? null);
  const SQ = $derived(S ? pos(S) : null);
  // one straight line through the plane: arrival ahead along its heading, departure behind
  const rays = $derived(S?.route && SQ ? { from: ray(SQ, S.route.from, S.trk + 180), to: ray(SQ, S.route.to, S.trk) } : null);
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
    const cw = Math.min(300, W - 16);
    const x = SQ.x + 18 + cw > W - 8 ? SQ.x - 18 - cw : SQ.x + 18;
    // Keep the card on the same side of the plane when the source notes expand.
    const y = SQ.y > H / 2 ? SQ.y - 18 - cardH : SQ.y + 18;
    return { x: Math.min(Math.max(x, 8), W - 8 - cw), y: Math.min(Math.max(y, 8), H - 8 - cardH) };
  });
  const labelPos = (r) => ({ anchor: r.x > W * 0.66 ? 'end' : r.x < W * 0.34 ? 'start' : 'middle', dy: r.y < 40 ? 14 : r.y > H - 40 ? -14 : 0 });
</script>

<div class="hsky" bind:this={box} aria-label="Flights near Trento">
  {#if W}
    <svg width={W} height={H} class="air" aria-hidden="true">
      <defs>
        {#each shown as p (p.id)}
          {@const q = pos(p)}
          {@const r = up(p.trk) * RAD}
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
        {@const r = up(p.trk) * RAD}
        <line class="trail" x1={q.x - Math.sin(r) * 110} y1={q.y + Math.cos(r) * 110} x2={q.x} y2={q.y} stroke="url(#tr-{p.id})" />
      {/each}
    </svg>
    {#each shown as p (p.id)}
      {@const q = pos(p)}
      <button class="pl" class:on={sel === p.id} style:left="{q.x}px" style:top="{q.y}px" onclick={(event) => pick(p, event)}
        aria-label="Flight {p.cs}{p.route ? `, ${p.route.from.city} to ${p.route.to.city}` : ''}. Show details" aria-expanded={sel === p.id}>
        <svg viewBox="-12 -12 24 24" style:transform="rotate({up(p.trk)}deg)" aria-hidden="true">
          <path d={PLANE} />
        </svg>
        <span class="cs">{p.cs}</span>
      </button>
    {/each}
  {/if}
</div>

{#if compass !== 'none' && shown.length}
  <button class="needle" class:on={following} onclick={follow} aria-pressed={following} aria-label="Turn the flights with your phone, using its compass">
    <svg viewBox="-18 -18 36 36" aria-hidden="true">
      <circle r="17" />
      <g style:transform="rotate({up(0)}deg)"><path d="M0 -8 L3.4 3 L0 1.2 L-3.4 3 Z" /><text y="12.5" text-anchor="middle">N</text></g>
    </svg>
  </button>
{/if}

<!-- above the text and Fig. 0, only while a flight is open: its airport labels and its card -->
<div class="hsky-top" aria-live="polite">
  {#if rays}
    {#each [['from', rays.from, S.route.from], ['to', rays.to, S.route.to]] as [k, rr, ap]}
      {@const lp = labelPos(rr)}
      <span class="tag" style:left="{rr.x}px" style:top="{rr.y + lp.dy}px"
        style:transform="translate({lp.anchor === 'end' ? '-100%' : lp.anchor === 'middle' ? '-50%' : '0'}, -50%)">{k} {ap.city} <span class="iata">{ap.iata}</span></span>
    {/each}
  {/if}
  {#if S && SQ}
    {@const R = S.route}
    <div class="card" role="dialog" aria-label="Flight {S.cs}, {R.from.city} to {R.to.city}" bind:offsetHeight={cardH} style:left="{cardPos.x}px" style:top="{cardPos.y}px">
      <p class="who"><span class="airline">{R.airline || 'Flight'}</span><span class="cs2">{S.cs}</span></p>
      <div class="route" style:--done="{progress(S) * 100}%">
        <b class="code">{R.from.iata}</b>
        <div class="track" aria-hidden="true"><svg viewBox="-12 -12 24 24"><path d={PLANE} /></svg></div>
        <b class="code">{R.to.iata}</b>
        <span class="city from">{R.from.city}</span>
        <span class="city to">{R.to.city}</span>
      </div>
      <dl class="facts">
        <div><dt>Altitude</dt><dd>{fmt(Math.round(S.alt / 10) * 10)} m</dd></div>
        <div><dt>Speed</dt><dd>{fmt(Math.round((S.kn * 1.852) / 10) * 10)} km/h</dd></div>
        <div><dt>Airport distance</dt><dd>{fmt(Math.round(km(R.from, R.to) / 10) * 10)} km</dd></div>
      </dl>
      <details>
        <summary bind:this={info}>About the flight data</summary>
        {#if reduce}
          <p>Positions near Trento refresh every {POLL_MS / 1000} seconds. With reduced motion on, planes stay still between updates.</p>
        {:else}
          <p>Each plane starts at a reported position and moves at {SPEED}× speed in the direction of the route between its airports. The path is approximate.</p>
        {/if}
        <p>Positions from <a href="https://adsb.lol/">adsb.lol</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>), routes from <a href="https://www.adsbdb.com/">adsbdb</a>.</p>
      </details>
    </div>
  {/if}
</div>

<style>
  .hsky { position: absolute; inset: 0 0 auto 0; height: min(100%, 100svh); z-index: 0; pointer-events: none; overflow: hidden; }
  .hsky-top { position: absolute; inset: 0 0 auto 0; height: min(100%, 100svh); z-index: 3; pointer-events: none; overflow: hidden; }
  .tag { position: absolute; white-space: nowrap; font-family: var(--mono); font-size: 11px; letter-spacing: 0.02em; color: var(--ink-2); background: color-mix(in srgb, var(--bg) 88%, transparent); padding: 2px 5px; border-radius: 4px; }
  .tag .iata { color: var(--muted); }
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

  /* on phones only: turns the map with the device. 44 px to touch, 36 to see */
  .needle { position: absolute; z-index: 2; top: 10px; right: 12px; width: 44px; height: 44px; padding: 4px; border: 0; background: none; color: var(--muted); cursor: pointer; animation: in 1.2s ease both; }
  .needle svg { display: block; width: 36px; height: 36px; overflow: visible; }
  .needle circle { fill: var(--bg); stroke: var(--line); }
  .needle path { fill: currentColor; }
  .needle text { font-family: var(--mono); font-size: 8.5px; fill: currentColor; }
  .needle.on { color: var(--ink); }
  .needle.on circle { stroke: var(--ink); }

  .card { position: absolute; pointer-events: auto; width: min(300px, calc(100% - 16px)); box-sizing: border-box; padding: 14px 18px 14px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 18px 36px -20px rgba(21, 26, 31, 0.45); color: var(--ink-2); }
  .card { max-height: calc(100% - 16px); overflow: auto; }
  .card p { margin: 0; }
  .who { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .airline { font-size: 15px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cs2 { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--faint); }
  /* codes on either side of the trip line; cities under them, never wrapping */
  .route { display: grid; grid-template-columns: auto 1fr auto; align-items: center; column-gap: 12px; row-gap: 2px; margin: 12px 0 14px; }
  .code { font-family: var(--display); font-weight: 400; font-size: 38px; line-height: 1; letter-spacing: 0.01em; color: var(--ink); }
  .city { font-size: 13px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .city.from { grid-row: 2; grid-column: 1 / 3; justify-self: start; }
  .city.to { grid-row: 2; grid-column: 2 / 4; justify-self: end; text-align: right; }
  /* flown: solid; left: dotted; a small ring marks each airport, the plane sits where it is now */
  .track { position: relative; height: 1px; margin: 0 2px;
    background: linear-gradient(to right, var(--ink-2) var(--done), transparent var(--done)),
      repeating-linear-gradient(to right, var(--faint) 0 2px, transparent 2px 6px); }
  .track::before, .track::after { content: ''; position: absolute; top: -3px; width: 5px; height: 5px; border-radius: 50%; box-sizing: border-box; border: 1.2px solid var(--ink-2); background: var(--surface); }
  .track::before { left: -3px; background: var(--ink-2); }
  .track::after { right: -3px; }
  .track svg { position: absolute; left: var(--done); top: 0; width: 18px; height: 18px; transform: translate(-50%, -50%) rotate(90deg); }
  .track path { fill: var(--ink); stroke: var(--surface); stroke-width: 2.2; paint-order: stroke; }
  .facts { display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; margin: 0; padding-top: 12px; border-top: 1px solid var(--line-soft); }
  .facts dt { font-family: var(--mono); font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--faint); }
  .facts dd { margin: 2px 0 0; font-size: 15px; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  details { margin-top: 8px; color: var(--muted); font-size: 14px; line-height: 1.4; }
  summary { cursor: pointer; padding-block: 4px; }
  summary:hover { color: var(--ink); }
  .card details p { margin-top: 8px; }

  @media (prefers-reduced-motion: reduce) { .pl, .needle { animation: none; } }
</style>
