/* The livery paint kit (v15): how every #78 helmet is painted, the home
   helmet (liveryHome.ts) and the 23 project helmets (liveryArt.ts).

   The model's UVs are a scan atlas, so paint is placed by direction: every
   point of the shell has a longitude t (0 at the visor, +90 the side that
   is on the viewer's right from the front, ±180 the rear) and a latitude f
   (0 level with the visor's middle, 90 the crown), in degrees, seen from
   the shell's middle. A livery is drawn once in (t, f) and lands on two
   canvases ("charts") that the cel shader samples (celHelmet):
   - the wall: t across, f up, all the way round;
   - the cap: the crown seen from above, so nothing pinches at the pole.
   Both come from the same shapes, so panels run over the crown unbroken.
   Because every side is painted from outside, lettering reads the right
   way all the way round.

   A third chart (scripts/lib: the flat side view) implements the same
   Chart interface and writes SVG. */

export type Pt = [number, number];
export type Loop = Pt[];
/** A flat colour, or a fade: `v` by latitude (chrome, candy), `h` by the
    distance round from the visor, 0 to 180. */
export type Paint = string | { v: [number, string][] } | { h: [number, string][] };
/** Pinstripes round a panel, outermost first: colour and the width showing
    outside the panel, in degrees. */
export type Edges = [string, number][];
/** A drawn mark: path data in a box 100 tall centred on 0,0 (y down). */
export type Ink = { d: string; fill?: string; stroke?: string; w?: number };
export type Face = "T" | "M";

export interface Chart {
  /** The crown seen from above (it takes crown art whole). */
  readonly cap: boolean;
  /** Closed shapes and open lines, already split fine enough to curve. */
  fill(loops: Loop[], paint: Paint, edges?: Edges): void;
  line(line: Loop, colour: string, width: number, ends?: CanvasLineCap): void;
  /** Draw marks in a local frame: 1 unit = 1 degree × size / 100, y down. */
  mark(m: Frame, inks: Ink[]): void;
  text(m: Frame, text: string, o: TextStyle): void;
}
/** A local frame on the shell: centre, size (degrees tall), turn (degrees
    clockwise), slant and horizontal stretch. */
export type Frame = { t: number; f: number; size: number; turn: number; slant: number; wide: number };
/** Lettering, sized by its capitals. `icon` (a mark in its own 100 box)
    leads it, `plate` is a box behind it (fill, padding across and up,
    corner radius, in hundredths of the size), and anything between two
    asterisks is set in `alt`. */
export type TextStyle = {
  face: Face;
  weight: number;
  track: number;
  fill: string;
  alt?: string;
  edges?: Edges;
  align: CanvasTextAlign;
  max?: number;
  icon?: Ink[];
  plate?: [string, number, number, number];
  /** Only inside this shape (never mirrored). */
  clip?: Loop;
};

/* ------------------------------------------------------------- geometry */

const RAD = Math.PI / 180;
const sin = (a: number) => Math.sin(a * RAD);
const cos = (a: number) => Math.cos(a * RAD);

/** Split every long segment, so straight edges curve with the shell. */
function dense(loop: Loop, step = 3, closed = true): Loop {
  const out: Loop = [];
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const a = loop[i];
    out.push(a);
    if (i === n - 1 && !closed) break;
    const b = loop[(i + 1) % n];
    const k = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let j = 1; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  return out;
}

/** A smooth curve through the points (Catmull-Rom), 8 steps a span. */
export function spline(p: Pt[]): Loop {
  if (p.length < 3) return p;
  const out: Loop = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i];
    const b = p[i];
    const c = p[i + 1];
    const d = p[i + 2] ?? c;
    for (let s = 1; s <= 8; s++) {
      const u = s / 8;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3),
        ) as Pt,
      );
    }
  }
  return out;
}

/** "t,f t,f | t,f …" → points. Runs between bars are smooth curves; a bar
    is a corner. */
export const pts = (s: string): Loop =>
  s.split("|").flatMap((run) => spline(run.trim().split(/\s+/).map((p) => p.split(",").map(Number) as Pt)));

const path = (s: string | Loop): Loop => dense(typeof s === "string" ? pts(s) : s, 3, false);

