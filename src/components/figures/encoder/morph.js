// The moves between the levels of Fig. 2. Nothing is cross-faded: the clicked element opens up and becomes the
// next level, the objects both levels share travel from one place to the other, and the rest of the new level is
// then built around them. Each move is a pure function of a progress p in [0, 1], so zooming out is the same move
// played backwards and a move can turn round half-way.
//
// Markup used by the levels:
//   data-m="key"            an object shared with a neighbouring level (or a part this file looks up)
//   data-in="0.6"           a part of the new level and the progress at which it starts to appear
//   data-fx="up|down|left|right|rise"   how it appears: a wipe in that direction, or a short rise (default)
//   data-d="0.2"            how long that takes, in progress
//   data-x                  a label that would be cut when the picture opens at the target: it leaves first
const NS = 'http://www.w3.org/2000/svg';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const win = (p, a, b, f = ease) => f(clamp((p - a) / (b - a)));

// ---- colours, as [r, g, b, a]
function rgba(s) {
  const m = /^rgba?\(([^)]+)\)/.exec(s ?? '');
  if (!m) return [0, 0, 0, 0];
  const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [v[0], v[1], v[2], v[3] ?? 1];
}
const css = (c) => `rgba(${c[0].toFixed(1)},${c[1].toFixed(1)},${c[2].toFixed(1)},${c[3].toFixed(3)})`;
function mix(a, b, t) {
  if (!a[3]) a = [b[0], b[1], b[2], 0];
  if (!b[3]) b = [a[0], a[1], a[2], 0];
  return a.map((v, i) => lerp(v, b[i], t));
}
const flat = (c, bg) => [0, 1, 2].map((i) => lerp(bg[i], c[i], c[3])).concat(1); // c painted over bg

const mixBox = (A, B, t) => ({ x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), w: lerp(A.w, B.w, t), h: lerp(A.h, B.h, t) });

