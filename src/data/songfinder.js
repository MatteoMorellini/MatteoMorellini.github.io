// From the SongFinder report (github.com/MatteoMorellini/SongFinder, docs/report.pdf), 500 queries per condition.
// Accuracy is the report's Table 3, adjusted for duplicate recordings in the collection.
export const CONDITIONS = [
  { c: 'Clean, 10 s', group: 'clean', shazam: [100.0, 459.5, 0.514], grafp: [98.8, 234.2, 0.681] },
  { c: 'Clean, 5 s', group: 'clean', shazam: [100.0, 256.9, 0.369], grafp: [98.0, 109.6, 0.61] },
  { c: 'Clean, 3 s', group: 'clean', shazam: [100.0, 182.3, 0.26], grafp: [98.6, 82.0, 0.544] },
  { c: 'Noise, 10 dB', group: 'noise', shazam: [97.8, 449.3, 0.396], grafp: [98.6, 235.2, 0.611] },
  { c: 'Noise, 5 dB', group: 'noise', shazam: [97.4, 438.6, 0.344], grafp: [98.6, 234.0, 0.56] },
  { c: 'Noise, 0 dB', group: 'noise', shazam: [87.8, 422.9, 0.269], grafp: [95.8, 234.4, 0.431] },
  { c: 'Reverb', group: 'reverb', shazam: [91.0, 445.8, 0.123], grafp: [98.4, 233.6, 0.534] },
  { c: 'Reverb + noise 5 dB', group: 'reverb', shazam: [80.4, 407.1, 0.085], grafp: [98.0, 233.3, 0.418] },
];
// Table 6: Shazam-style query hash budget (10 clean 10 s queries). [max hashes, accuracy %, confidence, query ms]
export const BUDGET = [
  [50, 100, 0.207, 134], [100, 100, 0.289, 129], [200, 100, 0.384, 155], [300, 100, 0.448, 188],
  [500, 100, 0.525, 274], [750, 100, 0.561, 430], [1000, 100, 0.577, 635], [1500, 100, 0.608, 1239],
  [2000, 100, 0.624, 2241], ['all', 100, 0.339, 1969673],
];
