// Instrument Serif has no glyph for U+2011 (non-breaking hyphen). Titles use it to stop
// "Vision-/Language" splits; here each such word becomes a no-wrap span with a normal,
// slightly tightened hyphen.
const NBH = /‑/g;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function keepHyphens(s: string): string {
  return s
    .split(' ')
    .map((w) => (w.includes('\u2011') ? `<span class="nw">${esc(w).replace(NBH, '<span class="hy">-</span>')}</span>` : esc(w)))
    .join(' ');
}

export const plain = (s: string) => s.replace(NBH, '-');
