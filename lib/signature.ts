/* The signature (PROMPT.md §13): one continuous stroke, because DrawSVG
   draws a path, not filled letter outlines.

   Built from the Hershey "Script 1-stroke" glyphs (Hershey font `scripts`,
   the simplex script), as converted to JSON by the `hersheytext` npm
   package (2.0.0, hersheytext.json). Only the glyphs the three names need
   are copied below, unchanged.

   The Hershey Fonts were originally created by Dr. A. V. Hershey while
   working at the U. S. National Bureau of Standards. The format of the
   Font data in this distribution was originally created by James Hurt,
   Cognition, Inc., 900 Technology Park Drive, Billerica, MA 01821.
   (Acknowledgement required by the Hershey distribution terms; see
   LICENSES/LicenseRef-Hershey.txt and CREDITS.md.)

   How the stroke is made:
   - Lowercase script glyphs start and end on the join line (y 17), so each
     one is placed where the previous one ends and the letters connect as
     written.
   - Pen lifts inside a glyph (the second stroke of n, s, v, g, y, h) become
     a short connecting line, which mostly retraces ink already drawn.
   - Capitals, the bowl letters (a, g) and the gap between words are reached
     by a connector, the way a fast signature runs on without lifting. The
     S's closing curl is replaced by a loop under it (EXITS).
   - The name is one unbroken stroke. Only the i and j dots, which cannot
     sit on it, follow as short ticks after it, in the same path.
   - The joined polyline is smoothed with Catmull-Rom splines into cubic
     Béziers and fitted into the 800 × 180 view.

   Three variants; Srinivasan picks one at Checkpoint 1. Until then the
   site uses "srinivasan", the brief's default. */

export const SIGNATURE_VARIANTS = { srini: "Srini", srinivasan: "Srinivasan", full: "Srinivasan Vijayaraghavan" } as const;
export type SignatureVariant = keyof typeof SIGNATURE_VARIANTS;
export const SIGNATURE_VIEW = { w: 800, h: 180 } as const;

/* Hershey `scripts` glyph data (y down, baseline at 22, join line at 17). */
const GLYPHS: Record<string, string> = {
  S: "M0,22 L2,21 4,19 7,15 9,12 11,8 12,5 12,2 11,1 10,1 9,2 8,4 8,6 9,8 11,10 14,12 16,14 17,16 17,18 16,20 15,21 12,22 8,22 5,21 3,19 2,17 2,15",
  V: "M5,8 L3,7 2,5 2,4 3,2 5,1 6,1 8,2 9,4 9,6 8,10 7,13 6,17 6,20 7,22 9,22 11,21 14,18 16,15 18,11 19,8 20,4 20,2 19,1 18,1 17,2 16,4 16,6 17,9 19,11 21,12",
  a: "M9,16 L8,14 6,13 4,13 2,14 1,15 0,17 0,19 1,21 3,22 5,22 7,21 8,19 10,13 9,18 9,21 10,22 11,22 13,21 14,20 16,17",
  g: "M9,16 L8,14 6,13 4,13 2,14 1,15 0,17 0,19 1,21 3,22 5,22 7,21 8,20 M10,13 L8,20 4,31 3,33 1,34 0,33 0,31 1,28 4,25 7,23 9,22 12,20 15,17",
  h: "M0,17 L2,14 5,9 6,7 7,4 7,2 6,1 4,2 3,4 2,8 1,14 0,22 M0,22 L1,19 2,17 4,14 6,13 8,13 9,14 9,16 8,19 8,21 9,22 10,22 12,21 13,20 15,17",
  i: "M3,8 L3,9 4,9 4,8 3,8 M0,17 L2,13 0,19 0,21 1,22 2,22 4,21 5,20 7,17",
  j: "M3,8 L3,9 4,9 4,8 3,8 M0,17 L2,13 -4,31 -5,33 -7,34 -8,33 -8,31 -7,28 -4,25 -1,23 1,22 4,20 7,17",
  n: "M0,17 L2,14 4,13 5,14 5,15 4,19 3,22 M4,19 L5,17 7,14 9,13 11,13 12,14 12,16 11,19 11,21 12,22 13,22 15,21 16,20 18,17",
  r: "M0,17 L2,14 3,12 3,14 6,14 7,15 7,17 6,20 6,21 7,22 8,22 10,21 11,20 13,17",
  s: "M0,17 L2,14 3,12 3,14 5,17 6,19 6,21 4,22 M0,21 L2,22 6,22 8,21 9,20 11,17",
  v: "M0,17 L2,13 1,18 1,21 2,22 3,22 6,21 8,19 9,16 9,13 M9,13 L10,17 11,18 13,18 15,17",
  y: "M0,17 L2,13 0,19 0,21 1,22 3,22 5,21 7,19 9,16 M10,13 L4,31 3,33 1,34 0,33 0,31 1,28 4,25 7,23 9,22 12,20 15,17",
};

