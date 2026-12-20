// Where head 11's class token looks on the photo, as drawn in Fig. 2: one map for the head's own level (16 x 16
// patches) and for its card in layer 21 (the same map averaged over a 5 x 5 grid), so the card really is a small
// version of what it opens into. Illustrative: every weight; most of them are on the water (bottom rows).
function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
const r = rng(7);
const RAW = Array.from({ length: 16 }, (_, i) => Array.from({ length: 16 }, (_, j) => {
  const water = i >= 11 ? 1.4 + 0.8 * r() : 0;
  const bird = i >= 2 && i <= 10 && j >= 3 && j <= 9 ? 0.25 * r() : 0;
  return 0.04 * r() + water * (0.5 + 0.5 * Math.sin(j * 0.9 + i)) ** 2 + bird;
}));
const TOT = RAW.flat().reduce((a, b) => a + b, 0);
export const A = RAW.map((row) => row.map((v) => v / TOT));
export const WATER = A.slice(11).flat().reduce((a, b) => a + b, 0);

const N = 5;
const overlap = (cell, k) => Math.max(0, Math.min(cell + 1, ((k + 1) * 16) / N) - Math.max(cell, (k * 16) / N));
const peak = (M) => { const m = Math.max(...M.flat()); return M.map((row) => row.map((v) => v / m)); };
const grid = (f) => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => f(i, j)));
const HEAD_11 = peak(grid((y, x) => A.reduce((s, row, i) => s + overlap(i, y) * row.reduce((t, v, j) => t + overlap(j, x) * v, 0), 0)));

// the other heads: a soft spot somewhere on the image, plus a little everywhere
const q = rng(21);
const other = () => {
  const cy = q() * 4, cx = q() * 4, w = 0.9 + 1.6 * q();
  return peak(grid((i, j) => Math.exp(-((i - cy) ** 2 + (j - cx) ** 2) / w) + 0.35 * q() ** 2));
};
export const CARDS = Array.from({ length: 16 }, (_, h) => (h === 10 ? HEAD_11 : other())); // each 5 x 5, peak 1
