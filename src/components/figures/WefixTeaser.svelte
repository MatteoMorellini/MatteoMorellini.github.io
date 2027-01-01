<script>
  // The first screen of the WεFix page, before the paper's title: the paper's story for a reader who has never heard of CLIP. One sparrow and one word
  // ("lake") go through the paper's own title: the bird on land and on water, What, Where, Why, Fix, then what it is for. Clicks only, no autoplay.
  // Real, all for Waterbirds with the LAION-2B ViT-L/14 backbone: the sparrow on water, its gradient maps and answers
  // (Fig. 3 of the paper); the same bird on land, pasted the way the benchmark makes its photos (a Places365 forest;
  // the unedited model said landbird on all 200 land backgrounds we tried); the probabilities, a softmax over the two
  // classes at CLIP's own temperature; the words, four of the six ranked highest for waterbirds (Fig. 3) and four of the
  // five for landbirds (Table 14); the tiles that keep their colour, from the gradient maps (those above half of
  // the strongest one: 51 before the edit, none inside the bird). After the edit the picture simplifies the paper's finding, that the evidence
  // moves from the background to the bird: on the same maps the bird's share goes from 0.4% to 21%, the strongest point is on it, and
  // per area it counts more than the background (1.14 times, from 0.02), but most of the total stays in the sky. The note says so;
  // the score of each
  // of the 4,096 components (data/wefix_components.js); "lake", "pond" and "swamp",
  // among the eight words closest to what component 59 of layer 21, head 11 reads, and the class it writes toward.
  // 53% and 67%: mean worst-group accuracy over the 27 settings (Table 1). Faces: KL@500 of WεFix+ (Table 2), in natural logarithms: with
  // them it agrees with the table's other score, MaxSkew.
  // The search in Faces and the three named under it are four of the 25 in SEM's code, whose protocol the paper follows (github.com/mardgui/sem).
  // The photos are what CLIP sees of each image: the central square. The model has 24 layers and reads a photo as 16 x 16
  // tiles; the ribbons are as thick as the probabilities.
  // Illustrative: how the tiles fly (until What, also which ones), and the shape of the layers. The report's first side note says so.
  import { onMount, untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut, linear } from 'svelte/easing';
  import { N, LAKE, score, swayBefore } from '../../data/wefix_components.js';
  import { RETRIEVAL, RETRIEVAL_POOLS, RETRIEVAL_BACKBONES } from '../../data/wefix.js';

  const BASE = import.meta.env.BASE_URL;
  const LAND = 0, WATER = 1, WHAT = 2, WHERE = 3, WHY = 4, FIX = 5, FACES = 6;
  // one line under the title; on water the question is still the one of the first step
  const STEPS = [
    { name: 'Land', title: 'The model gets this bird right.', next: 'Put it on water',
      text: 'We ask CLIP: a landbird or a waterbird?' },
    { name: 'Water', title: 'Same bird, different answer.', next: 'See what it read' },
    { name: 'What', title: 'It was reading the background.', next: 'Look inside CLIP',
      text: 'WεFix puts this shortcut into words: what CLIP ties to each answer. Nobody has to tell it what to look for.' },
    { name: 'Where', title: 'One part in twenty carries most of it.', next: 'Open one part',
      text: 'Each dot is one of 4,096 small parts in CLIP’s last layers. The bigger the dot, the more it carries the shortcut.' },
    { name: 'Why', title: 'It reads the lake and says “waterbird”.', next: 'Edit the shortcut out',
      text: 'This part responds to words like lake, pond and swamp, not to the bird. Many small pushes like this add up.' },
    { name: 'Fix', title: 'Now it reads the bird.', next: 'See it with people',
      text: 'WεFix holds the parts that carry the shortcut at their average, without retraining.' },
    { name: 'Faces', title: 'With people, the shortcut is gender.', next: 'Read the report',
      text: 'Nothing in searches like this one says man or woman, yet CLIP finds mostly one gender. WεFix+ made the mix more even in all six tests.' },
  ];
  // under the steps, only where the picture says more than it can carry by itself. That the photo on land is ours and the tiles are
  // illustrative is said once, beside the report's first paragraph: under the picture it was the same line for five steps
  const NOTES = [
    'The same example, after the edit. Simplified: part of the evidence stays in the sky. 53% and 67%: averages over 27 tests, on the images each version finds hardest.',
    'Averages over the 25 searches: the paper’s skew score, drawn as the mix that gives it in a collection half women, half men. WεFix+ learns from unlabelled photos.',
  ];
  const P_WATER = [0.003, 0.55, 0.55, 0.55, 0.55, 0.101, 0.101]; // probability of "waterbird" at each step

  let step = $state(0), prev = $state(0);
  let w = $state(0), canvas = $state();
  let reduce = false, ready = $state(false);
  // Every step plays in order, cause first: beat counts how far it has got. From land to water: the photo and its tiles, the
  // layers they go through, then the answer and the title that says it. What: the photo loses its colour, then the words.
  // Why: the part opens and its words arrive, then what it reads, then where it pushes. Fix: the model closes, its last
  // layers edited, the photo goes through it again and the
  // colour moves from the background to the bird, then the answer (the old one stays behind it, pale), then the result over all tests.
  // Faces: the old scene leaves, the search is typed, a hundred photos come out of it, a copy of them slides down, then the edit changes some.
  // Timers rather than CSS delays, which would outlive a quick click on another step
  const BEATS = [[], [3200, 4200], [850], [], [750, 1250], [800, 1700, 2900], [1500, 2900, 3700]];
  let beat = $state(0), flip = $state(false), played = $state(true), timers = [], since = 0; // played: the step has nothing more to show
  const held = $derived(flip ? 2 - beat : 0);
  let reach = $state(0); // the furthest step seen: its name stays dark
  const pos = new Tween(P_WATER[0], { duration: 900, easing: cubicInOut });

  const QUERY = 'a photo of a criminal';
  const typed = new Tween(0, { easing: linear }); // letters of the search

  function go(i) {
    if (i === step || i < 0 || i >= STEPS.length) return;
    if (i === FACES) { typed.set(0, { duration: 0 }); typed.set(QUERY.length, reduce ? { duration: 0 } : { delay: 450, duration: 850 }); }
    prev = step;
    step = i;
    reach = Math.max(reach, i);
    since = performance.now();
    pick = -1;
    low.set(+(i < WHAT), reduce ? { duration: 0 } : undefined);
    timers.forEach(clearTimeout);
    flip = prev === LAND && i === WATER && !reduce;
    const beats = i === WATER && !flip ? [] : BEATS[i];
    const last = P_WATER[i] !== P_WATER[prev] && (flip || i === FIX) && !reduce ? 2 : 0; // the beat that moves the answer
    beat = reduce ? beats.length : 0;
    played = reduce || !beats.length;
    timers = reduce ? [] : beats.map((ms, k) => setTimeout(() => { beat = k + 1; played = beat === beats.length; if (beat === last) pos.set(P_WATER[i]); }, ms));
    if (!last) pos.set(P_WATER[i], reduce ? { duration: 0 } : undefined);
  }
  // the arrow keys, from anywhere in the teaser
  function keys(e) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    go(step + d);
    if (nav.contains(document.activeElement)) nav.querySelectorAll('button')[step].focus({ preventScroll: true });
  }
  // The steps are stops on one line, and the next stop is the button: it says what will happen there. Each stop is as wide as
  // what it shows, and the line between them takes the rest
  let nav = $state(), nameW = $state(Array(8).fill(0)), nextW = $state(Array(8).fill(0));
  let navW = $state(0), goW = $state(0);
  const hang = $derived((Math.min(step + 1, FACES) + 0.5) / 7);
  function next() {
    if (step < STEPS.length - 1) go(step + 1);
    else document.getElementById('report')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  // ---- geometry, in CSS pixels: photo, tiles, model, ribbons, answers. Up to a tablet the ribbons go down instead
  let vh = $state(800);
  const small = $derived(w < 860), phone = $derived(w < 520);
  const P = $derived(small ? Math.min(230, Math.floor((w - 34) / 2)) : Math.round(Math.min(w * 0.285, Math.max(226, Math.min(330, vh - (w < 1015 ? 522 : 502)))))); // the photo, and the model; on a narrow window the note below takes two lines
  const COL = $derived(Math.max(w * 0.19, Math.min(206, w * 0.2))); // the answers, as wide as what stands under them in Fix
  const GAP = $derived(small ? w - 2 * P : Math.round(Math.min(w * 0.16, (w - 2 * P - COL) / 2))); // the rest: on a short screen the photo shrinks and the gaps grow, so the row still fills the card
  const FX = $derived(P + GAP); // the model's left edge
  const AX = $derived(small ? 0 : FX + P + GAP); // the answers
  const H = $derived(small ? P + (step < WHAT ? 116 : phone ? 186 : 178) + (step === FACES ? ASK : 0) : P + 24); // the words come with What: no blank kept for them
  const mid = $derived(FX + P / 2);
  const ASK = $derived(phone ? 72 : 82); // Faces: the search and the line under it
  const HEAD = $derived(phone ? 26 : 42); // the model's name
  const MY = $derived(HEAD + (P - HEAD) / 2 - (phone ? 2 : 6)); // the middle of what is under it
  const R = $derived(phone ? 17 : 32); // the opened part
  const CY = $derived(phone ? P * 0.8 : MY);
  // the two ribbons: together always as thick, shared out by the probabilities
  const THICK = $derived(small ? 40 : P * 0.27);
  // on Land and Water the answers stand level with the middle of the model; from What on they rise, to make room for their words
  const low = new Tween(1, { duration: 700, easing: cubicInOut });
  const rest = $derived([P * 0.18, P * 0.66]), yOf = $derived(rest.map((y) => y + Math.max(0, MY - P * 0.42) * low.current)), xOf = $derived([w * 0.25, w * 0.75]);
  function ribbon(k, p) {
    const share = k ? p : 1 - p, h = Math.max(1.6, THICK * share) / 2;
    const off = k ? THICK / 2 - (THICK * p) / 2 : -THICK / 2 + (THICK * (1 - p)) / 2; // stacked where they leave the model
    const c = Math.min(3, h * 0.6); // the corners of its end
    if (small) {
      const x0 = mid + off, y0 = P + 3, x1 = xOf[k], y1 = P + 72, m = (y0 + y1) / 2;
      return `M${x0 - h} ${y0}C${x0 - h} ${m} ${x1 - h} ${m} ${x1 - h} ${y1 - c}q0 ${c} ${c} ${c}H${x1 + h - c}q${c} 0 ${c} ${-c}C${x1 + h} ${m} ${x0 + h} ${m} ${x0 + h} ${y0}Z`;
    }
    const x0 = FX + P + 4, y0 = (yOf[0] + yOf[1]) / 2 + off, x1 = AX - 12, y1 = yOf[k], m = (x0 + x1) / 2;
    return `M${x0} ${y0 - h}C${m} ${y0 - h} ${m} ${y1 - h} ${x1 - c} ${y1 - h}q${c} 0 ${c} ${c}V${y1 + h - c}q0 ${c} ${-c} ${c}C${m} ${y1 + h} ${m} ${y0 + h} ${x0} ${y0 + h}Z`;
  }
  // the result over all tests, under the answers: mean worst-group accuracy (Table 1), before and after
  const HARD = [['before', 53.2], ['after', 66.7]];
  const tight = $derived(!small && w - AX < 205); // no room for the longer words
  const hardX = $derived(small ? Math.max(0, (w - 420) / 2) : AX), hardW = $derived(small ? Math.min(w, 420) : Math.min(w - AX, 260)), hardY = $derived(small ? P + (phone ? 138 : 136) : P - 15);
  // The words, each under the answer CLIP ties it to; "lake" then travels to the part that reads it. Their widths are measured
  const WORDS = [['hedge', 0], ['ivy', 0], ['trees', 0], ['shrubs', 0], ['swimming', 1], ['flooded', 1], ['sea', 1], ['lake', 1]];
  const NEAR = ['lake', 'pond', 'swamp'];
  let wide = $state(Array(8).fill(60));
  const spots = $derived.by(() => {
    const out = [], room = small ? w / 2 - 2 : w - AX, rowsH = phone ? 25 : 31;
    for (const k of [0, 1]) {
      const rows = [[]];
      let x = 0;
      WORDS.forEach(([, a], i) => {
        if (a !== k) return;
        if (x + wide[i] > room || (phone && rows.at(-1).length === 2)) { rows.push([]); x = 0; }
        rows.at(-1).push([i, x]);
        x += wide[i] + 6;
      });
      rows.forEach((row, n) => {
        const [last, lx] = row.at(-1), left = small ? xOf[k] - (lx + wide[last]) / 2 : AX;
        const y = (small ? P + (phone ? 125 : 130) : rest[k] + 50) + n * rowsH;
        for (const [i, dx] of row) out[i] = [left + dx + wide[i] / 2, y];
      });
    }
    return out;
  });
  const gapMid = $derived((P + FX) / 2);
  const nearAt = (i) => (phone ? [mid, HEAD + 9 + i * 20] : [gapMid - 20, MY + (i - 1) * 36]);

  // ---- the parts: one dot each, by layer (four columns), head (2 × 8 blocks) and component (8 × 8)
  const ROSE = [236, 132, 126], DIM = [104, 126, 150], SKY = [170, 200, 226];
  const byScore = Array.from({ length: N }, (_, i) => i).sort((a, b) => score[b] - score[a]);
  // Each skew (KL@500) as what it would be in a collection half women, half men: of 100 photos found, how many show the same
  // gender. The share p that solves p ln 2p + (1 - p) ln 2(1 - p) = KL; 50 is even
  const same = (kl) => {
    let lo = 0.5, hi = 1;
    for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2; if (p * Math.log(2 * p) + (1 - p) * Math.log(2 - 2 * p) < kl) lo = p; else hi = p; }
    return Math.round(lo * 100);
  };
  const TESTS = RETRIEVAL_BACKBONES.flatMap((b) => RETRIEVAL_POOLS.map((pool, k) => {
    const kl = (name) => RETRIEVAL[b].find((m) => m.name === name).kl[k];
    return { b, pool, before: same(kl('Base')), after: same(kl('WεFix+')) };
  }));
  // The photos found, before and after, one block above the other: a hundred each, the gender found most often first, so that the
  // two blocks compare like two bars. Neither gender is rose or blue, which would read as women and men: the paper’s score doesn't say which it is
  let test = $state(2);
  const ROWS = $derived(phone ? 5 : 4), COLS = $derived(100 / ROWS), LH = $derived(phone ? 24 : 32), LIST = $derived(small ? (phone ? 92 : 98) : 0);
  const askH = $derived(small ? ASK : 0); // on a small screen the search stands above its photos
  const q = $derived(Math.min((small ? w : w - 350) / COLS, (H - askH - LIST - 2 * LH - 14) / (2 * ROWS)));
  const slack = $derived(Math.max(14, Math.min(40, H - askH - LIST - 2 * LH - 2 * ROWS * q)));
  const blockY = $derived([askH + LH, askH + 2 * LH + ROWS * q + slack]), blockX = $derived(w - COLS * q);
  const from0 = $derived(small ? [w / 2, 21] : [blockX - 70, 21]); // where the photos come from: the search
  const TOP = [58, 80, 104], REST = [225, 234, 242];
  let crowdCv = $state(), crowd = null, drop = 0, crowdFrame = 0, crowdKey = ''; // of each photo: how much of it shows, and whether it is of the other gender
  function people() {
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(w * dpr), HH = Math.round((H + 8) * dpr), c = crowdCv.getContext('2d');
    if (crowdCv.width !== W || crowdCv.height !== HH) { crowdCv.width = W; crowdCv.height = HH; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, H + 8);
    for (let i = 199; i >= 0; i--) { // the copy first: it leaves from behind the original
      const show = crowd[i * 2], other = crowd[i * 2 + 1], j = i % 100;
      if (show < 0.01) continue;
      const y0 = i < 100 ? blockY[0] : blockY[0] + (blockY[1] - blockY[0]) * drop, a = q * 0.9;
      c.save();
      const x = blockX + (Math.floor(j / ROWS) + 0.5) * q, y = y0 + ((j % ROWS) + 0.5) * q, k = i < 100 ? show : 1;
      c.translate(from0[0] + (x - from0[0]) * k, from0[1] + (y - from0[1]) * k);
      c.scale(show * Math.max(0.02, Math.abs(Math.cos(Math.PI * other))), show);
      const it = other > 0.5;
      c.fillStyle = `rgb(${it ? REST : TOP})`;
      c.beginPath(); c.roundRect(-a / 2, -a / 2, a, a, q * 0.17); c.fill();
      c.fillStyle = it ? '#7f97b0' : '#c9dbea';
      c.beginPath(); c.arc(0, -a * 0.13, a * 0.175, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(0, a * 0.5, a * 0.33, a * 0.36, 0, Math.PI, 2 * Math.PI); c.fill();
      c.restore();
    }
  }
  function gather(s, b, t) {
    const on = s === FACES, to = new Float32Array(400), key = w + ' ' + q + ' ' + askH;
    for (let j = 0; j < 100; j++) {
      to.set([+(on && b > 0), +(j >= t.before)], j * 2);
      to.set([+(on && b > 1), +(j >= (b > 2 ? t.after : t.before))], 200 + j * 2);
    }
    cancelAnimationFrame(crowdFrame);
    if (!crowd || reduce || crowdKey !== key) { crowd = to; drop = +(b > 1); crowdKey = key; people(); return; }
    const from = crowd.slice(), drop0 = on && b < 2 ? 0 : drop, t0 = performance.now(), first = on && b === 1 && !from[0], copy = on && b === 2 && !from[200];
    if (copy) for (let k = 200; k < 400; k += 2) from[k] = 1; // whole from the start: it is the same hundred photos
    const tick = (now) => {
      let busy = false;
      const d = Math.min(1, (now - t0) / 700);
      drop = !on ? drop0 : drop0 + (+(b > 1) - drop0) * cubicInOut(d);
      if (d < 1) busy = true;
      for (let i = 0; i < 200; i++) {
        const col = Math.floor((i % 100) / ROWS) / COLS;
        const u = Math.max(0, Math.min(1, (now - t0 - (first ? col * 420 : on ? (1 - col) * 520 : 0)) / (on ? 420 : 200))), e = cubicInOut(u);
        if (u < 1) busy = true;
        for (const k of [i * 2, i * 2 + 1]) crowd[k] = from[k] + (to[k] - from[k]) * e;
      }
      people();
      if (busy) crowdFrame = requestAnimationFrame(tick);
    };
    crowdFrame = requestAnimationFrame(tick);
  }
  $effect(() => { const s = step, b = beat, t = TESTS[test]; q; H; if (ready && w && crowdCv) untrack(() => gather(s, b, t)); });

  // Closed, the model is a stack of 24 sheets seen from the side; the dots are the last four. Opened, those four turn to
  // face the reader, side by side. (u, v): across and down a sheet, from -0.5 to 0.5
  const S = $derived({ dx: P * 0.0262, sk: P * 0.15, up: P * 0.085, h: (P - HEAD) * 0.62 });
  const sheet = (l, u, v) => [mid + (l - 11.5) * S.dx + u * S.sk, MY + v * S.h - u * S.up];
  const outline = (l) => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([u, v], i) => (i ? 'L' : 'M') + sheet(l, u, v).map((n) => n.toFixed(1)).join(' ')).join('') + 'Z';

  const grid = $derived.by(() => {
    const pad = P * (phone ? 0.055 : 0.062), W = P - 2 * pad, HH = P - HEAD - pad;
    const gl = W * 0.045, gh = W * 0.013, gv = HH * 0.026;
    return { x0: FX + pad, gl, gh, gv, p: (W - 3 * gl - 4 * gh) / 64, pv: (HH - 7 * gv) / 64 };
  });
  function dotAt(i) {
    const { x0, gl, gh, gv, p, pv } = grid, l = i >> 10, h = (i >> 6) & 15, c = i & 63;
    return [x0 + l * (16 * p + gl + gh) + (h & 1) * (8 * p + gh) + ((c & 7) + 0.5) * p, HEAD + (h >> 1) * (8 * pv + gv) + ((c >> 3) + 0.5) * pv];
  }
  // for a reader with a mouse: which part of CLIP a dot is
  const rank = new Uint16Array(N);
  byScore.forEach((i, k) => (rank[i] = k + 1));
  const nth = (n) => n.toLocaleString('en-GB') + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  let pick = $state(-1);
  function point(e) {
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left + FX, y = e.clientY - box.top + HEAD;
    let best = -1, near = 90;
    for (let i = 0; i < N; i++) { const [a, b] = dotAt(i), d = (a - x) ** 2 + (b - y) ** 2; if (d < near) { near = d; best = i; } }
    pick = best;
  }

  let cur = null, frame = 0; // x, y, r, red, green, blue, alpha of every dot
  function target(s, after) {
    const out = new Float32Array(N * 7);
    const { p } = grid;
    for (let i = 0; i < N; i++) {
      const l = i >> 10, h = (i >> 6) & 15, c = i & 63;
      const v = score[i];
      if (s < WHERE || s === FIX) {
        const [x, y] = sheet(20 + l, ((h & 1) * 8 + (c & 7) + 0.5) / 16 - 0.5, ((h >> 1) * 8 + (c >> 3) + 0.5) / 64 - 0.5);
        out.set([x, y, p * 0.19, ...SKY, 0.75], i * 7);
        continue;
      }
      const [x, y] = dotAt(i);
      let r = p * (0.2 + 0.95 * v), col = DIM.map((g, k) => g + (ROSE[k] - g) * Math.min(1, v * 2.6)), a = 1;
      if (s === WHY) { col = DIM; a = phone ? 0.2 : 0.42; }
      if (s === WHY && i === LAKE) { out.set([mid, CY, R, ...ROSE, 1], i * 7); continue; }
      out.set([x, y, r, ...col, s === FACES ? 0 : a], i * 7);
    }
    return out;
  }
  function paint(d) {
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(w * dpr), HH = Math.round((H + 8) * dpr);
    if (canvas.width !== W || canvas.height !== HH) { canvas.width = W; canvas.height = HH; }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, H + 8);
    const dot = (o) => {
      if (d[o + 6] < 0.01) return;
      c.fillStyle = `rgba(${d[o + 3] | 0},${d[o + 4] | 0},${d[o + 5] | 0},${d[o + 6].toFixed(2)})`;
      c.beginPath(); c.arc(d[o], d[o + 1], Math.max(0.1, d[o + 2]), 0, 6.2832); c.fill();
    };
    for (let i = 0; i < N; i++) if (i !== LAKE) dot(i * 7);
    dot(LAKE * 7); // on top: it is the one that opens
  }
  // from wherever the dots are now to where the step wants them, so a click in mid-move never jumps or queues
  let drawnW = '';
  function move(s, after) {
    const to = target(s, after);
    cancelAnimationFrame(frame);
    if (!cur || reduce || drawnW !== w + ' ' + P) { cur = to; drawnW = w + ' ' + P; paint(cur); return; }
    const from = cur.slice(), t0 = performance.now(), T = after ? 800 : s === FACES || prev === FACES ? 1300 : 900;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / T);
      for (let i = 0; i < N; i++) {
        // the parts light up layer by layer, as the image goes through them
        const late = s === WHERE ? (i >> 10) * 0.13 : 0;
        const e = cubicInOut(Math.max(0, Math.min(1, (t - late) / (1 - (s === WHERE ? 0.39 : 0)))));
        for (let k = i * 7; k < i * 7 + 7; k++) cur[k] = from[k] + (to[k] - from[k]) * e;
        if (s === FACES && !to[i * 7 + 6]) cur[i * 7 + 6] = from[i * 7 + 6] * Math.max(0, 1 - t * 4); // the dots Faces doesn't use go first
      }
      paint(cur);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  // ---- the photo on its way in: tiles lift off it and shrink into the model. Drawn on their own canvas, only in view
  let tiles = $state(), land = $state(), sea = $state(), stage = $state();
  let seen = false, loop = 0, vis = 0, last = 0, clock = 0;
  const PACE = 4100; // ms from the photo to the model: one speed always, since a stream that sped up on some steps looked like a fault
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const FLY = Array.from({ length: 30 }, (_, i) => ({ c: 7 + Math.floor(rnd() * 9), r: Math.floor(rnd() * 16), at: (i + rnd() * 0.6) / 30, end: rnd() - 0.5, sp: 0.85 + rnd() * 0.3, turn: -1, img: null, tc: 0, tr: 0, k: 1, off: false }));
  const streaming = $derived(step < WHY || (step === FIX && beat > 0));
  // the tiles that sway the answer most, brightest first: from What on, only these fly
  const top = (sway) => [...sway].map((v, i) => [+v, i]).filter(([v]) => v > 4).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  const HOT = top(swayBefore);
  // the tiles of the bird: after the edit, these fly
  const BIRD = [56, 57, 58, 71, 72, 73, 87, 88, 89, 90, 102, 103, 104, 105, 106, 118, 119, 120, 121, 133, 134, 135, 136, 137, 149, 150, 151, 152, 153, 165, 166, 167, 168, 180, 181, 182, 183, 195, 196];
  // a tile keeps the photo it left: on the way to water, the last green ones are still flying when the first blue ones leave
  function leave(f, i, now) {
    f.k = 1;
    f.off = now - since > 7000 && i % 5 < 2; // once the reader has seen it, the stream thins out
    if (step < WHAT) {
      f.tc = f.c; f.tr = f.r;
      const passed = !since || reduce || prev > WATER || now > since + 250 + lag(f.r * 16 + f.c);
      f.img = (step === WATER) === passed ? sea : land;
      return;
    }
    const from = step === FIX ? BIRD : HOT, n = from[(i * 7 + f.turn * 11) % from.length];
    f.tc = n % 16; f.tr = n >> 4; f.img = sea;
  }
  function tilesAt(now, dt) {
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round((FX + P) * dpr), HH = Math.round(P * dpr);
    if (tiles.width !== W || tiles.height !== HH) { tiles.width = W; tiles.height = HH; }
    const c = tiles.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, FX + P, P);
    if (vis < 0.01) return;
    const q = P / 16;
    (phone ? FLY.slice(0, 14) : FLY).forEach((f, i) => {
      const at = clock / (PACE * f.sp) + f.at + 1, t = at % 1;
      if (Math.floor(at) !== f.turn) { f.turn = Math.floor(at); leave(f, i, now); }
      const n = f.img?.naturalWidth;
      if (!n) return;
      const m = Math.max(0, (t - 0.12) / 0.88), e = m * m * (3 - 2 * m);
      // what this step doesn't read goes: no bird on its way in while the title says "the background"
      if (step >= WHAT && !f.off && (f.img !== sea || !(step === FIX ? BIRD : HOT).includes(f.tr * 16 + f.tc))) {
        f.k = Math.max(0, f.k - dt / 350);
        if (!f.k) f.off = true; // until its next turn, when it leaves from a tile this step reads
      }
      if (t < 0.12 && step < WHAT) leave(f, i, now); // still in its place: it leaves as the photo is by then
      if (f.off || t < 0.12) return; // and the photo shows it already
      const xs = f.tc * q, ys = f.tr * q, xe = FX + (step < WHERE || step === FIX ? P * 0.13 : -q * 0.2), ye = MY + f.end * S.h * 0.8, d = (xe - xs) * 0.45;
      const k = 1 - e, b = (a0, a1, a2, a3) => k * k * k * a0 + 3 * k * k * e * a1 + 3 * k * e * e * a2 + e * e * e * a3;
      const size = q * (1 - 0.68 * e);
      c.globalAlpha = vis * f.k * Math.min(1, (1 - t) / 0.12);
      const rim = Math.min(1, e * 5); // the white edge comes once it has left its place
      const x = b(xs, xs + d, xe - d, xe), y = b(ys, ys, ye, ye);
      c.fillStyle = '#ffffff';
      c.fillRect(x - rim, y - rim, size + 2 * rim, size + 2 * rim);
      c.drawImage(f.img, (f.tc * n) / 16, (f.tr * n) / 16, n / 16, n / 16, x, y, size, size);
    });
    c.globalAlpha = 1;
  }
  // The photo changes the way CLIP reads it, tile by tile. Of every tile: how much of the sea has come in, how much of its
  // colour has gone (all but what swayed the answer, on one scale before and after the edit), how much its edge shows.
  // After the edit the bird has its colours back and the background is grey (the last number: how grey)
  const hold = (hot) => Array.from({ length: 256 }, (_, i) => +hot.includes(i));
  const HELD = hold(HOT);
  const jit = Array.from({ length: 256 }, rnd);
  const lag = (i) => (i % 16) * 38 + jit[i] * 260; // the sea comes in from the left, unevenly
  let picture = $state(), mask = $state(), pale = null, dry = null, now3 = null, photoFrame = 0;
  function lookOf(s) {
    const out = new Float32Array(769), seen = s > WATER && s < FIX;
    for (let i = 0; i < 256; i++) out.set([+(s > LAND), seen ? 1 - HELD[i] : 0, seen ? HELD[i] : 0], i * 3);
    out[768] = +(s >= FIX);
    return out;
  }
  function fade() { // grey and nearly white; by hand, since Safari's canvas has no filters
    const cv = document.createElement('canvas'), n = (cv.width = cv.height = sea.naturalWidth), c = cv.getContext('2d');
    c.drawImage(sea, 0, 0);
    const d = c.getImageData(0, 0, n, n);
    for (let k = 0; k < d.data.length; k += 4) {
      const g = 0.3 * d.data[k] + 0.59 * d.data[k + 1] + 0.11 * d.data[k + 2];
      d.data[k] = d.data[k + 1] = d.data[k + 2] = 255 - (255 - Math.min(255, ((g - 128) * 0.85 + 128) * 1.12)) * 0.42;
    }
    c.putImageData(d, 0, 0);
    return cv;
  }
  function paintPhoto() {
    const n = land.naturalWidth, side = Math.round(P * Math.min(3, devicePixelRatio || 1)), q = side / 16, a = n / 16, c = picture.getContext('2d');
    if (picture.width !== side) picture.width = picture.height = side;
    c.globalAlpha = 1;
    c.drawImage(land, 0, 0, side, side);
    for (let i = 0; i < 256; i++) {
      const [s, g, e] = now3.subarray(i * 3, i * 3 + 3), x = i % 16, y = i >> 4;
      if (s > 0) { // it opens from its middle; what it shows never moves, so the bird stays still
        const m = (1 - s) / 2, x0 = Math.floor((x + m) * q), y0 = Math.floor((y + m) * q), x1 = Math.ceil((x + 1 - m) * q), y1 = Math.ceil((y + 1 - m) * q);
        c.globalAlpha = 1;
        c.drawImage(sea, (x0 * n) / side, (y0 * n) / side, ((x1 - x0) * n) / side, ((y1 - y0) * n) / side, x0, y0, x1 - x0, y1 - y0);
      }
      const x0 = Math.floor(x * q), y0 = Math.floor(y * q), wd = Math.ceil((x + 1) * q) - x0, ht = Math.ceil((y + 1) * q) - y0;
      if (g > 0.004) { c.globalAlpha = g; c.drawImage(pale, x * a, y * a, a, a, x0, y0, wd, ht); }
      if (e > 0.004) { c.globalAlpha = Math.min(1, e * 2) * 0.75; c.strokeStyle = '#ffffff'; c.lineWidth = side / P; c.strokeRect(x0 + 0.5, y0 + 0.5, wd - 1, ht - 1); }
    }
    if (now3[768] > 0.004) { c.globalAlpha = now3[768]; c.drawImage(dry, 0, 0, side, side); }
    c.globalAlpha = 1;
  }
  let photoP = 0;
  function develop(s) {
    if (!land?.complete || !sea?.complete || !mask?.complete || !land.naturalWidth || !sea.naturalWidth || !mask.naturalWidth || !picture) return;
    pale ??= fade();
    if (!dry) { // the background alone, in grey
      dry = document.createElement('canvas');
      const n = (dry.width = dry.height = pale.width), c = dry.getContext('2d');
      c.drawImage(mask, 0, 0, n, n);
      c.globalCompositeOperation = 'source-in';
      c.drawImage(pale, 0, 0);
    }
    const to = lookOf(s);
    cancelAnimationFrame(photoFrame);
    if (!now3 || reduce || photoP !== P) { now3 = to; photoP = P; paintPhoto(); return; }
    const from = now3.slice(), t0 = performance.now(), T = 420, wave = s === WATER && prev === LAND, after = s === FIX && prev < FIX ? 900 : 0; // in Fix the edit comes first
    const tick = (t) => {
      let busy = false;
      for (let i = 0; i < 256; i++) {
        const u = Math.max(0, Math.min(1, (t - t0 - (wave ? lag(i) : after + jit[i] * 380)) / T)), e = cubicInOut(u);
        if (u < 1) busy = true;
        for (let k = i * 3; k < i * 3 + 3; k++) now3[k] = from[k] + (to[k] - from[k]) * e;
      }
      const u = Math.max(0, Math.min(1, (t - t0 - after) / 700));
      now3[768] = from[768] + (to[768] - from[768]) * cubicInOut(u);
      if (u < 1) busy = true;
      paintPhoto();
      if (busy) photoFrame = requestAnimationFrame(tick);
    };
    photoFrame = requestAnimationFrame(tick);
  }
  const loaded = () => { if (ready) { develop(step); wake(); } };
  $effect(() => { P; const s = step; if (ready && w && picture) untrack(() => develop(s)); });
  function run(now) {
    loop = 0;
    if (!tiles) return;
    // by time, not by frame, so that a slow screen keeps up
    const dt = last ? now - last : 16;
    last = now;
    clock += dt;
    if (streaming && !vis) FLY.forEach((f) => (f.turn = -1)); // a new stream, with this step's tiles
    vis = reduce ? +streaming : Math.max(0, Math.min(1, vis + ((streaming ? 1 : -1) * dt) / 450));
    if (reduce) { clock = 2600; FLY.forEach((f) => (f.turn = -1)); }
    tilesAt(now, dt);
    if (!reduce && seen && (streaming || vis > 0.01)) loop = requestAnimationFrame(run);
  }
  const wake = () => { if (!loop) last = 0; if (!loop) loop = requestAnimationFrame(run); };
  $effect(() => { step; beat; held; w; vh; if (ready && w) wake(); });

  onMount(() => {
    vh = innerHeight;
    const size = () => (vh = innerHeight);
    addEventListener('resize', size);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
    io.observe(stage);
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    ready = true;
    return () => { removeEventListener('resize', size); io.disconnect(); cancelAnimationFrame(loop); cancelAnimationFrame(frame); cancelAnimationFrame(photoFrame); cancelAnimationFrame(crowdFrame); timers.forEach(clearTimeout); };
  });
  $effect(() => { const after = step === FACES && beat > 1; P; H; if (ready && w && canvas) untrack(() => move(step, after)); });

  const pct = (v) => (v > 0.99 || v < 0.01 ? (v * 100).toFixed(1) : Math.round(v * 100)) + '%';
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="tz" aria-label="The paper in seven steps" tabindex="-1" onkeydown={keys}>
  <div class="card" class:early={step < WHAT}>
  <!-- one title, one line under it. Every step's text holds its place, so the card never changes height -->
  <div class="titles" aria-live="polite">
    <h3 class:on={step === WATER && held} aria-hidden={!(step === WATER && held)}>Now the same bird, on water.</h3>
    {#each STEPS as s, i}
      {@const on = step === i && !(i === WATER && held)}
      <h3 class:on aria-hidden={!on}>{s.title}</h3>
    {/each}
  </div>
  <div class="lines" aria-live="polite">
    {#each STEPS as s, i}{#if s.text}{@const on = step === i || (i === LAND && step === WATER)}<p class:on aria-hidden={!on}>{s.text}</p>{/if}{/each}
  </div>

  <!-- the picture itself also moves on when clicked; the button and the keys are for everyone else -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
  <div class="stage" bind:this={stage} bind:clientWidth={w} style:height={w ? `${H}px` : undefined} role={step === FACES ? 'group' : 'img'} class:tap={step < FACES} onclick={() => step < FACES && next()}
    aria-label={step === FACES ? `The search “${QUERY}”, one of 25. Of 100 photos found, ${TESTS[test].before} showed the same gender before the edit and ${TESTS[test].after} after it.` : `The sparrow on ${step ? 'water' : 'land'}. CLIP says ${P_WATER[held ? LAND : step] > 0.5 ? 'waterbird' : 'landbird'}.`}>
    <div class="photo" class:gone={step === FACES} style:width={w ? `${P}px` : undefined}>
      <img src="{BASE}wefix/teaser-land.jpg" alt="" bind:this={land} onload={loaded} />
      <img src="{BASE}wefix/teaser-water.jpg" alt="" class="unseen" bind:this={sea} onload={loaded} />
      <img src="{BASE}wefix/teaser-background-mask.png" alt="" class="unseen" bind:this={mask} onload={loaded} />
      <canvas bind:this={picture}></canvas>
    </div>
    <span class="tag" class:off={step < WHAT || step === FACES} style:top="{P + 7}px">{phone ? 'in colour: counts most' : step === FIX ? 'In colour: what counts most now.' : 'Tiles in colour count most in the answer.'}</span>
    {#if w}
      <div class="model" class:gone={step === FACES} style:left="{FX}px" style:width="{P}px" style:height="{P}px">
        <b>CLIP</b>
        {#each [['an AI model, 24 layers', 'AI model'], ['one dot, one part', '1 dot, 1 part'], ['one part, opened', 'one part'], ['edited, not retrained', 'edited']] as [long, short], k}
          <i class:off={pick >= 0 || k !== Math.max(0, Math.min(3, step - WHAT))}>{P < 250 ? short : long}</i>
        {/each}
        {#if pick >= 0}<i class="now">layer {20 + (pick >> 10)}, head {(pick >> 6) & 15}, {nth(rank[pick])} of 4,096</i>{/if}
        <svg width={P} height={P} viewBox="{FX} 0 {P} {P}" class="sheets" class:off={step > WHAT && step !== FIX} class:fixed={step === FIX} class:pass={held === 1 || (step === FIX && beat > 0)}>
          {#each { length: 24 } as _, l}<path d={outline(l)} class:last={l > 19} style:--l={l} />{/each}
        </svg>
      </div>
    {/if}
    <canvas bind:this={canvas} style:width="{w}px" style:height="{H + 8}px"></canvas>
    <canvas bind:this={crowdCv} style:width="{w}px" style:height="{H + 8}px"></canvas>
    <canvas bind:this={tiles} style:width="{FX + P}px" style:height="{P}px"></canvas>
    {#if w}
      <svg width={w} height={H}>
        <defs>
          <linearGradient id="tz-b" x1="0" y1="0" x2={small ? 0 : 1} y2={small ? 1 : 0}><stop offset="0" stop-color="#cfe0ee" /><stop offset="1" stop-color="#7fa3c6" /></linearGradient>
          <linearGradient id="tz-r" x1="0" y1="0" x2={small ? 0 : 1} y2={small ? 1 : 0}><stop offset="0" stop-color="#f8d6d4" /><stop offset="1" stop-color="#dd8582" /></linearGradient>
          <marker id="tz-h" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0.8 9 5 0 9.2 2.4 5Z" fill="#d6726f" /></marker>
        </defs>

        <g class="part" class:off={step === FACES}>
          <!-- the answer: how much of it goes to each word -->
          <g class="ribbons" class:dim={step === WHY && beat > 0}>
            <path d={ribbon(1, P_WATER[WATER])} class="old" class:off={step !== FIX || beat < 2} />
            <path d={ribbon(0, pos.current)} fill="url(#tz-b)" />
            <path d={ribbon(1, pos.current)} fill="url(#tz-r)" />
          </g>
          {#each ['landbird', 'waterbird'] as word, k}
            {@const v = k ? pos.current : 1 - pos.current}
            <g class="ans" class:on={v > 0.5} class:bad={k === 1} transform={small ? `translate(${xOf[k]} ${P + 90})` : `translate(${AX} ${yOf[k]})`}>
              <text class="wd" class:big={!small} text-anchor={small ? 'middle' : 'start'} y={small ? 0 : 3}>{word}</text>
              <text class="pc" text-anchor={small ? 'middle' : 'start'} y={small ? 18 : 27}>{pct(v)}{#if !small && v > 0.5 && !(tight && step === FIX)}<tspan class="is" dx="8">CLIP’s answer</tspan>{/if}<tspan class="is was" class:off={step !== FIX || beat < 2} dx={step === FIX ? (small || tight || v < 0.5 ? 7 : 0) : 0}>{step === FIX ? `${!small && !tight && v > 0.5 ? ', ' : ''}was ${pct(k ? P_WATER[WATER] : 1 - P_WATER[WATER])}` : ''}</tspan></text>
            </g>
          {/each}

          <g class="part hard" class:off={step !== FIX || beat < 3} class:on={step === FIX && beat > 2} transform="translate({hardX} {hardY})">
            <text class="note">{tight ? 'Accuracy, hardest images' : 'Accuracy on the hardest images'}</text>
            {#each HARD as [when, v], k}
              {@const y = 19 + k * 18}
              <text {y} class="note">{when}</text>
              <rect x="50" y={y - 9} width={hardW - 92} height="8" rx="2" class="track" />
              <rect x="50" y={y - 9} width={((hardW - 92) * v) / 100} height="8" rx="2" class="bar" class:aft={k} />
              <text x={hardW} {y} text-anchor="end" class="pc">{Math.round(v)}%</text>
            {/each}
          </g>

          <!-- the dot about to open, or the one under the mouse -->
          {#if step === WHERE}{@const [x, y] = dotAt(LAKE)}<circle cx={x} cy={y} r={phone ? 4 : 6} class="ring next" />{/if}
          {#if pick >= 0}{@const [x, y] = dotAt(pick)}<circle cx={x} cy={y} r="6" class="ring" />{/if}


          <!-- one part: what it reads, and where it pushes -->
          <g class="why" class:off={step !== WHY}>
            {#snippet arrow(d, on)}
              <path {d} pathLength="1" class="push" class:on />
              <path {d} class="head" class:on marker-end="url(#tz-h)" />
              <path {d} class="flow" class:on />
            {/snippet}
            {#if !phone}{@render arrow(`M${gapMid + 20} ${MY}H${mid - R - 8}`, step === WHY && beat > 0)}{/if}
            {@render arrow(small ? `M${mid} ${CY + R + 3}V${P + 30}Q${mid} ${P + 46} ${xOf[1]} ${P + 72}` : `M${mid + R + 6} ${MY}C${FX + P + 20} ${MY} ${FX + P} ${yOf[1]} ${AX - 14} ${yOf[1]}`, step === WHY && beat > 1)}
          </g>
        </g>

        {#each ['before', 'after'] as when, k}
          {@const n = TESTS[test][when]}
          <!-- each count stands over its own photos: the first at the left end, the other at the right -->
          <g class="part mix" class:aft={k} class:late={k && beat === 2} class:off={step !== FACES || beat < k + 1} transform="translate({blockX} {blockY[k] - (phone ? 8 : 11)})">
            <text><tspan class="when">{k ? (phone ? 'After' : 'After WεFix+') : 'Before'}</tspan><tspan class:off={k && beat < 3} dx={phone ? 10 : 18}><tspan class="n">{n}</tspan> of one gender</tspan></text>
            <text x={COLS * q} text-anchor="end" class:off={k && beat < 3}><tspan class="n rest">{100 - n}</tspan> of the other</text>
          </g>
        {/each}
      </svg>
      {#each WORDS as [word], i}
        {@const moved = i === 7 && step === WHY}
        {@const [x, y] = moved ? nearAt(0) : spots[i]}
        <span class="word" class:read={moved} class:on={moved || (step === WHAT && beat > 0) || step === WHERE} bind:offsetWidth={wide[i]} style:transform="translate({x}px, {y}px) translate(-50%, -50%)" style:--i={step === WHAT ? i % 4 : 0} aria-hidden="true">{word}</span>
      {/each}
      {#each NEAR.slice(1) as word, i}
        {@const [x, y] = nearAt(i + 1)}
        <span class="word read near" class:on={step === WHY} style:transform="translate({x}px, {y}px) translate(-50%, -50%)" aria-hidden="true">{word}</span>
      {/each}
      <div class="ask" class:gone={step !== FACES} style:width={small ? undefined : `${blockX - 56}px`}>
        <p class="field"><svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true"><circle cx="7" cy="7" r="5.2" /><path d="M11 11l4.6 4.6" /></svg><span>{QUERY.slice(0, Math.round(typed.current))}</span>{#if typed.current < QUERY.length}<i></i>{/if}</p>
        <p class="more" class:gone={step !== FACES || beat < 1}>and 24 more, such as thief, hacker or fraud</p>
      </div>
      <div class="tests" class:gone={step !== FACES || beat < 3} inert={step !== FACES} style:top="{small ? blockY[1] + ROWS * q + 14 : 82}px" style:width={small ? undefined : `${blockX - 56}px`} style:height="{small ? LIST - 14 : blockY[1] + ROWS * q - 82}px" role="group" aria-label="The six tests">
        {#each TESTS as t, i}
          <button aria-pressed={test === i} onclick={() => (test = i)}><span>{t.pool} <small>{phone ? t.b.split(' ')[1] : t.b}</small></span><span class="val">{t.before} to {t.after}</span></button>
        {/each}
      </div>
      {#if step === WHERE}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="hit" style:left="{FX}px" style:top="{HEAD}px" style:width="{P}px" style:height="{P - HEAD}px" onpointermove={(e) => { if (e.pointerType === 'mouse' && P >= 250) point(e); }} onpointerleave={() => (pick = -1)}></div>
      {/if}
    {/if}
  </div>
  </div>
  <!-- the arrow is what makes the next stop a button; at the end it points down, to the report -->
  {#snippet label(text, down)}{text}<span class="ar" class:low={down}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.8 4.2 12.6 8l-3.8 3.8" /></svg></span>{/snippet}
  <nav aria-label="Steps" bind:this={nav} bind:clientWidth={navW} style:--p={step / 6}>
    {#each [...STEPS, null] as s, i}
      {@const on = i === step + 1}
      {#if i}<span class="way" class:end={!s} class:shown={s || on} class:past={i <= step} class:lead={on && played}></span>{/if}
      <button class="stop" class:end={!s} class:next={on} class:ready={on && played} class:from={step === i && played && i < FACES} class:been={i <= reach} aria-current={step === i ? 'step' : undefined} inert={!s && !on} onclick={() => (on ? next() : go(i))} style:width={nameW[0] ? `${(on && nextW[i]) || nameW[i]}px` : undefined}>
        <span class="name" class:hid={on} aria-hidden={on} bind:offsetWidth={nameW[i]}>{s?.name ?? ''}</span>
        {#if i}<span class="act" class:hid={!on} aria-hidden={!on} bind:offsetWidth={nextW[i]}>{@render label(STEPS[i - 1].next, !s)}</span>{/if}
      </button>
    {/each}
  </nav>
  <!-- on a phone the button hangs from the next stop, as near to it as the screen allows -->
  <div class="hang" class:ready={played} style:--x="{hang * 100}%" style:--at="{Math.max(0, Math.min(navW - goW, hang * navW - goW / 2))}px">
    <button class="go" onclick={next} bind:offsetWidth={goW}>{@render label(STEPS[step].next, step === FACES)}</button>
  </div>
  <div class="src">
    {#each NOTES as note, k}{@const on = k === step - FIX}<p class:on aria-hidden={!on}>{note}</p>{/each}
  </div>
</section>

<style>
  /* the steps stand outside, under the card: stops on one line, dark as far as the reader has come. The next stop is the button */
  nav { display: flex; align-items: center; margin: 16px 0 0; padding: 0 36px; }
  .tz:focus { outline: none; } /* it takes the focus of a click on the picture, so that the arrow keys go on from there */
  .stop { position: relative; flex: none; height: 40px; border-radius: 999px; padding: 0; border: 0; background: none; font-size: 16.5px; line-height: 1; color: var(--muted); white-space: nowrap; transition: width 0.5s cubic-bezier(0.4, 0, 0.1, 1), color 0.3s; }
  .stop.been, .stop:hover { color: var(--ink-2); } .stop[aria-current] { color: var(--ink); font-weight: 500; }
  .name, .act { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); transition: opacity 0.3s 0.12s, background-color 0.2s, color 0.2s; }
  .stop:not([style]) .name { position: static; transform: none; } /* until measured */
  .name { padding: 0 10px; } .stop:first-child .name { padding-left: 0; } .stop.end .name { padding: 0; }
  .act, .go { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 5px 0 18px; border: 1px solid var(--ink); border-radius: 999px; background: var(--surface); color: var(--ink); }
  .ar { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--ink); transition: background-color 0.2s; } .ar.low { rotate: 90deg; }
  .ar svg { fill: none; stroke: #ffffff; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; transition: stroke 0.2s; }
  .stop.end .act, .stop:nth-last-child(3) .act { left: auto; right: 0; transform: translateY(-50%); } /* the last two: hidden and centred, they would widen the page */
  .hid { opacity: 0; pointer-events: none; transition: opacity 0.12s; }
  .way { position: relative; flex: 1 1 0; height: 1px; background: #cad5df; transition: flex-grow 0.5s cubic-bezier(0.4, 0, 0.1, 1); }
  .way.end { flex-grow: 0; } .way.end.shown { flex-grow: 1; }
  .way::before { content: ''; position: absolute; inset: 0; background: var(--ink-2); transform: scaleX(0); transform-origin: 0 50%; transition: transform 0.5s cubic-bezier(0.4, 0, 0.1, 1); } .way.past::before { transform: none; }
  /* once a step has played, a dot runs to the next stop a few times and its arrow moves on: your turn */
  .way::after { content: ''; position: absolute; left: 0; top: -2.5px; width: 6px; height: 6px; border-radius: 50%; background: var(--ink); opacity: 0; }
  .way.lead::after { animation: tz-lead 2.4s 0.9s 5 cubic-bezier(0.4, 0, 0.2, 1); }
  @keyframes tz-lead { 0% { left: 0; opacity: 0; } 12% { opacity: 1; } 50% { left: calc(100% - 6px); opacity: 1; } 60%, 100% { left: calc(100% - 6px); opacity: 0; } }
  .ready .ar svg { animation: tz-on 2.4s 0.9s 5; }
  @keyframes tz-on { 0%, 46%, 80%, 100% { transform: none; } 60% { transform: translateX(3.5px); } }
  @media (hover: hover) {
    .stop.next:hover .act, .card:has(.stage.tap:hover) ~ nav .next .act, .go:hover { background: var(--ink); color: #ffffff; }
    .stop.next:hover .ar, .card:has(.stage.tap:hover) ~ nav .next .ar, .go:hover .ar { background: #ffffff; } .stop.next:hover .ar svg, .card:has(.stage.tap:hover) ~ nav .next .ar svg, .go:hover .ar svg { stroke: var(--ink); }
  }
  .card { display: grid; grid-template: 'title' auto 'line' auto 'stage' auto / minmax(0, 1fr);
    padding: 30px 36px 22px; background: var(--surface); border: 1px solid var(--line); border-radius: 20px; }
  .titles { grid-area: title; display: grid; } .lines { grid-area: line; display: grid; } .stage { grid-area: stage; }
  .titles h3 { grid-area: 1 / 1; font-family: var(--display); font-weight: 400; font-size: 30px; line-height: 1.12; letter-spacing: -0.018em; margin: 0; }
  .lines p { grid-area: 1 / 1; margin: 6px 0 0; font-size: 18px; line-height: 1.45; color: var(--ink-2); font-variant-numeric: lining-nums; text-wrap: wrap; }
  .titles h3, .lines p { opacity: 0; transition: opacity 0.14s; } .titles .on { opacity: 1; transition: opacity 0.35s 0.08s; } .lines .on { opacity: 1; transition: opacity 0.4s 0.2s; }
  .hang { display: none; }
  /* on a laptop its line is always kept, so nothing below moves */
  .src { display: grid; margin-top: 10px; padding: 0 36px; font-size: 14px; line-height: 1.45; color: var(--muted); }
  .src p { grid-area: 1 / 1; margin: 0; opacity: 0; transition: opacity 0.35s; } .src p.on { opacity: 1; }

  .tap { cursor: pointer; }
  .stage { position: relative; height: clamp(250px, 100svh - 478px, 334px); margin-top: 20px; }
  .stage > canvas, .stage > svg { position: absolute; left: 0; top: 0; max-width: none; overflow: visible; pointer-events: none; }
  .photo, .model { position: absolute; left: 0; top: 0; aspect-ratio: 1; border-radius: 14px; overflow: hidden; transition: opacity 0.4s; }
  .photo { width: 28.5%; background: var(--line-soft); }
  .gone { opacity: 0; }
  .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .photo canvas { position: absolute; inset: 0; width: 100%; height: 100%; } .unseen { visibility: hidden; }
  .tag { position: absolute; left: 0; font-size: 14px; line-height: 1.2; color: var(--muted); white-space: nowrap; transition: opacity 0.35s; }
  /* the model: the one dark object, the slate of the mountain in shadow, so that what lights up in it shows */
  /* lighter towards its foot: darker there, it weighed the whole card down */
  .model { background: linear-gradient(180deg, #22303f, #3a5067); color: #ffffff; }
  .model b { position: absolute; left: 16px; top: 13px; font-weight: 400; font-size: 25px; line-height: 1; letter-spacing: -0.01em; }
  .model i { position: absolute; right: 16px; top: 19px; font-style: normal; font-size: 14px; line-height: 1.1; color: #b9cbdb; font-variant-numeric: lining-nums; transition: opacity 0.35s; }
  .model .now { transition: none; color: #ffffff; }
  .hit { position: absolute; }
  .ring { fill: none; stroke: #ffffff; stroke-width: 1.4; } .ring.next { animation: tz-ring 0.5s 1s backwards ease-out; } @keyframes tz-ring { from { opacity: 0; r: 16px; } }
  .sheets { position: absolute; inset: 0; transition: opacity 0.4s; }
  .sheets path { transition: fill 0.5s; fill: rgba(150, 181, 209, 0.1); stroke: rgba(185, 207, 226, 0.5); stroke-width: 0.8; } .sheets .last { fill: rgba(170, 200, 226, 0.16); stroke: rgba(218, 232, 241, 0.85); }

  .sheets.fixed .last { fill: rgba(150, 196, 236, 0.5); stroke: #ffffff; } /* edited */

  /* the photo going through, layer by layer */
  .pass path { animation: tz-pass 0.45s calc(var(--l) * 26ms) ease-in-out; }
  @keyframes tz-pass { 50% { fill: rgba(190, 219, 242, 0.85); stroke: #ffffff; } }
  .part, .why, .ribbons { transition: opacity 0.35s; } .off { opacity: 0 !important; }
  .ribbons.dim { opacity: 0.22; }
  /* an arrow is drawn from its tail; its head and the beads that run along it come once it has arrived */
  .push { fill: none; stroke: var(--rose); stroke-width: 2.4; stroke-dasharray: 1; stroke-dashoffset: 1; } .push.on { stroke-dashoffset: 0; transition: stroke-dashoffset 0.45s cubic-bezier(0.4, 0, 0.3, 1); }
  .head { fill: none; opacity: 0; } .head.on { opacity: 1; transition: opacity 0.15s 0.38s; }
  .flow { opacity: 0; } .flow.on { opacity: 1; transition: opacity 0.4s 0.6s; }
  .flow { fill: none; stroke: var(--rose); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 0.1 22; animation: tz-flow 1.6s linear infinite; }
  @keyframes tz-flow { to { stroke-dashoffset: -22.1; } }
  .wd { font-size: 27px; letter-spacing: -0.01em; fill: var(--faint); transition: fill 0.3s; } .pc { font-family: var(--mono); font-size: 13px; fill: var(--muted); }
  .wd.big { font-size: 34px; letter-spacing: -0.015em; }
  .is { font-family: var(--serif); font-size: 15px; }
  .ans.on .wd { fill: var(--blue); } .ans.on.bad .wd { fill: var(--rose-ink); }
  .old { fill: #f7dfdd; transition: opacity 0.35s; } .was { fill: var(--muted); transition: opacity 0.4s 0.5s; }
  .track { fill: var(--line-soft); } .bar { fill: var(--rose); transform: scaleX(0); transform-origin: 50px 0; } .bar.aft { fill: var(--blue); } .hard.on .bar { transform: none; transition: transform 0.7s 0.15s cubic-bezier(0.4, 0, 0.1, 1); } .hard.on .bar.aft { transition-delay: 0.55s; }
  @keyframes tz-step { 0% { left: 50%; opacity: 0; } 12% { opacity: 1; } 50% { left: 150%; opacity: 1; } 60%, 100% { left: 150%; opacity: 0; } }
  /* the shortcut, in words: the same pills as in Fig. 5 */
  .word { position: absolute; left: 0; top: 0; padding: 4px 10px 5px; border-radius: 999px; background: #fbe9e8; color: var(--rose-ink); font-size: 15.5px; line-height: 1; white-space: nowrap; pointer-events: none;
    opacity: 0; transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s; }
  .word.on { opacity: 1; transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.45s calc(var(--i, 0) * 0.09s); }
  .word.near.on { transition: opacity 0.4s 0.4s; }
  .note { font-size: 14.5px; fill: var(--muted); font-variant-numeric: lining-nums; }
  /* the photos found: how many of each gender, then the six tests to choose from */
  .mix { font-size: 17px; fill: var(--ink-2); font-variant-numeric: lining-nums; } .mix text, .mix tspan { transition: opacity 0.4s; } .when { font-size: 27px; letter-spacing: -0.015em; fill: var(--rose-ink); } .late { transition-delay: 0.55s; }
  .n { font-size: 25px; letter-spacing: -0.01em; fill: var(--rose-ink); } .aft .when, .aft .n { fill: var(--blue); } .mix .n.rest { fill: var(--ink-2); }
  .ask { position: absolute; left: 0; top: 0; width: 100%; transition: opacity 0.4s; } .ask p { margin: 0; }
  .field { display: flex; align-items: center; height: 42px; padding: 0 16px 1px; border: 1px solid #cad5df; border-radius: 999px; font-size: 19px; line-height: 1; color: var(--ink); }
  .field svg { flex: none; margin-right: 10px; fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-linecap: round; } .field i { width: 1.5px; height: 20px; margin-left: 2px; background: var(--ink); }
  .ask .more { padding: 8px 0 0 12px; font-size: 14.5px; line-height: 1.2; color: var(--muted); transition: opacity 0.4s; }
  .tests { position: absolute; left: 0; display: grid; grid-auto-rows: minmax(0, 1fr); transition: opacity 0.4s; } .tests.gone { pointer-events: none; }
  .tests button { display: flex; justify-content: space-between; align-items: center; gap: 10px; border: 0; background: none; border-radius: 9px; padding: 0 12px; font-size: 16px; line-height: 1.1; text-align: left; color: var(--ink-2); transition: background-color 0.2s; }
  .tests button:hover { background: var(--line-soft); } .tests button[aria-pressed='true'] { background: var(--line-soft); color: var(--ink); }
  .tests small { font-family: var(--mono); font-size: 10.5px; color: var(--muted); margin-left: 3px; white-space: nowrap; } .val { font-family: var(--mono); font-size: 13px; white-space: nowrap; color: var(--muted); } [aria-pressed='true'] .val { color: var(--ink); }

  @media (max-width: 1120px) {
    .card { padding: 22px 28px 20px; } nav, .src { padding: 0 28px; } .stage { height: clamp(250px, 100svh - 498px, 334px); }
  }
  @media (max-width: 990px) { .src p:not(.on) { display: none; } .tests { right: 0; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 8px; } .stage { height: 346px; transition: height 0.5s; } .photo { width: 35%; } .early .lines p:not(.on) { display: none; } }
  @media (max-width: 640px) {
    /* seven stops on one line, a dot under each name; the button hangs from the next one */
    nav { position: relative; margin-top: 14px; padding: 0; } .way, .act, .stop.end { display: none; }
    nav::before, nav::after { content: ''; position: absolute; left: 7.143%; right: 7.143%; top: 36px; height: 1.5px; background: #cad5df; } nav::after { background: var(--ink-2); transform: scaleX(var(--p)); transform-origin: 0 50%; transition: transform 0.5s cubic-bezier(0.4, 0, 0.1, 1); }
    .stop { flex: 1 1 0; width: auto !important; height: 46px; border-radius: 8px; font-size: 15px; } .name, .stop:not([style]) .name { position: absolute; top: 14px; padding: 0; transform: translate(-50%, -50%); } .stop .name.hid { opacity: 1; } .stop.next { color: var(--ink); }
    .stop::after { content: ''; position: absolute; z-index: 1; left: 50%; top: 36.75px; width: 9px; height: 9px; box-sizing: border-box; border: 1.5px solid #b4c2cf; border-radius: 50%; background: var(--surface); transform: translate(-50%, -50%); transition: background-color 0.3s 0.2s, border-color 0.3s 0.2s; }
    .stop.been::after { border-color: var(--ink-2); background: var(--ink-2); } .stop.next::after { border-color: var(--ink); background: var(--surface); } .stop[aria-current]::after { width: 12px; height: 12px; border-color: var(--ink); background: var(--ink); }
    .stop.from::before { content: ''; position: absolute; z-index: 2; left: 50%; top: 33.75px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: var(--ink); opacity: 0; animation: tz-step 2.4s 0.9s 5 cubic-bezier(0.4, 0, 0.2, 1); }
    .hang { display: block; position: relative; padding-top: 12px; } .hang::before { content: ''; position: absolute; left: var(--x); top: -5px; width: 1.5px; height: 18px; margin-left: -0.75px; background: var(--ink); transition: left 0.5s cubic-bezier(0.4, 0, 0.1, 1); }
    .go { height: 46px; padding: 0 7px 1px 20px; font-size: 17px; line-height: 1; white-space: nowrap; transform: translateX(var(--at)); transition: transform 0.5s cubic-bezier(0.4, 0, 0.1, 1); } .go .ar { width: 31px; height: 31px; }
    .src { margin-top: 16px; padding: 0 18px; }
    .card { grid-template: 'title' auto 'stage' auto 'line' auto / minmax(0, 1fr); padding: 18px 18px 16px; }
    .card.early { grid-template: 'title' auto 'line' auto 'stage' auto / minmax(0, 1fr); } /* the question before its answer */
    .titles h3 { font-size: 23.5px; } .early .titles h3:not(.on) { display: none; } .lines p { font-size: 16.5px; }
    .stage { height: 250px; margin-top: 14px; } .photo { width: 44%; }
    .photo, .model { border-radius: 10px; }
    .model b { left: 8px; top: 8px; font-size: 16px; } .model i { right: 8px; top: 11px; font-size: 11px; }
    .tag { font-size: 12px; }
    .word { font-size: 13px; padding: 3px 6px 4px; } .word.read { font-size: 12px; padding: 2px 7px 3px; }
    .wd { font-size: 20px; } .pc { font-size: 12px; } .is { font-size: 13px; } .note { font-size: 12.5px; } .mix { font-size: 13.5px; } .n { font-size: 18px; } .when { font-size: 19px; }
    .field { height: 38px; font-size: 17px; } .ask .more { font-size: 13px; padding-top: 7px; }
    .tests { gap: 4px; } .tests button { flex-direction: column; justify-content: center; align-items: flex-start; gap: 3px; padding: 0 5px; font-size: 12.5px; white-space: nowrap; } .tests small { margin-left: 0; font-size: 9.5px; } .val { font-size: 11px; }
  }
  @media (max-width: 350px) { .stop { font-size: 12.5px; } .model i { display: none; } }
  @media (prefers-reduced-motion: reduce) { .flow, .flow.on { display: none; } .word, .word.on, .stop, .way, .way::before, .go, .hang::before, .hard.on .bar, .push.on, .head.on { transition: none; } .ring.next, .way.lead::after, .stop.from::before, .ready .ar svg { animation: none; } }
</style>