export function createMove(from, { stage, parent, child, mid, over, head, vertical }) {
  const S = stage.getBoundingClientRect();
  const W = S.width, H = S.height;
  const FULL = { x: 0, y: 0, w: W, h: H };
  const BG = rgba(getComputedStyle(stage).backgroundColor);
  const touched = new Set();
  const extra = []; // nodes added to the stage, removed at the end
  const steps = []; // functions of p

  const put = (el, prop, v) => { touched.add(el); el.style.setProperty(prop, v); };
  const hide = (...els) => els.flat().forEach((el) => el && put(el, 'visibility', 'hidden'));
  const $ = (root, q) => root.querySelector(q);
  const $$ = (root, q) => [...root.querySelectorAll(q)];

  // geometry in stage pixels, without the stroke, and the paint of an element
  function look(el) {
    const cs = getComputedStyle(el);
    if (!(el instanceof SVGElement)) {
      const r = el.getBoundingClientRect();
      return { x: r.left - S.left, y: r.top - S.top, w: r.width, h: r.height, r: 0, fill: rgba(cs.backgroundColor), stroke: [0, 0, 0, 0], sw: 0 };
    }
    const b = el.getBBox(), m = el.getCTM(), o = el.ownerSVGElement.getBoundingClientRect();
    return {
      x: b.x * m.a + m.e + o.left - S.left, y: b.y * m.d + m.f + o.top - S.top, w: b.width * m.a, h: b.height * m.d,
      r: el.tagName === 'circle' ? b.width / 2 : parseFloat(cs.rx) || 0,
      fill: rgba(cs.fill), stroke: rgba(cs.stroke), sw: parseFloat(cs.strokeWidth) || 0,
    };
  }
  const add = (svg, tag) => svg.appendChild(document.createElementNS(NS, tag));
  function paint(n, b) {
    n.setAttribute('x', b.x); n.setAttribute('y', b.y);
    n.setAttribute('width', Math.max(0, b.w)); n.setAttribute('height', Math.max(0, b.h));
    if (b.r !== undefined) n.setAttribute('rx', b.r);
    if (b.fill) n.setAttribute('fill', css(b.fill));
    if (b.stroke) n.setAttribute('stroke', css(b.stroke));
    if (b.sw !== undefined) n.setAttribute('stroke-width', b.sw);
  }
  // a rectangle that is A at one end of the move and B at the other
  const between = (A, B, t, tc = t) => ({
    ...mixBox(A, B, t), r: lerp(A.r, B.r, t), sw: lerp(A.sw, B.sw, t), fill: mix(A.fill, B.fill, tc), stroke: mix(A.stroke, B.stroke, tc),
  });
  function travel(svg, a, b, time) {
    const A = look(a), B = look(b), n = add(svg, 'rect');
    hide(a, b);
    steps.push((p) => paint(n, between(A, B, time(p))));
  }

  // a strip of cells, upright or lying, moved and turned as one piece
  function strip(a, b, time) {
    const line = (els) => {
      const c = els.map(look), f = c[0], l = c.at(-1), up = l.y - f.y > l.x - f.x;
      const x1 = l.x + l.w, y1 = l.y + l.h;
      return { cx: (f.x + x1) / 2, cy: (f.y + y1) / 2, len: up ? y1 - f.y : x1 - f.x, th: up ? f.w : f.h, turn: up ? 90 : 0, fill: c.map((v) => v.fill) };
    };
    const A = line(a), B = line(b), n = a.length;
    hide(a, b);
    const g = add(over, 'g'), cells = a.map(() => add(g, 'rect'));
    steps.push((p) => {
      const t = time(p), len = lerp(A.len, B.len, t), th = lerp(A.th, B.th, t);
      g.setAttribute('transform', `translate(${lerp(A.cx, B.cx, t)} ${lerp(A.cy, B.cy, t)}) rotate(${lerp(A.turn, B.turn, t)})`);
      cells.forEach((c, i) => paint(c, { x: (i / n - 0.5) * len, y: -th / 2, w: len / n + 0.2, h: th, fill: mix(A.fill[i], B.fill[i], t) }));
    });
  }

  // ---- the target opens until it fills the stage
  function portal(el, t0, t1, tint) {
    const A = look(el);
    if (!A.stroke[3]) Object.assign(A, { stroke: A.fill, sw: 1.1 }); // a plain bar gets an outline as it opens
    const n = add(mid, 'rect');
    const B = { ...FULL, r: 14, sw: A.sw, fill: BG, stroke: [...A.stroke.slice(0, 3), 0] };
    const at = (p) => mixBox(A, FULL, win(p, t0, t1));
    hide($(parent, '.zt')); // the opening stands in for the target from here on
    steps.push((p) => {
      const t = win(p, t0, t1);
      paint(n, { ...between(A, B, t), fill: mix(A.fill, B.fill, win(p, t0, tint)) });
    });
    // the pulsing outline lets go of the target
    const pulses = $$(parent, '.pulse');
    const q = pulses.length ? look(pulses[0]) : null;
    if (q) {
      const o0 = +getComputedStyle(pulses[0]).opacity || 0.2;
      const ring = add(mid, 'rect');
      const pad = (q.w - A.w) / 2;
      hide(pulses);
      steps.push((p) => {
        const b = at(p);
        paint(ring, { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad, r: q.r, sw: q.sw, fill: [0, 0, 0, 0], stroke: q.stroke });
        ring.setAttribute('opacity', o0 * (1 - win(p, 0, 0.12)));
      });
    }
    return { A, at };
  }

  // ---- what surrounds the target, as seen by a camera moving in
  const place = (el, k, x, y, X, Y) => { // scale by k, taking the point (x, y) to (X, Y)
    put(el, 'transform-origin', '0 0');
    put(el, 'transform', `translate(${X - x * k}px, ${Y - y * k}px) scale(${k})`);
  };
  // the camera goes straight in: the opening covers the rest of the picture as it grows
  function approach({ A, at }, t1, zoom) {
    const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    steps.push((p) => {
      const b = at(p);
      place(parent, lerp(1, zoom, win(p, 0, t1)), cx, cy, b.x + b.w / 2, b.y + b.h / 2);
      put(parent, 'visibility', p >= t1 ? 'hidden' : 'visible');
    });
  }
  // the picture parts at the target, and each side is pushed out by the edge it touches
  function part(door, t0, t1, zoom, across) {
    const { A, at } = door;
    const twin = parent.cloneNode(true);
    const inputs = $$(parent, 'input');
    $$(twin, 'input').forEach((n, i) => (n.value = inputs[i].value));
    $$(twin, '[id]').forEach((n) => n.removeAttribute('id'));
    parent.after(twin);
    extra.push(twin);
    const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    put(parent, 'clip-path', across ? `inset(0 0 ${H - cy}px 0)` : `inset(0 ${W - cx}px 0 0)`);
    twin.style.clipPath = across ? `inset(${cy}px 0 0 0)` : `inset(0 0 0 ${cx}px)`;
    const labels = [...$$(parent, '[data-x]'), ...$$(twin, '[data-x]')];
    const zoomAt = (p) => lerp(1, zoom, win(p, t0, t1));
    steps.push((p) => {
      const b = at(p), k = zoomAt(p), gone = p >= t1;
      if (across) { place(parent, k, cx, A.y, cx, b.y); place(twin, k, cx, A.y + A.h, cx, b.y + b.h); }
      else { place(parent, k, A.x, cy, b.x, cy); place(twin, k, A.x + A.w, cy, b.x + b.w, cy); }
      put(parent, 'visibility', gone ? 'hidden' : 'visible');
      twin.style.visibility = gone ? 'hidden' : 'visible';
      const o = 1 - win(p, 0, 0.12);
      labels.forEach((l) => put(l, 'opacity', o));
    });
    return { zoomAt, cx, cy };
  }

  // ---- 0 -> 1: layer 21 opens, the stream that runs through it settles at the bottom, the branches grow from it
  function encoderToLayer() {
    const OPEN = 0.4;
    const door = portal($(parent, '.zt .b'), 0, OPEN, 0.3);
    const lanes = $$(parent, '[data-m="lane"]').map(look);
    const cam = part(door, 0, OPEN, 2, vertical);
    const band = $(child, '[data-m="band"]');
    const rows = $$(band, '.row:not(.flow)').map(look);
    const B = look($(band, '.band'));
    hide(band);
    const bandEl = add(mid, 'rect');
    // along the stream (u) and across it (v), whichever way it runs
    const U = vertical ? ['y', 'h'] : ['x', 'w'], V = vertical ? ['x', 'w'] : ['y', 'h'];
    const C = vertical ? cam.cx : cam.cy;
    const lines = lanes.map((l, i) => ({ l, row: rows[Math.round((i * (rows.length - 1)) / (lanes.length - 1))], n: add(mid, 'line') }));
    // class token last, so that it stays on top where lanes merge
    mid.appendChild(lines[0].n);
    // for a moment the stream is alone on the stage: its name travels with it
    const caption = $(child, '[data-m="stream"]');
    const name = over.appendChild(caption ? caption.cloneNode(true) : document.createElementNS(NS, 'text'));
    const N = caption && look(caption), base = caption && +caption.getAttribute('y') - caption.getBBox().y;
    if (caption) hide(caption);
    else { name.setAttribute('class', 'cap'); name.textContent = 'residual stream'; }
    const nameW = name.getComputedTextLength();
    steps.push((p) => {
      const d = door.at(p), k = cam.zoomAt(p), s = win(p, OPEN - 0.02, 0.6);
      const v = (l) => C + (l[V[0]] - C) * k; // lanes continue those outside the opening
      const lo = v(lanes[0]) - 8 * k, hi = v(lanes.at(-1)) + 8 * k;
      const box = { r: 5, sw: B.sw, fill: mix([...B.fill.slice(0, 3), 0], B.fill, s), stroke: mix([...B.stroke.slice(0, 3), 0], B.stroke, s) };
      box[U[0]] = lerp(d[U[0]], B[U[0]], s); box[U[1]] = lerp(d[U[1]], B[U[1]], s);
      box[V[0]] = lerp(lo, B[V[0]], s); box[V[1]] = lerp(hi - lo, B[V[1]], s);
      paint(bandEl, box);
      const seen = win(p, 0, 0.1);
      if (caption) { name.setAttribute('x', lerp(d.x + 16, N.x, win(p, 0, OPEN))); name.setAttribute('y', lerp(hi + 8, N.y + base, s)); }
      else { name.setAttribute('x', Math.min(box.x + box.w + 10, W - nameW - 8)); name.setAttribute('y', d.y + d.h / 2); }
      name.setAttribute('opacity', win(p, 0.22, 0.32) * (caption ? 1 : 1 - win(p, 0.48, 0.56)));
      for (const { l, row, n } of lines) {
        const u0 = lerp(d[U[0]], row[U[0]], s), u1 = lerp(d[U[0]] + d[U[1]], row[U[0]] + row[U[1]], s), c = lerp(v(l), row[V[0]], s);
        n.setAttribute(U[0] + '1', u0); n.setAttribute(U[0] + '2', u1);
        n.setAttribute(V[0] + '1', c); n.setAttribute(V[0] + '2', c);
        n.setAttribute('stroke', css(mix(l.stroke, row.stroke, s)));
        n.setAttribute('stroke-width', lerp(l.sw * k, row.sw, s));
        n.setAttribute('opacity', seen);
      }
    });
  }

  // ---- 1 -> 2: the card of head 11 opens; its attention pattern becomes the attention on the photo, its two
  // small OV bars become W_V and W_O
  function layerToHead() {
    const OPEN = 0.5;
    const cardEl = $(parent, '.zt .cardbg');
    const door = portal(cardEl, 0, OPEN, 0.4);
    const { A, at } = door;
    approach(door, OPEN, H / A.h);
    // the card's name and the link between its two bars have no counterpart: they leave at once, on the card
    const o = $(parent, 'svg').getBoundingClientRect();
    const tag = add(over, 'g');
    $$(parent, '.zt .hn, .zt .ovw').forEach((el) => {
      const c = tag.appendChild(el.cloneNode(true)), cs = getComputedStyle(el);
      c.style.fill = cs.fill; c.style.stroke = cs.stroke;
    });
    steps.push((p) => {
      const b = at(p);
      tag.setAttribute('transform', `translate(${o.left - S.left + b.x - A.x} ${o.top - S.top + b.y - A.y})`);
      tag.setAttribute('opacity', 1 - win(p, 0, 0.12));
    });
    const move = (p) => win(p, 0, OPEN);
    // the pattern, painted opaque so that nothing shows through it, then taken off tile by tile,
    // from the sky down to the water it looks at
    const photo = look($(child, '[data-m="photo"]'));
    const cells = $$(parent, '.zt [data-m="cell"]');
    const n = Math.round(Math.sqrt(cells.length));
    const photoGroup = $(child, '[data-m="photos"]');
    const tiles = cells.map((c, k) => {
      const i = Math.floor(k / n), j = k % n;
      const from = look(c);
      from.fill = flat(from.fill, A.fill);
      const to = { ...from, x: photo.x + (j * photo.w) / n, y: photo.y + (i * photo.h) / n, w: photo.w / n + 0.5, h: photo.h / n + 0.5 };
      return { from, to, node: add(over, 'rect'), t0: OPEN + 0.02 + ((3 * i + j) / (4 * n - 4)) * 0.14 };
    });
    steps.push((p) => {
      put(photoGroup, 'visibility', p > OPEN ? 'visible' : 'hidden');
      for (const t of tiles) {
        const b = between(t.from, t.to, move(p)), s = 1 - win(p, t.t0, t.t0 + 0.12);
        paint(t.node, { ...b, x: b.x + (b.w * (1 - s)) / 2, y: b.y + (b.h * (1 - s)) / 2, w: b.w * s, h: b.h * s });
      }
    });
    travel(over, $(parent, '.zt [data-m="wv"]'), $(child, '[data-m="wv"]'), move);
    travel(over, $(parent, '.zt [data-m="wo"]'), $(child, '[data-m="wo"]'), move);
  }

  // ---- 2 -> 3: the camera follows the OV matrix, which is the same matrix in both levels
  function headToSvd() {
    const MOVE = 0.58;
    const a = $(parent, '[data-m="ov"]'), b = $(child, '[data-m="ov"]');
    const cA = $$(a, '.c'), cB = $$(b, '.c');
    const fA = $(a, '.f'), fB = $(b, '.f');
    const A = look(fA), B = look(fB);
    const fills = cA.map((c, i) => [look(c).fill, look(cB[i]).fill]);
    const g = add(over, 'g');
    const n = Math.round(Math.sqrt(cA.length));
    const nodes = fills.map(([f], k) => {
      const c = add(g, 'rect');
      c.setAttribute('x', k % n); c.setAttribute('y', Math.floor(k / n));
      c.setAttribute('width', 1.02); c.setAttribute('height', 1.02);
      c.setAttribute('fill', css(f));
      return c;
    });
    // only the cells that differ need repainting (the slider of level 3 may hold back some components)
    const changed = fills.map((f, i) => [i, f]).filter(([, [f, h]]) => css(f) !== css(h));
    const frame = add(over, 'rect');
    const pulses = $$(parent, '.pulse');
    hide(a, b, pulses);
    steps.push((p) => {
      const t = win(p, 0, MOVE), box = mixBox(A, B, t);
      g.setAttribute('transform', `translate(${box.x} ${box.y}) scale(${box.w / n} ${box.h / n})`);
      for (const [i, [f, h]] of changed) nodes[i].setAttribute('fill', css(mix(f, h, t)));
      paint(frame, between(A, B, t));
      place(parent, box.w / A.w, A.x, A.y, box.x, box.y);
      put(parent, 'opacity', 1 - win(p, 0.22, 0.46));
      put(parent, 'visibility', p >= 0.46 ? 'hidden' : 'visible');
    });
  }

  // ---- 3 -> 4: the bar of component 7 opens; its two vectors become what it reads and what it writes, and the
  // amount it writes on this photo, a landbird on water, becomes that photo's point on the decision scale
  function svdToComponent() {
    const OPEN = 0.48;
    const door = portal($(parent, '.zt .b'), 0, OPEN, 0.26);
    const strips = ['r', 'w'].map((key) => [$$(parent, `[data-m="${key}"]`), $$(child, `[data-m="${key}"] > *`)]);
    const bar = $(parent, '.cb.target'), ring = $(child, '[data-m="ring"]');
    // measured and hidden before the picture is split in two, so that both halves leave them out
    strips.forEach(([a, b]) => strip(a, b, (p) => win(p, 0.1, 0.52)));
    travel(over, bar, ring, (p) => win(p, 0.06, 0.6));
    // stacked layout: the matrix sits right above the bar and would be cut in two
    if (vertical) approach(door, OPEN, 3);
    else part(door, 0, OPEN, 2, false);
  }

  // ---- the header of the old level leaves before anything else moves far
  const hdP = $(parent, '.hd');
  const ghost = hdP.cloneNode(true);
  head.appendChild(ghost);
  hide(hdP);
  steps.push((p) => {
    const o = 1 - win(p, 0, 0.16);
    ghost.style.opacity = o;
    ghost.style.visibility = o > 0 ? 'visible' : 'hidden';
  });

  [encoderToLayer, layerToHead, headToSvd, svdToComponent][from]();

  // ---- the parts of the new level, in the order in which they appear
  const FX = {
    up: (c) => `inset(calc(${100 * (1 - c)}% - ${40 * c}px) -40px -40px -40px)`,
    down: (c) => `inset(-40px -40px calc(${100 * (1 - c)}% - ${40 * c}px) -40px)`,
    right: (c) => `inset(-40px calc(${100 * (1 - c)}% - ${40 * c}px) -40px -40px)`,
    left: (c) => `inset(-40px -40px -40px calc(${100 * (1 - c)}% - ${40 * c}px))`,
  };
  const parts = $$(child, '[data-in]').map((el) => ({ el, t0: +el.dataset.in, d: +(el.dataset.d ?? 0.14), fx: el.dataset.fx ?? 'rise' }));
  parts.push({ el: $(child, '.hd'), t0: [vertical ? 0.56 : 0.34, 0.46, 0.42, vertical ? 0.42 : 0.34][from], d: 0.16, fx: 'rise' });
  steps.push((p) => {
    for (const { el, t0, d, fx } of parts) {
      const raw = clamp((p - t0) / d);
      put(el, 'visibility', raw > 0 ? 'visible' : 'hidden');
      if (raw === 0) continue;
      if (FX[fx]) put(el, 'clip-path', raw < 1 ? FX[fx](ease(raw)) : 'none');
      else { const c = easeOut(raw); put(el, 'opacity', c); put(el, 'transform', raw < 1 ? `translateY(${8 * (1 - c)}px)` : 'none'); }
    }
  });

  return {
    render(p) { for (const f of steps) f(p); },
    destroy() {
      for (const el of touched) for (const k of ['visibility', 'opacity', 'transform', 'transform-origin', 'clip-path']) el.style.removeProperty(k);
      extra.forEach((n) => n.remove());
      mid.replaceChildren(); over.replaceChildren(); head.replaceChildren();
    },
  };
}
