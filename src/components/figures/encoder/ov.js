// The OV matrix of head 11 as drawn in Fig. 2: a synthetic rank-64 matrix, shown by its 16 x 16 corner.
// One source for three levels (the head, its components, one component), so the matrix and the read and write
// strips stay the same objects while the figure zooms. Illustrative: every entry and singular value.
function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
const r0 = rng(11);

export const TARGET = 6; // the component the example follows (component 7)

export const comps = Array.from({ length: 64 }, (_, k) => ({
  s: 1.6 * Math.exp(-k / 14) + 0.12 + 0.05 * r0(),
  r: Array.from({ length: 16 }, () => r0() * 2 - 1),
  w: Array.from({ length: 16 }, () => r0() * 2 - 1),
  phi: (r0() * 2 - 1) * 0.45,
}));
// singular values come in descending order
comps.map((c) => c.s).sort((a, b) => b - a).forEach((s, k) => (comps[k].s = s));
comps[TARGET].phi = 0.95; // on this photo, the component reads a lot

// CUM[k]: the matrix rebuilt from the top k + 1 components
export const CUM = [];
{
  let acc = Array.from({ length: 16 }, () => Array(16).fill(0));
  for (const c of comps) {
    acc = acc.map((row, i) => row.map((v, j) => v + c.s * c.w[i] * c.r[j]));
    CUM.push(acc);
  }
}
export const OV = CUM[63];
export const mMax = Math.max(...OV.flat().map(Math.abs));

// signed values: ink for positive, warm sand for negative
export const div = (v, m) => {
  const t = Math.max(-1, Math.min(1, v / m));
  return t >= 0 ? `rgba(52,48,42,${0.06 + 0.86 * t})` : `rgba(168,128,78,${0.06 + 0.86 * -t})`;
};
