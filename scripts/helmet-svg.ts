/* The 2D-path #78 helmet (PROMPT.md §12 "Helmet", §13 "Helmet look"):
     npx tsx scripts/helmet-svg.ts

   Drawn in code, in two views, fitted to the hold frame of the head clip:
   - front: traced from the phone hold frame (public/img/hero-2d/look-23),
     in its 720×900 coordinates, so it sits exactly over the head.
   - three-quarter: derived from the front outline by treating each row of
     the shell as an ellipse in depth and turning it 35° (used by the helmet
     deep dive on phones).

   The trace:
   1. alpha mask of the hold frame, cut above the collar (hair, face, ears,
      jaw, the top of the neck), plus the two chin-bar corners under the chin;
   2. its outer contour (Moore-neighbour boundary trace), mirrored about the
      face's centre line so the shell is symmetric, then the convex hull;
   3. the hull offset outward by OFFSET px (a shell sits outside the head),
      resampled and smoothed into a closed cubic path.

   The cel look matches the clip: the shell is a clipPath filled with the
   brand livery from lib/livery.ts (its base and pattern; the stripe and "78"
   are re-placed for the view), flat fills, two hard-edged shade bands
   (shadow and highlight, semi-transparent overlays), a dark visor with one
   hard highlight band, and an ink outline at the clip's line weight
   (INK, measured on the hold frame: see measureInk).

   Outputs:
   - public/img/helmets/s78-front.svg   viewBox 0 0 720 900
   - public/img/helmets/s78-34.svg      viewBox cropped to the helmet
   - lib/hero/helmet2d.ts               the front view's inner markup for Hero2D
   - .cache/helmet2d-check*.png         overlays on the hold and a mid frame

   A new clip: rerun head-frames.ts, then this. */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { helmetSvg } from "../lib/livery";

type P = [number, number];

const HOLD = "public/img/hero-2d/look-23.webp";
const MID = "public/img/hero-2d/look-04.webp"; // mid look-up
const HOLD_DESKTOP = "public/img/head/hold.webp";
const VIEW = { w: 720, h: 900 };

/* Fit constants, in phone-frame px. Measured on the hold frame: the collar
   starts widening at y ≈ 600 (the chin's underside line is at 600–617). */
const CUT_Y = 592; // mask rows kept: everything above the collar
const CHIN_BAR: P[] = [
  [244, 624],
  [350, 630],
  [456, 624],
];
const OFFSET = 20; // shell outside the head, px (≈ 9% of the half-width)
const YAW = (35 * Math.PI) / 180; // the three-quarter turn

/* Tokens (app/globals.css) and the brand livery's own colours. */
const GRAPHITE = "#0e1116";
const GRAPHITE_DEEP = "#07090c";
const OFFWHITE = "#f2f4f7";
const BLUE = "#1f6fff";

const BRAND = { slug: "s78", title: "The #78 helmet", livery: { seed: "s78-brand", palette: 0 } };

const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- image analysis ---------- */

async function load(file: string) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Ink line weight: integrated darkness across the face's outer edge (jaw and
    cheeks, where the ink line sits on skin), corrected for the edge's slope.
    Returns the median in px. */
async function measureInk(file: string, y0: number, y1: number): Promise<number> {
  const { data, w } = await load(file);
  const px = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return { l: (data[i] + data[i + 1] + data[i + 2]) / 3, a: data[i + 3] / 255 };
  };
  const edge = (y: number, side: 1 | -1) => {
    let x = side > 0 ? 0 : w - 1;
    while (px(x, y).a < 20 / 255) x += side;
    return x;
  };
  const out: number[] = [];
  for (let y = y0; y <= y1; y++) {
    for (const side of [1, -1] as const) {
      const e = edge(y, side);
      const skin = px(e + side * 12, y).l;
      if (skin < 120) continue;
      let s = 0;
      for (let k = 0; k < 10; k++) {
        const p = px(e + side * k, y);
        s += p.a * Math.max(0, Math.min(1, (skin - p.l) / (skin - 12)));
      }
      const slope = (edge(y + 4, side) - e) / 4;
      out.push(s / Math.sqrt(1 + slope * slope));
    }
  }
  out.sort((a, b) => a - b);
  return out[out.length >> 1];
}

