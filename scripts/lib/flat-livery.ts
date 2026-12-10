/* The flat liveries: each project's helmet as a small vector side view
   (public/img/helmets/<slug>.svg, written by scripts/assets.ts), for the
   places too small for a render (the timing tower) and as a fallback.

   Not a second design: the art in lib/hero/liveryArt.ts is drawn once
   more, through a chart that looks the helmet's own surface up
   (lib/hero/helmetForm.ts) and projects it with the stills' camera. So a
   flat helmet is its render with the fine print left out. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { formOf, MIDDLE, type Reach } from "../../lib/hero/helmetForm";
import { HELMET_FIT, HELMET_FRAME } from "../../lib/hero/helmetFit";
import { type Art, Brush, type Chart, type Frame, type Ink, type Loop, type Paint, type Pt, type TextStyle } from "../../lib/hero/liveryKit";
import { SIDE } from "./helmet-side";

const W = 400;
const H = 340;
/** The stills' pose and camera (scripts/render-helmets.ts, render/entry.ts). */
const YAW = 1.4;
const FOV = 30;
const FAR = 10;
/** Lettering and marks smaller than this (degrees) cannot be read here. */
const SMALL = 5.5;

const RAD = Math.PI / 180;
const r1 = (n: number) => Math.round(n * 10) / 10;

async function surface(): Promise<Reach> {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const doc = await io.read("public/models/helmet.glb");
  const parts = doc
    .getRoot()
    .listNodes()
    .flatMap((node) => {
      const m = node.getWorldMatrix();
      return (node.getMesh()?.listPrimitives() ?? []).map((prim) => {
        const pos = prim.getAttribute("POSITION")!;
        const out = new Float32Array(pos.getCount() * 3);
        for (let i = 0; i < pos.getCount(); i++) {
          const e = pos.getElement(i, [0, 0, 0]);
          for (let k = 0; k < 3; k++) out[i * 3 + k] = e[k] * m[k * 5] + m[12 + k];
        }
        return out;
      });
    });
  return formOf(parts);
}

/* ---------------------------------------------------------------- letters */

type Glyph = { path: { commands: { command: string; args: number[] }[] }; advanceWidth: number };
type Font = { unitsPerEm: number; layout(s: string): { glyphs: Glyph[]; positions: { xAdvance: number }[] } };

/* Titillium Black for everything here: the little lettering that survives
   at this size is mostly the number, and next/font's own copy of fontkit
   (no extra dependency) cannot cut a weight from Mona Sans's WOFF2. */
function titillium(): Font {
  const mod = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit") as { default: (b: Buffer) => Font };
  return mod.default(readFileSync("app/fonts/TitilliumWeb-Black-latin.woff2"));
}

/** Lettering as one path, sized as the canvas sets it (100 to a capital). */
function letters(font: Font, text: string, track: number, align: CanvasTextAlign): string {
  const em = 100 / 0.7;
  const k = em / font.unitsPerEm;
  const run = font.layout(text);
  const total = run.positions.reduce((s, p) => s + p.xAdvance * k + track * em, -track * em);
  let x = align === "left" ? 0 : align === "right" ? -total : -total / 2;
  let d = "";
  const letter: Record<string, string> = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" };
  run.glyphs.forEach((g, i) => {
    for (const { command, args } of g.path.commands) d += letter[command] + args.map((v, j) => (j % 2 ? Math.round(50 - v * k) : Math.round(x + v * k))).join(" ");
    x += run.positions[i].xAdvance * k + track * em;
  });
  return d;
}

/* ------------------------------------------------------------------ shapes */

