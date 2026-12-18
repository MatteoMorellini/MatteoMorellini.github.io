// Relay between the portfolio and adsb.lol, a free, open (ODbL) ADS-B network.
// adsb.lol does not let web pages call it directly, so this Worker fetches the aircraft
// around Trento, keeps only what the page draws, and caches the answer for a few seconds
// so that visitors share one upstream request. adsb.lol sometimes rate-limits requests from
// Cloudflare's shared addresses (429), so a failed request is retried once, and if it still fails
// the last good answer (up to 15 minutes old) is served instead; its own timestamp says how old it is.

const TRENTO = { lat: 46.0679, lon: 11.1211 };
const RADIUS_NM = 60; // about 111 km
const CACHE_SECONDS = 15;
const LAST_GOOD_SECONDS = 15 * 60;
const UPSTREAM = `https://api.adsb.lol/v2/point/${TRENTO.lat}/${TRENTO.lon}/${RADIUS_NM}`;

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors });

    // One cache entry for everyone, whatever URL or query string was used.
    const cacheKey = new Request(new URL('/sky', request.url).toString());
    const lastKey = new Request(new URL('/sky-last-good', request.url).toString());
    const cache = caches.default;
    let body = await cache.match(cacheKey).then((r) => (r ? r.text() : null));

    if (body === null) {
      const fresh = await fetchUpstream();
      if (fresh.ok) {
        body = JSON.stringify(simplify(fresh.data));
        ctx.waitUntil(Promise.all([
          cache.put(cacheKey, new Response(body, { headers: { 'Cache-Control': `public, max-age=${CACHE_SECONDS}` } })),
          cache.put(lastKey, new Response(body, { headers: { 'Cache-Control': `public, max-age=${LAST_GOOD_SECONDS}` } })),
        ]));
      } else {
        body = await cache.match(lastKey).then((r) => (r ? r.text() : null));
        if (body === null) return json({ error: fresh.error }, 502, cors);
      }
    }
    return new Response(body, {
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_SECONDS}` },
    });
  },
};

async function fetchUpstream() {
  let error = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 600));
    try {
      const r = await fetch(UPSTREAM, { headers: { 'User-Agent': 'portfolio-sky-relay (adsb.lol client)' } });
      if (r.ok) return { ok: true, data: await r.json() };
      error = `upstream ${r.status}`;
    } catch {
      error = 'upstream unreachable';
    }
  }
  return { ok: false, error };
}

// Keep airborne aircraft with a position, as [callsign, type, east km, north km, altitude m, speed kn, track °].
export function simplify(data) {
  const kmPerDegLat = 111.32;
  const kmPerDegLon = 111.32 * Math.cos((TRENTO.lat * Math.PI) / 180);
  const aircraft = [];
  for (const a of data.ac ?? []) {
    if (typeof a.lat !== 'number' || typeof a.lon !== 'number') continue;
    if (a.alt_baro === 'ground' || typeof a.alt_baro !== 'number') continue;
    aircraft.push([
      (a.flight || a.r || a.hex || '').trim(),
      a.t || '',
      round((a.lon - TRENTO.lon) * kmPerDegLon),
      round((a.lat - TRENTO.lat) * kmPerDegLat),
      Math.round(a.alt_baro * 0.3048),
      Math.round(a.gs ?? 0),
      Math.round(a.track ?? a.true_heading ?? 0),
    ]);
  }
  return { now: data.now ?? Date.now(), radiusKm: Math.round(RADIUS_NM * 1.852), source: 'adsb.lol', aircraft };
}

function round(v) {
  return Math.round(v * 10) / 10;
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const headers = { Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
  if (allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