/** A tapering sweep along a curve: `w` is its width at even steps along. */
export function sweep(s: string | Loop, w: number[]): Loop {
  const c = path(s);
  const n = c.length - 1;
  const side = (k: 1 | -1) =>
    c.map(([t, f], i): Pt => {
      const a = c[Math.max(0, i - 1)];
      const b = c[Math.min(n, i + 1)];
      const g = Math.max(0.2, cos(f));
      const dx = (b[0] - a[0]) * g;
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const u = (i / n) * (w.length - 1);
      const j = Math.min(w.length - 2, Math.floor(u));
      const q = (w[j] + (w[j + 1] - w[j]) * (u - j)) / 2;
      return [t - (k * q * dy) / l / g, f + (k * q * dx) / l];
    });
  return [...side(1), ...side(-1).reverse()];
}

/** The point r degrees from c, at a degrees clockwise from straight up. */
export function polar([t, f]: Pt, r: number, a: number): Pt {
  const s = sin(f) * cos(r) + cos(f) * sin(r) * cos(a);
  return [t + Math.atan2(sin(a) * sin(r) * cos(f), cos(r) - sin(f) * s) / RAD, Math.asin(Math.max(-1, Math.min(1, s))) / RAD];
}

const steps = (a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);

export const disc = (c: Pt, r: number, n = 56): Loop => steps(0, 360, n).slice(0, -1).map((a) => polar(c, r, a));
/** A wedge of a ring round c: from r0 to r1, angles a0 to a1. */
export const wedge = (c: Pt, r0: number, r1: number, a0: number, a1: number): Loop => {
  const a = steps(a0, a1, Math.max(2, Math.ceil(Math.abs(a1 - a0) / 5)));
  return [...a.map((x) => polar(c, r1, x)), ...a.reverse().map((x) => polar(c, r0, x))];
};
/** n rays round c, each `duty` of its slot wide. */
export const rays = (c: Pt, r0: number, r1: number, n: number, duty = 0.5, a0 = 0, span = 360): Loop[] =>
  Array.from({ length: n }, (_, i) => wedge(c, r0, r1, a0 + (span / n) * i, a0 + (span / n) * (i + duty)));
/** A star (or a burst) of n points. */
export const star = (c: Pt, r0: number, r1: number, n: number, a0 = 0): Loop =>
  Array.from({ length: n * 2 }, (_, i) => polar(c, i % 2 ? r0 : r1, a0 + (180 / n) * i));
/** A regular polygon. */
export const gon = (c: Pt, r: number, n: number, a0 = 0): Loop => Array.from({ length: n }, (_, i) => polar(c, r, a0 + (360 / n) * i));
/** Points given flat round c (x right, y up, degrees), set on the curve. */
export const flat = (c: Pt, p: Pt[]): Loop => dense(p, 2).map(([x, y]) => polar(c, Math.hypot(x, y), Math.atan2(x, y) / RAD));
export const mirror = (l: Loop): Loop => l.map(([t, f]) => [-t, f]);
/** A level band right round the shell. */
export const belt = (f0: number, f1: number): Loop => [...steps(-180, 180, 120).map((t): Pt => [t, f1]), ...steps(180, -180, 120).map((t): Pt => [t, f0])];

/** Crown art is drawn flat, as seen from above (x to the right and y to the
    visor, degrees from the pole). Split at the pole so it also lands right
    on the wall; the cap takes it whole. */
const bend = ([x, y]: Pt): Pt => [Math.atan2(x, y) / RAD, 90 - Math.hypot(x, y)];
function crown(d: Pt[], whole: boolean): Loop[] {
  if (whole) return [d.map(bend)];
  const half = (s: 1 | -1) => {
    const out: Pt[] = [];
    d.forEach((b, i) => {
      const a = d[(i + d.length - 1) % d.length];
      if (a[1] * s >= 0 !== b[1] * s >= 0) out.push([a[0] + ((b[0] - a[0]) * a[1]) / (a[1] - b[1]), 0]);
      if (b[1] * s >= 0) out.push(b);
    });
    return out;
  };
  /* The rear half runs 90…270 so it never jumps across ±180. */
  const front = half(1).map(bend);
  const rear = half(-1).map(bend).map(([t, f]): Pt => [t < 0 ? t + 360 : t, f]);
  return [front, rear].filter((l) => l.length > 2);
}

/* --------------------------------------------------------------- charts */

/** Degrees of latitude on the wall, and the cap's radius from the pole.
    The shader crosses from one to the other at JOIN. */
export const WALL = { top: 56, bottom: -62 } as const;
export const CAP = 54;
export const JOIN = 42;

let fams: Record<Face, string> | null = null;
/** The site's own two families, named by next/font on <html>. */
function families(): Record<Face, string> {
  const css = getComputedStyle(document.documentElement);
  const get = (v: string) => css.getPropertyValue(v).trim() || "sans-serif";
  return (fams ??= { T: get("--font-titillium"), M: get("--font-mona") });
}
/** Wait for the lettering's fonts (they are preloaded; never blocks long). */
export async function fontsReady() {
  const { T, M } = families();
  const all = [`900 40px ${T}`, `500 40px ${M}`, `800 40px ${M}`].map((f) => document.fonts.load(f, "S78").catch(() => null));
  await Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 2500))]);
}