/** The part of a shape between two longitudes (Sutherland-Hodgman). */
function between(loop: Loop, lo: number, hi: number): Loop {
  const cut = (list: Loop, at: number, keep: 1 | -1) => {
    const out: Loop = [];
    list.forEach((b, i) => {
      const a = list[(i + list.length - 1) % list.length];
      const ka = (a[0] - at) * keep >= 0;
      const kb = (b[0] - at) * keep >= 0;
      if (ka !== kb) out.push([at, a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0])]);
      if (kb) out.push(b);
    });
    return out;
  };
  const out = cut(cut(loop, lo, 1), hi, -1);
  /* The cut runs down the edge of the view, which is a curve there. */
  return out.flatMap((a, i): Loop => {
    const b = out[(i + 1) % out.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    return Array.from({ length: n }, (_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
}

/** Drop the points a straight line does without (Douglas-Peucker). */
function lean(p: Pt[], tol: number): Pt[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = l ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > far) [far, at] = [d, i];
  }
  return far <= tol ? [a, b] : [...lean(p.slice(0, at + 1), tol).slice(0, -1), ...lean(p.slice(at), tol)];
}

const trace = (p: Pt[], close: boolean) => `M${p.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" ")}${close ? "Z" : ""}`;

/* -------------------------------------------------------------- the chart */

class SideChart implements Chart {
  readonly cap = false;
  body: string[] = [];
  private defs = new Map<string, string>();

  constructor(
    private reach: Reach,
    private font: Font,
  ) {}

  /** Where (t, f) lands on the 400×340 view. */
  private to = ([t, g]: Pt): Pt => {
    /* Paint stops at the hem, which rises to the rear. */
    const f = Math.max(g, -47 + 14 * Math.max(0, -Math.cos(t * RAD)));
    const d = [Math.sin(t * RAD) * Math.cos(f * RAD), Math.sin(f * RAD), Math.cos(t * RAD) * Math.cos(f * RAD)];
    const r = this.reach(d[0], d[1], d[2]);
    const scale = (2 * FAR * Math.tan((FOV * RAD) / 2)) / HELMET_FRAME.height;
    const p = d.map((v, i) => ((MIDDLE[i] + v * r) * HELMET_FIT.scale[i] + HELMET_FIT.position[i] - (i === 1 ? HELMET_FRAME.centreY : 0)) * scale);
    const x = p[0] * Math.cos(YAW) + p[2] * Math.sin(YAW);
    const z = p[2] * Math.cos(YAW) - p[0] * Math.sin(YAW);
    const half = (FAR - z) * Math.tan((FOV * RAD) / 2);
    return [W / 2 + ((x / half) * H) / 2, H / 2 - ((p[1] / half) * H) / 2];
  };
  private static MID = -YAW / RAD;
  private static EDGE = 86;
  /** Pixels to a degree, near the middle. */
  private get k() {
    const [a, b] = [this.to([SideChart.MID, -2]), this.to([SideChart.MID, 2])];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) / 4;
  }
  /** A shape's visible parts, as a path. */
  private path(loops: Loop[]): string {
    let d = "";
    for (const loop of loops)
      for (const turn of [-360, 0, 360]) {
        const seen = between(loop.map(([t, f]): Pt => [t + turn, f]), SideChart.MID - SideChart.EDGE, SideChart.MID + SideChart.EDGE);
        if (seen.length < 3) continue;
        const q = lean(seen.map(this.to), 0.6);
        const area = Math.abs(q.reduce((s, [x, y], i) => s + x * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * y, 0)) / 2;
        if (q.length > 2 && area > 9) d += trace(q, true);
      }
    return d;
  }
  private tone(p: Paint): string {
    if (typeof p === "string") return p;
    const key = JSON.stringify(p);
    const id = `g${[...this.defs.keys()].includes(key) ? [...this.defs.keys()].indexOf(key) : this.defs.size}`;
    if (!this.defs.has(key)) {
      const line = "v" in p ? p.v.map(([f, c]): [number, string] => [this.to([SideChart.MID, f])[1], c]) : p.h.map(([a, c]): [number, string] => [this.to([Math.max(SideChart.MID - 85, Math.min(SideChart.MID + 85, -a)), 0])[0], c]);
      line.sort((a, b) => a[0] - b[0]);
      const [lo, hi] = [line[0][0], line[line.length - 1][0]];
      const stops = line.map(([at, c]) => `<stop offset="${r1(((at - lo) / (hi - lo || 1)) * 100)}%" stop-color="${c}"/>`).join("");
      const axis = "v" in p ? `x1="0" x2="0" y1="${r1(lo)}" y2="${r1(hi)}"` : `y1="0" y2="0" x1="${r1(lo)}" x2="${r1(hi)}"`;
      this.defs.set(key, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${axis}>${stops}</linearGradient>`);
    }
    return `url(#${id})`;
  }

  fill(loops: Loop[], paint: Paint, edges: [string, number][] = []) {
    const d = this.path(loops);
    if (!d) return;
    for (const [c, w] of edges) if (w * this.k > 0.8) this.body.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${r1(2 * w * this.k)}"/>`);
    this.body.push(`<path d="${d}" fill="${this.tone(paint)}"${loops.length > 1 ? ' fill-rule="evenodd"' : ""}/>`);
  }
  line(line: Loop, colour: string, width: number) {
    if (width * this.k < 1) return;
    const seen = line.filter(([t]) => Math.abs(t - SideChart.MID) < SideChart.EDGE);
    if (seen.length > 1) this.body.push(`<path d="${trace(lean(seen.map(this.to), 0.45), false)}" fill="none" stroke="${colour}" stroke-width="${r1(width * this.k)}"/>`);
  }
  /** A mark's frame as a matrix, or none where it faces away. */
  private frame(m: Frame): string | null {
    if (m.size < SMALL || Math.abs(m.t - SideChart.MID) > 72) return null;
    const g = 1 / Math.max(0.25, Math.cos(m.f * RAD));
    const at = this.to([m.t, m.f]);
    const [rx, lx] = [this.to([m.t + g, m.f]), this.to([m.t - g, m.f])];
    const [up, dn] = [this.to([m.t, m.f + 1]), this.to([m.t, m.f - 1])];
    const X: Pt = [(rx[0] - lx[0]) / 2, (rx[1] - lx[1]) / 2];
    const Y: Pt = [(dn[0] - up[0]) / 2, (dn[1] - up[1]) / 2];
    /* turn, then slant, then size: the canvas's order. */
    const [c, s] = [Math.cos(m.turn * RAD), Math.sin(m.turn * RAD)];
    const tan = -Math.tan(m.slant * RAD);
    const u: Pt = [c, s];
    const v: Pt = [c * tan - s, s * tan + c];
    const k = m.size / 100;
    const col = (p: Pt, q: number) => [X[0] * p[0] + Y[0] * p[1], X[1] * p[0] + Y[1] * p[1]].map((n) => Math.round(n * q * 1e4) / 1e4);
    return `matrix(${[...col(u, k * m.wide), ...col(v, k), r1(at[0]), r1(at[1])].join(" ")})`;
  }
  mark(m: Frame, inks: Ink[]) {
    const f = this.frame(m);
    if (!f) return;
    this.body.push(`<g transform="${f}">${inks.map((i) => `<path d="${i.d}" fill="${i.fill ?? "none"}"${i.stroke ? ` stroke="${i.stroke}" stroke-width="${i.w ?? 4}" stroke-linecap="round"` : ""} fill-rule="evenodd"/>`).join("")}</g>`);
  }
  private clips = 0;
  text(m: Frame, text: string, o: TextStyle) {
    const f = this.frame(m);
    if (!f) return;
    const d = letters(this.font, text.replaceAll("*", ""), o.track, o.align);
    const edges = (o.edges ?? []).map(([c, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${r1((2 * w * 100) / m.size)}"/>`);
    const set = `<g transform="${f}">${edges.join("")}<path d="${d}" fill="${o.fill}"/></g>`;
    const clip = o.clip && this.path([o.clip]);
    if (clip) {
      const id = `c${this.clips++}`;
      this.body.push(`<clipPath id="${id}"><path d="${clip}"/></clipPath><g clip-path="url(#${id})">${set}</g>`);
    } else this.body.push(set);
  }

  svg(title: string, art: Art): string {
    const [dark, tint] = art.paint.visor;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" stroke-linejoin="round" role="img" aria-labelledby="t"><title id="t">${title}: helmet livery</title>`,
      `<defs><clipPath id="s"><path d="${SIDE.shell}"/></clipPath><linearGradient id="v" x1="0" x2="0" y1="0" y2="1"><stop offset=".2" stop-color="${dark}"/><stop offset="1" stop-color="${tint}" stop-opacity=".55"/></linearGradient>${[...this.defs.values()].join("")}</defs>`,
      `<g clip-path="url(#s)">${this.body.join("")}`,
      SIDE.shades.map((d, i) => `<path d="${d}" opacity="${i ? ".15" : ".2"}"/>`).join(""),
      `<path d="${SIDE.lights}" fill="#fff" opacity=".86"/>`,
      `<path d="${SIDE.visor}" fill="${dark}" stroke="#050506" stroke-width="5"/><path d="${SIDE.visor}" fill="url(#v)"/></g>`,
      `<path d="${SIDE.shell}" fill="none" stroke="#050506" stroke-width="${SIDE.ink}"/></svg>`,
    ].join("");
  }
}

/** Every livery, drawn flat: title and art in, SVG out. */
export async function flatLiveries() {
  const reach = await surface();
  const font = titillium();
  return (title: string, art: Art) => {
    const chart = new SideChart(reach, font);
    art.draw(new Brush([chart]));
    return chart.svg(title, art);
  };
}