/** Outer boundary of the largest blob in a binary mask (Moore-neighbour trace). */
function traceContour(mask: Uint8Array, w: number, h: number): P[] {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  let start: P | null = null;
  for (let y = 0; y < h && !start; y++) for (let x = 0; x < w; x++) if (at(x, y)) { start = [x, y]; break; }
  if (!start) throw new Error("empty mask");
  const dirs: P[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const out: P[] = [start];
  let cur = start;
  let back = 4; // came from the left
  for (let guard = 0; guard < 1e6; guard++) {
    let found = false;
    for (let k = 1; k <= 8; k++) {
      const d = (back + k) % 8;
      const nx = cur[0] + dirs[d][0];
      const ny = cur[1] + dirs[d][1];
      if (at(nx, ny)) {
        cur = [nx, ny];
        back = (d + 4) % 8;
        found = true;
        break;
      }
    }
    if (!found || (cur[0] === start[0] && cur[1] === start[1])) break;
    out.push(cur);
  }
  return out;
}

function convexHull(pts: P[]): P[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: P[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** The hull grown by d (Minkowski sum with a disc), sampled by its support
    function: one point per degree of outward normal. Clockwise on screen. */
function offsetHull(hull: P[], d: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180;
    const n: P = [Math.cos(a), Math.sin(a)];
    let best = hull[0];
    let bv = -Infinity;
    for (const q of hull) {
      const v = q[0] * n[0] + q[1] * n[1];
      if (v > bv) { bv = v; best = q; }
    }
    out.push([best[0] + n[0] * d, best[1] + n[1] * d]);
  }
  return out;
}

function resample(poly: P[], n: number): P[] {
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push(l);
    total += l;
  }
  const out: P[] = [];
  let i = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const t = (k * total) / n;
    while (acc + segs[i] < t) { acc += segs[i]; i++; }
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const f = segs[i] ? (t - acc) / segs[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}

function smooth(poly: P[], radius: number, passes = 1): P[] {
  let cur = poly;
  for (let p = 0; p < passes; p++) {
    const n = cur.length;
    cur = cur.map((_, i) => {
      let x = 0;
      let y = 0;
      for (let k = -radius; k <= radius; k++) {
        const q = cur[(i + k + n) % n];
        x += q[0];
        y += q[1];
      }
      return [x / (2 * radius + 1), y / (2 * radius + 1)] as P;
    });
  }
  return cur;
}

/** Closed Catmull-Rom spline through the points, as cubic Béziers. */
function closedPath(pts: P[]): string {
  const n = pts.length;
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}

function polyPath(pts: P[], close = true): string {
  return pts.map((p, i) => `${i ? "L" : "M"}${r1(p[0])} ${r1(p[1])}`).join("") + (close ? "Z" : "");
}

function signedArea(poly: P[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

function bbox(poly: P[]) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/* ---------- the front outline ---------- */

async function frontOutline() {
  const { data, w, h } = await load(HOLD);
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < CUT_Y; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) mask[y * w + x] = 1;
  /* The face's centre line: the middle of the jaw rows (below the ears,
     above the neck). */
  let sum = 0;
  let rows = 0;
  for (let y = 470; y <= 520; y += 2) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (l < 0) l = x; r = x; }
    sum += (l + r) / 2;
    rows++;
  }
  const cx = sum / rows;
  const contour = traceContour(mask, w, h);
  const pts: P[] = [...contour, ...CHIN_BAR];
  const mirrored = pts.map(([x, y]) => [2 * cx - x, y] as P);
  const hull = convexHull([...pts, ...mirrored]);
  let outline = offsetHull(hull, OFFSET);
  outline = smooth(resample(outline, 240), 3, 2);
  if (signedArea(outline) < 0) outline.reverse(); // clockwise on screen (y down)
  return { cx, contour, outline };
}

/** Half-width of a closed outline at row y, about cx (max of both sides). */
function halfWidthAt(outline: P[], cx: number, y: number): number {
  let best = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const x = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
    best = Math.max(best, Math.abs(x - cx));
  }
  return best;
}

/* ---------- cel overlays from an outline ---------- */

/** Outward unit normals of a clockwise (screen) closed outline. */
function normals(poly: P[]): P[] {
  const n = poly.length;
  return poly.map((_, i) => {
    const a = poly[(i - 1 + n) % n];
    const b = poly[(i + 1) % n];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    /* Positive area in y-down coordinates is clockwise on screen: outward is (ty, -tx)... checked below. */
    return [ty / l, -tx / l] as P;
  });
}