export function canvasChart(kind: "wall" | "cap", k: number): Chart & { canvas: HTMLCanvasElement } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((kind === "wall" ? 360 : 2 * CAP) * k);
  canvas.height = Math.round((kind === "wall" ? WALL.top - WALL.bottom : 2 * CAP) * k);
  /* CPU-backed: three uploads it with texImage2D, with no GPU-canvas blit
     (Chromium logged a blit feedback-loop error on the GPU path). */
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("livery: no 2D context");
  ctx.lineJoin = "round";
  const mid = CAP * k;
  const to =
    kind === "wall"
      ? (t: number, f: number): Pt => [(t + 180) * k, (WALL.top - f) * k]
      : (t: number, f: number): Pt => [mid + (90 - f) * sin(t) * k, mid + (90 - f) * cos(t) * k];
  /* The wall repeats, so a shape over the rear's seam shows on both ends. */
  const shifts = kind === "wall" ? [-canvas.width, 0, canvas.width] : [0];
  const each = (draw: () => void) => {
    for (const x of shifts) {
      ctx.setTransform(1, 0, 0, 1, x, 0);
      draw();
    }
  };
  const tone = (p: Paint): string | CanvasGradient => {
    if (typeof p === "string") return p;
    let g: CanvasGradient;
    const add = (at: number, c: string) => g.addColorStop(Math.max(0, Math.min(1, at)), c);
    if ("v" in p) {
      g = kind === "wall" ? ctx.createLinearGradient(0, canvas.height, 0, 0) : ctx.createRadialGradient(mid, mid, 0, mid, mid, 160 * k);
      for (const [f, c] of p.v) add(kind === "wall" ? (f - WALL.bottom) / (WALL.top - WALL.bottom) : (90 - f) / 160, c);
    } else {
      g = kind === "wall" ? ctx.createLinearGradient(0, 0, canvas.width, 0) : ctx.createLinearGradient(0, mid - 45 * k, 0, mid + 45 * k);
      for (const [a, c] of p.h) {
        add(kind === "wall" ? 0.5 + a / 360 : 0.5 + cos(a) / 2, c);
        if (kind === "wall") add(0.5 - a / 360, c);
      }
    }
    return g;
  };
  /* The frame at a mark: the chart's own axes there. */
  const frame = (m: Frame) => {
    const [x, y] = to(m.t, m.f);
    ctx.translate(x, y);
    if (kind === "cap") ctx.rotate(-m.t * RAD);
    ctx.scale(k * (kind === "cap" ? 1 : 1 / Math.max(0.25, cos(m.f))), k);
    ctx.rotate(m.turn * RAD);
    ctx.transform(1, 0, -Math.tan(m.slant * RAD), 1, 0, 0);
    ctx.scale((m.size / 100) * m.wide, m.size / 100);
  };
  const seen = (f: number, size: number) => (kind === "wall" ? f - size < WALL.top : f + size > 90 - CAP);
  const shape = (loops: Loop[]) => {
    const p = new Path2D();
    for (const loop of loops) {
      loop.forEach(([t, f], i) => (i ? p.lineTo(...to(t, f)) : p.moveTo(...to(t, f))));
      p.closePath();
    }
    return p;
  };
  const ink = (inks: Ink[]) => {
    for (const i of inks) {
      const p = new Path2D(i.d);
      if (i.stroke) {
        ctx.strokeStyle = i.stroke;
        ctx.lineWidth = i.w ?? 4;
        ctx.lineCap = "round";
        ctx.stroke(p);
      }
      if (i.fill) {
        ctx.fillStyle = i.fill;
        ctx.fill(p, "evenodd");
      }
    }
  };
  /* A line of even weight on the shell. Both charts stretch sideways away
     from their middles, so the line is cut into runs, each as wide on the
     chart as its direction there needs. */
  const pen = (line: Loop, colour: string, w: number, closed = true, ends: CanvasLineCap = "round") => {
    const runs: [Path2D, number][] = [];
    for (let i = 1; i < line.length + (closed ? 1 : 0); i++) {
      const a = line[i - 1];
      const b = line[i % line.length];
      const f = (a[1] + b[1]) / 2;
      const g = kind === "wall" ? Math.max(0.25, cos(f)) : cos(f) / Math.max(0.01, (90 - f) * RAD);
      const dx = (b[0] - a[0] - 360 * Math.round((b[0] - a[0]) / 360)) * cos(f);
      const dy = b[1] - a[1];
      const px = (w * k * Math.hypot(dx, dy)) / (g * Math.hypot(dx / g, dy) || 1);
      const last = runs[runs.length - 1];
      if (last && (Math.abs(px - last[1]) < 0.08 * last[1] || !px)) last[0].lineTo(...to(...b));
      else if (px) {
        const p = new Path2D();
        p.moveTo(...to(...a));
        p.lineTo(...to(...b));
        runs.push([p, px]);
      }
    }
    ctx.strokeStyle = colour;
    ctx.lineCap = ends;
    each(() => {
      for (const [p, px] of runs) {
        ctx.lineWidth = px;
        ctx.stroke(p);
      }
    });
  };
  return {
    canvas,
    cap: kind === "cap",
    fill(loops, paint, edges = []) {
      for (const [c, w] of edges) for (const loop of loops) pen(loop, c, 2 * w);
      const p = shape(loops);
      each(() => {
        ctx.fillStyle = tone(paint);
        ctx.fill(p, "evenodd");
      });
    },
    line(line, colour, width, ends) {
      pen(line, colour, width, false, ends);
    },
    mark(m, inks) {
      if (!seen(m.f, m.size)) return;
      each(() => {
        ctx.save();
        frame(m);
        ink(inks);
        ctx.restore();
      });
    },
    text(m, text, o) {
      if (!seen(m.f, m.size)) return;
      const parts = text.split("*");
      each(() => {
        ctx.save();
        if (o.clip) ctx.clip(shape([o.clip]));
        frame(m);
        /* Set by cap height: both faces' capitals are about 0.7 em. */
        const px = 100 / 0.7;
        ctx.font = `${o.face === "T" ? 900 : o.weight} ${px}px ${families()[o.face]}`;
        ctx.textBaseline = "alphabetic";
        ctx.textAlign = "left";
        ctx.letterSpacing = `${o.track * px}px`;
        const lead = o.icon ? 134 : 0;
        const widths = parts.map((p) => ctx.measureText(p).width);
        const total = lead + widths.reduce((a, b) => a + b, 0) - o.track * px;
        const limit = o.max ? (o.max * 100) / m.size / m.wide : Infinity;
        if (total > limit) ctx.scale(limit / total, 1);
        let x = o.align === "left" ? 0 : o.align === "right" ? -total : -total / 2;
        if (o.plate) {
          const [fill, px2, py, r] = o.plate;
          ctx.beginPath();
          ctx.roundRect(x - px2, -50 - py, total + 2 * px2, 100 + 2 * py, r);
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (o.icon) {
          ctx.translate(x + 50, 0);
          ink(o.icon);
          ctx.translate(-x - 50, 0);
        }
        x += lead;
        parts.forEach((p, i) => {
          for (const [c, w] of o.edges ?? []) {
            ctx.strokeStyle = c;
            ctx.lineWidth = (2 * w * 100) / m.size;
            ctx.strokeText(p, x, 50);
          }
          ctx.fillStyle = i % 2 && o.alt ? o.alt : o.fill;
          ctx.fillText(p, x, 50);
          x += widths[i];
        });
        ctx.restore();
      });
    },
  };
}

