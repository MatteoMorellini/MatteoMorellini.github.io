<script>
  // Easter egg: "Trento, Italy" in the footer opens the live sky above Trento.
  // Data: adsb.lol (open ADS-B network, ODbL) through the relay in sky-relay/.
  // Each aircraft is [callsign, type, east km, north km, altitude m, ground speed kn, track °].
  let { url = '' } = $props();

  const SPEED = 30; // motion sped up ×30 from the snapshot
  const TRAIL_KM = 30;
  let open = $state(false);
  let status = $state('idle'); // idle | loading | ok | error
  let data = $state(null);
  let t0 = $state(0);
  let now = $state(0);
  let heading = $state(null);
  let vw = $state(1280), vh = $state(800);
  let raf = 0, orient = null, orientEvt = '';
  let closeBtn = $state(null);
  let opener = $state(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function load() {
    status = 'loading';
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      data = await r.json();
      status = 'ok';
    } catch {
      status = 'error';
    }
    t0 = now = performance.now();
  }
  function animate() {
    cancelAnimationFrame(raf);
    if (reduce) return;
    const tick = () => { now = performance.now(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  async function show() {
    vw = innerWidth; vh = innerHeight;
    open = true;
    startCompass();
    await load();
    animate();
    closeBtn?.focus();
  }
  async function replay() { await load(); animate(); }
  function close() {
    open = false;
    cancelAnimationFrame(raf);
    if (orient) { removeEventListener(orientEvt, orient); orient = null; }
    heading = null;
    opener?.focus();
  }
  function startCompass() {
    if (orient || typeof DeviceOrientationEvent === 'undefined') return;
    orient = (e) => {
      const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
      if (h == null) return;
      const screenAngle = screen.orientation?.angle ?? 0;
      heading = (h + screenAngle) % 360;
    };
    orientEvt = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    const listen = () => addEventListener(orientEvt, orient);
    // iOS asks for permission, and only from a tap: this runs inside the click on "Trento, Italy".
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((r) => r === 'granted' && listen()).catch(() => {});
    } else listen();
  }
  function onKey(e) { if (open && e.key === 'Escape') close(); }

  const S = $derived(Math.min(vw, vh) / 2 / 85); // px per km: 85 km fits the shorter side
  const rot = $derived(heading == null ? 0 : -heading);
  const planes = $derived.by(() => {
    if (!data) return [];
    const el = reduce ? 6 : (now - t0) / 1000;
    return data.aircraft.map(([c, t, x, y, alt, gs, trk]) => {
      const rad = (trk * Math.PI) / 180, sx = Math.sin(rad), cy = Math.cos(rad);
      const d = ((gs * 1.852) / 3600) * el * SPEED, tail = Math.max(0, d - TRAIL_KM);
      return {
        c: c || '—', t, trk, alt: alt.toLocaleString('en-GB') + ' m',
        x: (x + d * sx) * S, y: -(y + d * cy) * S,
        tx: (x + tail * sx) * S, ty: -(y + tail * cy) * S,
        len: (d - tail) * S,
      };
    });
  });
  const stamp = $derived(
    data ? new Date(data.now).toLocaleString('en-GB', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '',
  );
</script>

<svelte:window onkeydown={onKey} onresize={() => { vw = innerWidth; vh = innerHeight; }} />

{#if url}
  <button type="button" class="look" bind:this={opener} onclick={show} title="Look up">Trento, Italy</button>
{:else}
  <span>Trento, Italy</span>
{/if}

{#if open}
  <div class="sky" role="dialog" aria-modal="true" aria-label="Aircraft above Trento right now">
    <div class="origin" style:transform="rotate({rot}deg)">
      {#each [25, 50, 75] as km}
        <div class="ring" style:left="{-km * S}px" style:top="{-km * S}px" style:width="{2 * km * S}px" style:height="{2 * km * S}px"></div>
        <div class="rl" style:top="{-km * S}px" style:transform="rotate({-rot}deg) translate(6px, 4px)">{km} km</div>
      {/each}
      <div class="north" style:top="{-80 * S}px">N</div>
      <div class="me"></div>
      <div class="city" style:transform="rotate({-rot}deg) translate(10px, -10px)">Trento</div>
      {#each planes as p}
        <div class="trail" style:left="{p.tx}px" style:top="{p.ty}px" style:width="{p.len}px" style:transform="rotate({p.trk - 90}deg)"></div>
        <div class="plane" style:left="{p.x}px" style:top="{p.y}px" style:transform="rotate({p.trk}deg)">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.8 0 1.3 1 1.3 2.2v5.6l8.2 4.6v2l-8.2-2.4v5l2.3 1.7v1.6L12 21l-3.6.8v-1.6l2.3-1.7v-5l-8.2 2.4v-2l8.2-4.6V3.7c0-1.2.5-2.2 1.3-2.2z" /></svg>
        </div>
        <div class="pl" style:left="{p.x}px" style:top="{p.y}px" style:transform="rotate({-rot}deg) translate(12px, -16px)">{p.c} <span>{p.alt}</span></div>
      {/each}
    </div>

    <div class="card">
      <div class="h">Above Trento right now</div>
      <p>
        {#if status === 'loading' && !data}
          Listening for aircraft…
        {:else if status === 'error'}
          The flight feed is not answering right now. Try again in a minute.
        {:else if data && data.aircraft.length === 0}
          No aircraft within {data.radiusKm} km at the moment.
        {:else if data}
          {data.aircraft.length} aircraft within {data.radiusKm} km, from public ADS-B data. {reduce ? 'Shown where they will be in three minutes.' : `Motion is sped up ×${SPEED}.`}
        {/if}
      </p>
      <div class="meta">Data: adsb.lol{stamp ? ` · ${stamp}` : ''} · {heading == null ? 'North is up' : 'Turning with your compass'}</div>
      <div class="btns">
        <button type="button" class="b dark" onclick={replay}>Refresh ↺</button>
        <button type="button" class="b" bind:this={closeBtn} onclick={close}>Close ✕</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .look { border: 0; background: none; padding: 12px 0; margin: -12px 0; font: inherit; color: inherit; cursor: pointer; text-decoration: underline dotted 1px; text-underline-offset: 4px; }
  .look:hover { color: var(--ink); }
  .sky { position: fixed; inset: 0; z-index: 50; overflow: hidden; pointer-events: none; background: rgba(250, 248, 243, 0.82); backdrop-filter: blur(3px); animation: fade 0.4s ease both; }
  @keyframes fade { from { opacity: 0; } }
  .origin { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transition: transform 0.25s linear; }
  .ring { position: absolute; box-sizing: border-box; border: 1px dashed rgba(26, 25, 22, 0.16); border-radius: 50%; }
  .rl { position: absolute; left: 0; transform-origin: 0 0; font-family: var(--mono); font-size: 10px; color: var(--faint); white-space: nowrap; }
  .north { position: absolute; left: 0; transform: translate(-50%, -150%); font-family: var(--mono); font-size: 11px; font-weight: 500; color: var(--ink); }
  .me { position: absolute; left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 50%; background: var(--ink); }
  .city { position: absolute; left: 0; top: 0; transform-origin: 0 0; font-family: var(--display); font-style: italic; font-size: 17px; color: var(--ink); }
  .trail { position: absolute; height: 1.5px; transform-origin: 0 50%; background: linear-gradient(90deg, rgba(31, 78, 140, 0), rgba(31, 78, 140, 0.55)); }
  .plane { position: absolute; width: 16px; height: 16px; margin: -8px 0 0 -8px; }
  .plane svg { display: block; fill: var(--ink); }
  .pl { position: absolute; transform-origin: 0 0; font-family: var(--mono); font-size: 10px; color: var(--ink-2); white-space: nowrap; }
  .pl span { color: var(--faint); }
  .card { position: absolute; left: 24px; bottom: 24px; max-width: 330px; pointer-events: auto; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px; box-shadow: 0 16px 40px rgba(26, 25, 22, 0.08); }
  .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .card p { margin: 8px 0 0; font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  .meta { margin-top: 10px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); }
  .btns { display: flex; gap: 8px; margin-top: 14px; }
  .b { min-height: 44px; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink); font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; }
  .b.dark { background: var(--ink); border-color: var(--ink); color: #fff; }
  @media (max-width: 520px) { .card { left: 12px; right: 12px; bottom: 12px; max-width: none; } }
</style>
