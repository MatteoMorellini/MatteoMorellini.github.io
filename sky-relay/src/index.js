// Relay between the portfolio and adsb.lol, a free, open (ODbL) ADS-B network.
// adsb.lol does not let web pages call it directly, so this Worker fetches the aircraft
// around Trento, keeps only what the page draws, and caches the answer for a few seconds
// so that visitors share one upstream request. adsb.lol sometimes rate-limits requests from
// Cloudflare's shared addresses (429), so a failed request is retried once, and if it still fails
// the last good answer (up to 15 minutes old) is served instead; its own timestamp says how old it is.
//
// For the few aircraft nearest Trento it also looks up the scheduled route (departure and arrival
// airports) in adsbdb.com, a free callsign database, and keeps it only if the aircraft actually lies
// near the line between the two airports. Routes are cached per callsign for hours.

const TRENTO = { lat: 46.0679, lon: 11.1211 };
const RADIUS_NM = 60; // about 111 km
const CACHE_SECONDS = 15;
const LAST_GOOD_SECONDS = 15 * 60;
const ROUTE_SECONDS = 12 * 3600;
const NO_ROUTE_SECONDS = 2 * 3600;
const MAX_ROUTE_LOOKUPS = 18; // the airline flights within about 90 km: the homepage shows 60 km, plus headroom
const UA = { 'User-Agent': 'portfolio-sky-relay (adsb.lol + adsbdb client)' };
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
        const sky = simplify(fresh.data);
        sky.routes = await routesFor(fresh.data, cache, request.url, ctx);
        body = JSON.stringify(sky);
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
      const r = await fetch(UPSTREAM, { headers: UA });
      if (r.ok) return { ok: true, data: await r.json() };
      error = `upstream ${r.status}`;
    } catch {
      error = 'upstream unreachable';
    }
  }
  return { ok: false, error };
}

// Scheduled routes for the airline flights nearest Trento: { callsign: { airline, from, to } }.
async function routesFor(data, cache, base, ctx) {
  const near = (data.ac ?? [])
    .filter((a) => typeof a.lat === 'number' && typeof a.alt_baro === 'number' && /^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test((a.flight || '').trim()))
    .map((a) => ({ cs: a.flight.trim(), lat: a.lat, lon: a.lon, d: km(a, TRENTO) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, MAX_ROUTE_LOOKUPS);
  const out = {};
  await Promise.all(near.map(async (a) => {
    const r = await routeOf(a.cs, cache, base, ctx);
    if (r && plausible(a, r)) out[a.cs] = r;
  }));
  return out;
}

async function routeOf(cs, cache, base, ctx) {
  const key = new Request(new URL(`/route/${cs}`, base).toString());
  const hit = await cache.match(key);
  if (hit) return hit.json();
  let route = null;
  try {
    const r = await fetch(`https://api.adsbdb.com/v0/callsign/${cs}`, { headers: UA });
    if (r.ok) {
      const fr = (await r.json())?.response?.flightroute;
      const ap = (x) => x && { iata: x.iata_code || x.icao_code, city: x.municipality || x.name, name: x.name, country: x.country_name, lat: x.latitude, lon: x.longitude };
      if (fr?.origin && fr?.destination) route = { airline: fr.airline?.name || '', from: ap(fr.origin), to: ap(fr.destination) };
    } else if (r.status >= 500 || r.status === 429) {
      return null; // try again on a later request, don't cache the failure
    }
  } catch {
    return null;
  }
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(route), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${route ? ROUTE_SECONDS : NO_ROUTE_SECONDS}` },
  })));
  return route;
}

// A callsign database can be out of date; keep the route only if the aircraft is near its path.
function plausible(a, r) {
  const o = { lat: r.from.lat, lon: r.from.lon }, d = { lat: r.to.lat, lon: r.to.lon };
  const direct = km(o, d);
  return km(o, a) + km(a, d) <= direct * 1.2 + 150;
}

function km(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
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