/** Indices of outline points whose angle from c lies in [a0, a1] (degrees,
    screen: 0 = right, 90 = down), in outline order. */
function sector(poly: P[], c: P, a0: number, a1: number): number[] {
  const idx: number[] = [];
  const norm = (a: number) => ((a % 360) + 360) % 360;
  const span = norm(a1 - a0);
  poly.forEach((p, i) => {
    const a = norm((Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI - a0);
    if (a <= span) idx.push(i);
  });
  /* Rotate so the run is contiguous. */
  for (let k = 1; k < idx.length; k++) if (idx[k] !== idx[k - 1] + 1) return idx.slice(k).concat(idx.slice(0, k));
  return idx;
}

/** A crescent hugging the outline over a sector, `depth` px deep at its middle, tapering to 0. */
function crescent(poly: P[], nrm: P[], c: P, a0: number, a1: number, depth: number): string {
  const idx = sector(poly, c, a0, a1);
  const inner = idx.map((i, k) => {
    const t = Math.sin((Math.PI * k) / (idx.length - 1));
    const dd = depth * Math.pow(t, 0.7) + 2;
    return [poly[i][0] - nrm[i][0] * dd, poly[i][1] - nrm[i][1] * dd] as P;
  });
  /* Push the outer edge out a little so the clip, not the band, makes the edge. */
  const out = idx.map((i) => [poly[i][0] + nrm[i][0] * 6, poly[i][1] + nrm[i][1] * 6] as P);
  return polyPath(out.concat(inner.reverse()));
}

/** A hard streak inset from the outline over a sector. */
function streak(poly: P[], nrm: P[], c: P, a0: number, a1: number, inset: number): string {
  const idx = sector(poly, c, a0, a1);
  const pts = idx.map((i) => [poly[i][0] - nrm[i][0] * inset, poly[i][1] - nrm[i][1] * inset] as P);
  return polyPath(pts, false);
}

/* ---------- the livery ---------- */

function livery() {
  const svg = helmetSvg(BRAND, "x", true);
  const body = svg.match(/<g clip-path="url\(#helmet-x-clip\)">([\s\S]*)<\/g><path d="M214/);
  if (!body) throw new Error("livery markup changed: update helmet-svg.ts");
  let inner = body[1];
  const seventyEight = inner.match(/<g fill="none" stroke="(#[0-9a-f]{6})" stroke-width="12"[^>]*>([\s\S]*?)<\/g>/);
  if (!seventyEight) throw new Error("livery '78' not found");
  inner = inner.replace(seventyEight[0], "").replace(/<path [^>]*stroke="#1f6fff"[^>]*\/>/, "");
  return { pattern: inner, ink: seventyEight[1], glyph: seventyEight[2] };
}

/* ---------- the views ---------- */

type View = {
  outline: P[];
  visor: P[];
  stripe: P[]; // the brand stripe's centre line
  glyph: string; // transform for the "78" (livery coords → view)
  shadow: [number, number]; // sector, degrees
  light: [number, number];
  visorLight: P[];
};

function visorFront(cx: number): P[] {
  const hw = 168; // half-width incl. the round ends
  const top = 300;
  const bot = 404;
  const rEnd = (bot - top) / 2 - 4;
  const pts: P[] = [];
  const x0 = cx - hw + rEnd;
  const x1 = cx + hw - rEnd;
  /* top edge, left to right: lower at the ends */
  for (let i = 0; i <= 40; i++) {
    const x = x0 + ((x1 - x0) * i) / 40;
    const u = (x - cx) / hw;
    pts.push([x, top + 10 * u * u]);
  }
  /* right end */
  const ry = (top + 10 * ((x1 - cx) / hw) ** 2 + bot - 6) / 2;
  for (let i = 1; i < 16; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 16;
    pts.push([x1 + Math.cos(a) * rEnd * 1.0, ry + Math.sin(a) * ((bot - 6 - (top + 10 * ((x1 - cx) / hw) ** 2)) / 2)]);
  }
  /* bottom edge, right to left: a slight rise over the nose */
  for (let i = 0; i <= 40; i++) {
    const x = x1 - ((x1 - x0) * i) / 40;
    const u = (x - cx) / hw;
    pts.push([x, bot - 6 * (1 - u * u) - 6 * u * u]);
  }
  for (let i = 1; i < 16; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / 16;
    pts.push([x0 + Math.cos(a) * rEnd, ry + Math.sin(a) * ((bot - 6 - (top + 10 * ((x0 - cx) / hw) ** 2)) / 2)]);
  }
  return pts;
}

function render(view: View, ids: string, ink: number, liv: ReturnType<typeof livery>): string {
  const shell = closedPath(resample(view.outline, 72));
  const b = bbox(view.outline);
  const c: P = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const nrm = normals(view.outline);
  const W = b.x1 - b.x0;
  const s = Math.max(W / 400, (b.y1 - b.y0) / 340);
  const visor = polyPath(view.visor);
  const rim = 12;
  return [
    `<defs>`,
    `<clipPath id="${ids}-shell"><path d="${shell}"/></clipPath>`,
    `<clipPath id="${ids}-paint"><path d="${shell}" transform="translate(0 ${-rim})"/></clipPath>`,
    `<clipPath id="${ids}-visor"><path d="${visor}"/></clipPath>`,
    `</defs>`,
    `<g clip-path="url(#${ids}-shell)">`,
    /* the rubber rim under the shell's lower edge */
    `<rect x="${r1(b.x0 - 8)}" y="${r1(b.y0 - 8)}" width="${r1(W + 16)}" height="${r1(b.y1 - b.y0 + 16)}" fill="${GRAPHITE}"/>`,
    `<g clip-path="url(#${ids}-paint)">`,
    `<g transform="translate(${r1(b.x0)} ${r1(b.y0)}) scale(${s.toFixed(3)})">${liv.pattern}</g>`,
    `<path d="${polyPath(view.stripe, false)}" fill="none" stroke="${BLUE}" stroke-width="18"/>`,
    `<g transform="${view.glyph}" fill="none" stroke="${liv.ink}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round">${liv.glyph}</g>`,
    `</g>`,
    /* cel bands over the paint: a flat mid tone, a hard shadow band on the
       far side and one hard highlight streak (shadow / mid / highlight) */
    `<rect x="${r1(b.x0 - 8)}" y="${r1(b.y0 - 8)}" width="${r1(W + 16)}" height="${r1(b.y1 - b.y0 + 16)}" fill="${GRAPHITE}" fill-opacity="0.06"/>`,
    `<path d="${crescent(view.outline, nrm, c, view.shadow[0], view.shadow[1], W * 0.17)}" fill="${GRAPHITE}" fill-opacity="0.2"/>`,
    `<path d="${streak(view.outline, nrm, c, view.light[0], view.light[1], 26)}" fill="none" stroke="${OFFWHITE}" stroke-opacity="0.9" stroke-width="14" stroke-linecap="round"/>`,
    `</g>`,
    /* the visor, kept inside the shell (it wraps round the edge in the 3/4 view) */
    `<g clip-path="url(#${ids}-shell)">`,
    `<path d="${visor}" fill="${GRAPHITE_DEEP}"/>`,
    `<path d="${polyPath(view.visorLight)}" fill="${OFFWHITE}" fill-opacity="0.22" clip-path="url(#${ids}-visor)"/>`,
    `<path d="${visor}" fill="none" stroke="${GRAPHITE}" stroke-width="${ink}" stroke-linejoin="round"/>`,
    `</g>`,
    `<path d="${shell}" fill="none" stroke="${GRAPHITE}" stroke-width="${ink}" stroke-linejoin="round"/>`,
  ].join("");
}

/** One hard, slanted highlight band across the visor's left third. */
function visorLightBand(visor: P[], slant: number): P[] {
  const b = bbox(visor);
  const x = b.x0 + (b.x1 - b.x0) * 0.2;
  return [
    [x + slant, b.y0 - 4],
    [x + slant + 26, b.y0 - 4],
    [x + 26, b.y1 + 4],
    [x, b.y1 + 4],
  ];
}

async function main() {
  const inkPhone = await measureInk(HOLD, 470, 520);
  const inkDesk = await measureInk(HOLD_DESKTOP, 525, 578);
  const INK = r1(inkPhone);
  console.log(`ink line weight: ${inkPhone.toFixed(2)} px at 900 px tall, ${inkDesk.toFixed(2)} px at 1000 px tall`);

  const { cx, outline } = await frontOutline();
  const liv = livery();
  const fb = bbox(outline);
  console.log(`face centre x ${cx.toFixed(1)}; front shell x ${fb.x0.toFixed(0)}–${fb.x1.toFixed(0)}, y ${fb.y0.toFixed(0)}–${fb.y1.toFixed(0)}`);

  /* front */
  const visor = visorFront(cx);
  const vb = bbox(visor);
  const stripeFront: P[] = [
    [cx, fb.y0 - 10],
    [cx, vb.y0 - 22],
  ];
  /* "78" on the chin bar: the livery glyph spans x 84–194, y 214–284. */
  const gScale = 0.62;
  const gx = cx - ((84 + 194) / 2) * gScale;
  const gy = 520 - ((214 + 284) / 2) * gScale;
  const front: View = {
    outline,
    visor,
    stripe: stripeFront,
    glyph: `translate(${r1(gx)} ${r1(gy)}) scale(${gScale})`,
    shadow: [-60, 75],
    light: [200, 245],
    visorLight: visorLightBand(visor, 22),
  };

  /* three-quarter: each row is an ellipse in depth, turned by YAW. */
  const top = fb.y0;
  const bottom = fb.y1;
  const H = bottom - top;
  const backRise = 0.2 * H; // the neck opening sits higher at the back
  /* the chin bar stands proud of the face below the visor */
  const depthFront = (y: number, w: number) => w * (0.95 + 0.4 * Math.max(0, (y - (top + 0.6 * H)) / (0.4 * H)));
  const depthBack = (w: number) => w * 1.2;
  const cosA = Math.cos(YAW);
  const sinA = Math.sin(YAW);
  const proj = (x: number, z: number) => cx + (x - cx) * cosA + z * sinA;
  const surf = (x: number, y: number): P => {
    const w = halfWidthAt(outline, cx, y) || 1;
    const u = Math.max(-1, Math.min(1, (x - cx) / w));
    return [proj(x, depthFront(y, w) * Math.sqrt(1 - u * u)), y];
  };
  const mw = VIEW.w + 200;
  const mh = VIEW.h;
  const m = new Uint8Array(mw * mh);
  for (let y = Math.ceil(top); y <= Math.floor(bottom); y++) {
    const w = halfWidthAt(outline, cx, y);
    if (!w) continue;
    const df = depthFront(y, w);
    const db = depthBack(w);
    /* below (bottom - backRise) the back is cut away, rising linearly */
    const zMinRow = y > bottom - backRise ? -db * (1 - (y - (bottom - backRise)) / backRise) * 1 : -Infinity;
    for (let u = -1; u <= 1; u += 0.005) {
      const x = cx + u * w;
      const root = Math.sqrt(Math.max(0, 1 - u * u));
      const zf = df * root;
      const zb = Math.max(-db * root, zMinRow);
      if (zb > zf) continue;
      const a = Math.floor(proj(x, zb)) + 100;
      const b2 = Math.ceil(proj(x, zf)) + 100;
      for (let X = Math.max(0, a); X <= Math.min(mw - 1, b2); X++) m[y * mw + X] = 1;
    }
  }
  let o34 = traceContour(m, mw, mh).map(([x, y]) => [x - 100 + 0.5, y + 0.5] as P);
  o34 = smooth(resample(o34, 240), 3, 2);
  if (signedArea(o34) < 0) o34.reverse();
  const visor34 = visor.map(([x, y]) => surf(x, y));
  const stripe34: P[] = [];
  for (let y = fb.y0 + 2; y <= vb.y0 - 22; y += 6) stripe34.push(surf(cx, y));
  const chin = surf(cx, 520);
  const three: View = {
    outline: o34,
    visor: visor34,
    stripe: stripe34,
    glyph: `translate(${r1(chin[0] - ((84 + 194) / 2) * gScale * cosA)} ${r1(gy)}) scale(${r1(gScale * cosA * 1000) / 1000} ${gScale})`,
    shadow: [100, 250],
    light: [215, 265],
    visorLight: visorLightBand(visor34, 18),
  };
  const b34 = bbox(o34);
  const pad = 16;
  const vb34 = [Math.floor(b34.x0 - pad), Math.floor(b34.y0 - pad), Math.ceil(b34.x1 - b34.x0 + 2 * pad), Math.ceil(b34.y1 - b34.y0 + 2 * pad)];

  const frontInner = render(front, "s78h2d", INK, liv);
  const frontFile = render(front, "s78f", INK, liv);
  const threeFile = render(three, "s78q", INK, liv);
  const wrap = (vbx: string, label: string, id: string, inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbx}" role="img" aria-labelledby="${id}-title"><title id="${id}-title">${label}</title>${inner}</svg>\n`;

  mkdirSync("public/img/helmets", { recursive: true });
  mkdirSync(".cache", { recursive: true });
  writeFileSync("public/img/helmets/s78-front.svg", wrap(`0 0 ${VIEW.w} ${VIEW.h}`, "The #78 helmet, front view", "s78f", frontFile));
  writeFileSync("public/img/helmets/s78-34.svg", wrap(vb34.join(" "), "The #78 helmet, three-quarter view", "s78q", threeFile));
  writeFileSync(
    "lib/hero/helmet2d.ts",
    `/* Generated by scripts/helmet-svg.ts: do not edit. The #78 helmet's front
   view for the 2D hero (PROMPT.md §12), fitted to the phone hold frame
   (public/img/hero-2d/look-23) in its own 720×900 coordinates. Inline
   HELMET_2D_FRONT inside an <svg viewBox={HELMET_2D_VIEWBOX}> that overlays
   the head canvas edge to edge. Its ids are prefixed "s78h2d-". */

export const HELMET_2D_VIEWBOX = "0 0 ${VIEW.w} ${VIEW.h}";
export const HELMET_2D_SIZE = { w: ${VIEW.w}, h: ${VIEW.h} } as const;
/** The ink line weight, px at 900 px tall (measured on the hold frame). */
export const HELMET_2D_INK = ${INK};
/** The shell's outline: for hit-testing the press-and-hold. */
export const HELMET_2D_OUTLINE = "${closedPath(resample(outline, 72))}";
/** The front view's inner markup (defs, shell, visor, ink). */
export const HELMET_2D_FRONT = ${JSON.stringify(frontInner)};
`,
  );

  /* visual checks */
  const overlay = async (frame: string, out: string, alpha = 1) => {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${VIEW.h}" viewBox="0 0 ${VIEW.w} ${VIEW.h}"><g opacity="${alpha}">${frontFile}</g></svg>`,
    );
    const head = await sharp(frame).png().toBuffer();
    await sharp({ create: { width: VIEW.w, height: VIEW.h, channels: 4, background: GRAPHITE } })
      .composite([{ input: head }, { input: svg }])
      .png()
      .toFile(out);
  };
  await overlay(HOLD, ".cache/helmet2d-check.png");
  await overlay(HOLD, ".cache/helmet2d-check-ghost.png", 0.55);
  await overlay(MID, ".cache/helmet2d-check-mid.png", 0.55);
  await sharp(Buffer.from(wrap(vb34.join(" "), "x", "c", threeFile).replace("<svg ", `<svg width="${vb34[2]}" height="${vb34[3]}" `)))
    .flatten({ background: GRAPHITE })
    .png()
    .toFile(".cache/helmet2d-34.png");

  /* how much head shows outside the shell on the hold frame and a mid frame */
  for (const f of [HOLD, MID]) {
    const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${VIEW.h}"><path d="${closedPath(resample(outline, 72))}" fill="#fff"/></svg>`))
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { data, w } = await load(f);
    let outside = 0;
    let maxOut = 0;
    for (let y = 0; y < CUT_Y; y++)
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] <= 128) continue;
        if (mask.data[(y * mask.info.width + x) * mask.info.channels] < 128) {
          outside++;
          let d = 0;
          for (let r = 1; r < 200; r++) {
            const ok = (xx: number, yy: number) => mask.data[(yy * mask.info.width + xx) * mask.info.channels] >= 128;
            if (ok(Math.min(w - 1, x + r), y) || ok(Math.max(0, x - r), y) || ok(x, Math.min(VIEW.h - 1, y + r))) { d = r; break; }
          }
          maxOut = Math.max(maxOut, d);
        }
      }
    console.log(`${f}: head px outside the shell above the collar: ${outside} (max ${maxOut} px out)`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