type Pt = [number, number];
const JOIN_Y = 17;
const BASELINE = 22;
const WORD_GAP = 10;

/* The capital S ends in a curl on its left side, so running on from there
   would strike through the letter. Its last `trim` points are left off and
   the stroke loops under the S into the next letter instead. */
const EXITS: Record<string, { trim: number; via: Pt[] }> = {
  S: { trim: 3, via: [[2, 23], [7, 25], [13, 24]] },
};

function strokes(d: string): Pt[][] {
  return d
    .split("M")
    .filter((s) => s.trim())
    .map((s) =>
      s
        .replace("L", " ")
        .trim()
        .split(/\s+/)
        .map((p) => p.split(",").map(Number) as Pt),
    );
}

/* A dot (the i and j tittle): a stroke smaller than 2 units each way. */
function isDot(s: Pt[]): boolean {
  const xs = s.map((p) => p[0]);
  const ys = s.map((p) => p[1]);
  return Math.max(...xs) - Math.min(...xs) <= 2 && Math.max(...ys) - Math.min(...ys) <= 2;
}

/* Joins the glyphs of `text` into one polyline in Hershey units, plus the
   centres of the i and j dots. */
function polyline(text: string): { pts: Pt[]; dots: Pt[] } {
  const pts: Pt[] = [];
  const dots: Pt[] = [];
  let prevMax = 0;
  let prevJoins = false;
  let gap = 0;
  for (const ch of text.replace(/\s+/g, " ")) {
    if (ch === " ") {
      gap = WORD_GAP;
      continue;
    }
    const d = GLYPHS[ch];
    if (!d) throw new Error(`signature: no Hershey glyph for "${ch}"`);
    const all = strokes(d);
    const glyph = all.filter((s) => !isDot(s));
    const exit = EXITS[ch];
    if (exit) glyph[glyph.length - 1] = glyph[glyph.length - 1].slice(0, -exit.trim);
    const flat = glyph.flat();
    const start = flat[0];
    /* Left edge above the baseline, so a descender (j) may tuck under the
       previous letter. */
    const left = Math.min(...flat.filter((p) => p[1] <= BASELINE).map((p) => p[0]));
    const startsOnJoin = start[1] === JOIN_Y && start[0] === left;
    const dx = pts.length === 0 ? -left : prevMax + (gap || (startsOnJoin && prevJoins ? 0 : 1)) - left;
    /* Bowl letters start inside the bowl: the connector goes over its top. */
    if (pts.length > 0 && start[1] < JOIN_Y) pts.push([dx + left + 8, 12]);
    for (const stroke of glyph) for (const [x, y] of stroke) pts.push([x + dx, y]);
    for (const [x, y] of exit?.via ?? []) pts.push([x + dx, y]);
    for (const dot of all.filter(isDot)) {
      const cx = dot.reduce((t, p) => t + p[0], 0) / dot.length;
      const cy = dot.reduce((t, p) => t + p[1], 0) / dot.length;
      dots.push([cx + dx, cy]);
    }
    const end = flat[flat.length - 1];
    prevMax = Math.max(...flat.filter((p) => p[1] <= BASELINE).map((p) => p[0])) + dx;
    prevJoins = !exit && end[1] === JOIN_Y;
    gap = 0;
  }
  /* Remove repeated points (where a join or a pen lift lands on the same spot). */
  return { pts: pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]), dots };
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/* One continuous stroke through the joined glyphs, smoothed with uniform
   Catmull-Rom splines (as cubic Béziers) and fitted into the view. */
export function signaturePath(text: string): { d: string; width: number } {
  const { pts: raw, dots } = polyline(text);
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 14;
  const scale = Math.min((SIGNATURE_VIEW.w - 2 * pad) / (x1 - x0), (SIGNATURE_VIEW.h - 2 * pad) / (y1 - y0));
  const ox = (SIGNATURE_VIEW.w - (x1 - x0) * scale) / 2;
  const oy = (SIGNATURE_VIEW.h - (y1 - y0) * scale) / 2;
  const p = raw.map(([x, y]): Pt => [ox + (x - x0) * scale, oy + (y - y0) * scale]);

  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(i - 1, 0)];
    const b = p[i];
    const c = p[i + 1];
    const e = p[Math.min(i + 2, p.length - 1)];
    const c1: Pt = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2: Pt = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(c[0])} ${f(c[1])}`;
  }
  /* The i and j dots come last, as a hand dots them after the name: each is
     a short tick (its own subpath, so DrawSVG draws them in order). */
  for (const [x, y] of dots) {
    const cx = ox + (x - x0) * scale;
    const cy = oy + (y - y0) * scale;
    d += ` M${f(cx - 1.2)} ${f(cy + 0.8)} L${f(cx + 1.2)} ${f(cy - 0.8)}`;
  }
  return { d, width: SIGNATURE_VIEW.w };
}