/* ------------------------------------------------------------ the brush */

/** Which sides: both (the shape as given and its mirror), only the side
    given (t < 0 is the side the still renders show), only the other, or
    one shape across the middle: the near half, given from t 0 round to
    t 0, joined to its mirror. */
export type Side = "both" | "near" | "far" | "whole";

type MarkOpts = { turn?: number; slant?: number; wide?: number; side?: Side };
type TextOpts = MarkOpts & Partial<Omit<TextStyle, "fill">>;

/** What a livery is drawn with. Shapes are given for the near side (t from
    −180 at the rear to 0 at the visor) and mirrored unless told otherwise;
    marks and lettering are repeated on the far side, never mirrored. */
export class Brush {
  constructor(private charts: Chart[]) {}

  private sides(s: Side, draw: (flip: boolean) => void) {
    if (s !== "far") draw(false);
    if (s === "both" || s === "far") draw(true);
  }
  /** The whole shell. */
  base(p: Paint) {
    for (const c of this.charts) c.fill([belt(-89, 89.9)], p);
  }
  /** Panels. */
  area(shape: string | Loop | Loop[], p: Paint, edges?: Edges, side: Side = "both") {
    const loops = typeof shape === "string" ? [pts(shape)] : typeof shape[0]?.[0] === "number" ? [shape as Loop] : (shape as Loop[]);
    const all = loops.map((l) => dense(side === "whole" ? [...l, ...mirror(l).reverse()] : l));
    this.sides(side, (flip) => {
      const l = flip ? all.map(mirror) : all;
      for (const c of this.charts) c.fill(l, p, edges);
    });
  }
  /** A tapering sweep. */
  sweep(s: string | Loop, w: number[], p: Paint, edges?: Edges, side: Side = "both") {
    this.area(sweep(s, w), p, edges, side);
  }
  /** A pinstripe. */
  line(s: string | Loop, colour: string, width: number, side: Side = "both", cap?: CanvasLineCap) {
    const l = path(s);
    this.sides(side, (flip) => {
      for (const c of this.charts) c.line(flip ? mirror(l) : l, colour, width, cap);
    });
  }
  /** Crown art, drawn flat from above: x right, y towards the visor. */
  crown(p: string | Pt[], paint: Paint, edges?: Edges, both = false) {
    const list = dense(path(p), 2);
    for (const l of both ? [list, mirror(list)] : [list]) for (const c of this.charts) for (const part of crown(l, c.cap)) c.fill([part], paint, edges);
  }
  mark(t: number, f: number, size: number, inks: Ink[], o: MarkOpts = {}) {
    const m = { f, size, slant: o.slant ?? 0, wide: o.wide ?? 1 };
    const side = t === 0 || Math.abs(t) === 180 ? "near" : (o.side ?? "both");
    this.sides(side, (flip) => {
      for (const c of this.charts) c.mark({ ...m, t: flip ? -t : t, turn: (flip ? -1 : 1) * (o.turn ?? 0) }, inks);
    });
  }
  text(s: string, t: number, f: number, size: number, fill: string, o: TextOpts = {}) {
    const { turn = 0, slant = 0, wide = 1, side = "both", ...look } = o;
    const style: TextStyle = { face: "T", weight: 700, track: 0, align: "center", ...look, fill };
    this.sides(t === 0 || Math.abs(t) === 180 ? "near" : side, (flip) => {
      const align = flip && style.align !== "center" ? (style.align === "left" ? "right" : "left") : style.align;
      for (const c of this.charts) c.text({ t: flip ? -t : t, f, size, turn: flip ? -turn : turn, slant, wide }, s, { ...style, align });
    });
  }
  /** The strip across the top of the visor (HelmetPaint.strip cuts it). */
  strip(p: Paint, edges?: Edges) {
    this.area("0,26 -22,26 -34.5,24.9 -45.4,22.7 -53.6,20 -60,16.6 | -63,12.6 -61,8 -40,7 0,7", p, edges, "whole");
  }
  /** The visor's pivot: a machined disc where it meets the shell. */
  pivot(t = -70, f = 1, rim = "#b9bec6", hub = "#24262b") {
    const c: Pt = [t, f];
    this.area(disc(c, 4.6), hub, [["#050506", 0.7]]);
    this.area([disc(c, 3.5), disc(c, 2.2)], rim);
    this.area(flat(c, [[-2, 0.45], [2, 0.45], [2, -0.45], [-2, -0.45]].map(([x, y]): Pt => [x * 0.8 - y * 0.8, x * 0.8 + y * 0.8])), rim);
  }
  /** The chin's two intakes. */
  vents(f = -27, colour = "#030304", edge = "#5b606a") {
    this.sweep(`-6,${f - 0.6} -11,${f} -17,${f + 0.6} -23,${f + 1.8}`, [1.6, 2.6, 2.4, 0.6], colour, [[edge, 0.5]]);
  }
}

/** The shader's share of a livery. */
export type HelmetPaint = {
  /** The visor's tint, and the colour its lower half reflects. */
  visor: [string, string];
  /** The sheen at the shell's edges: the pearl or candy flip. */
  flip: string;
  /** How strong the flip is, 0 to 1. */
  sheen?: number;
  /** The visor strip's lower edge, up the visor from its middle (0) to its
      top (1). Above it the paint shows; 1 is no strip. */
  strip?: number;
  /** The trim round the bottom edge. */
  trim?: string;
};

export type Art = { paint: HelmetPaint; draw(b: Brush): void };

/** Paint a livery's two charts. `k` is pixels per degree. */
export function paintCharts(art: Art, k: number) {
  const wall = canvasChart("wall", k);
  const cap = canvasChart("cap", k);
  art.draw(new Brush([wall, cap]));
  return { wall: wall.canvas, cap: cap.canvas };
}
