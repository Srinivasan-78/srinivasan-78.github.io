/* The 2D-path #78 helmet (PROMPT.md §12 "Helmet", §13 "Helmet look") and
   the side view the flat liveries are drawn on:
     npx tsx scripts/helmet-svg.ts

   Everything comes from the 3D helmet, rendered here, headlessly, with the
   same harness as render-helmets.ts (scripts/render/entry.ts), so the
   phone's helmet is the desktop's:
   - front: the painted helmet as it sits over the desktop hold frame,
     mapped onto the phone hold frame (public/img/hero-2d/look-23, 720×900)
     with the fixed desktop → phone mapping TO_PHONE, so it sits exactly
     over the head;
   - three-quarter: the helmet at the deep dive's resting yaw (the plateau
     of cam-yaw in theatre-state.json);
   - side: the pose of the project stills, as shapes only.

   The painted views are the render itself (an AVIF inside the SVG): the
   gloss and the livery do not survive being redrawn as a few flat shapes.
   Outlines and the dark silhouette are still vector, traced from a "parts"
   render (shell green, visor blue, highlights white): a binary mask,
   cleaned, eroded by half the ink line so the stroked ink's outer edge
   lands on the 3D outline's outer edge, then its contour (Moore-neighbour
   trace), resampled and smoothed into a closed cubic path.

   Outputs:
   - public/img/helmets/s78-front.svg   viewBox 0 0 720 900
   - public/img/helmets/s78-ghost.svg   its shell outline alone (the 2D ghost)
   - public/img/helmets/s78-34.svg      viewBox cropped to the helmet
   - public/img/helmets/s78-34-dark.svg the same view as a dark cel
                                        silhouette (the deep dive's 2D path:
                                        the livery shows only in the reveal)
   - lib/hero/helmet34.ts               that view's size and hotspot places
   - lib/hero/helmet2d.ts               the front view's outline
   - scripts/lib/helmet-side.ts         the side view's shapes (scripts/assets.ts)
   - .cache/helmet2d-*.png              checks

   A new clip or livery: run render-helmets.ts --over, then this, then
   scripts/assets.ts. */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";
import state from "../lib/hero/theatre-state.json";
import { CHROMIUM_ARGS } from "./lib/serve";
import type { Shot } from "./render/entry";

type P = [number, number];

const HOLD = "public/img/hero-2d/look-23.webp";
const MID = "public/img/hero-2d/look-04.webp"; // mid look-up
const HOLD_DESKTOP = "public/img/head/hold.webp";
const VIEW = { w: 720, h: 900 };
/** Desktop hold frame (741×1000) → phone hold frame (720×900), measured by
    matching the two frames' alpha: phone = desktop × 0.9 + (26.5, −1). */
const TO_PHONE = { s: 0.9, x: 26.5, y: -1 };

/** The deep dive's resting yaw: where the turn plateaus. */
const DIVE_YAW = Math.max(...state.sheetsById.deepDive.sequence.tracksByObject.camera.trackData["cam-yaw"].keyframes.map((k) => k.value));
const FRONT: Shot = { width: 741, height: 1000, pixelRatio: 2, mode: "head" };
/** The three-quarter render: 800×680 units at 2×, zoomed out a little so the chin bar is not cut. */
const THREE: Shot = { width: 800, height: 680, pixelRatio: 2, mode: "helmet", yaw: DIVE_YAW, zoom: 0.86 };
/** The project stills' pose (render-helmets.ts). */
const SIDE: Shot = { width: 800, height: 680, pixelRatio: 2, mode: "helmet", yaw: 1.4 };

/* Mask rows kept for the coverage check on the phone frame: everything above the collar. */
const CUT_Y = 592;

/* The seven hotspots as the 3D deep dive shows them at rest (yaw 0.75;
   .cache/fix-r3-dive/after-0.47.png, 1440×900): each dot's place in the
   helmet silhouette's box, u right and v down, 0–1, in SKILL_DOMAINS
   order. The two the 3D view puts on the far edge (observability,
   scripting) are pulled onto the shell, so a dot never floats off it. */
const SPOTS_UV: P[] = [
  [0.69, 0.07], // AI, LLM & MCP
  [0.4, 0.27], // CI/CD & Automation
  [0.19, 0.7], // Cloud Architecture
  [0.57, 0.81], // Config & Containers
  [0.9, 0.21], // Observability & SRE
  [0.84, 0.88], // Scripting & Core Stack
  [0.09, 0.48], // Security & Compliance
];

/* Tokens (app/globals.css). */
const GRAPHITE = "#0f0f10";
const GRAPHITE_DEEP = "#080808";
const GRAPHITE_RAISED = "#1a1a1c";
const RIM = "#3e3e42"; // the 3D silhouette's rim light (celRim in HeadRig)

const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- image analysis ---------- */

type Img = { data: Buffer; w: number; h: number };

async function load(file: string | Buffer): Promise<Img> {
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

/** The 3D outline's ink width in a render: dark run from the silhouette's
    left and right edges, over the middle rows. Median, px. */
function renderInk(img: Img, shell: Mask): number {
  const out: number[] = [];
  const { w, h } = img;
  for (let y = Math.round(h * 0.3); y < h * 0.7; y += 2) {
    for (const side of [1, -1] as const) {
      let x = side > 0 ? 0 : w - 1;
      while (x >= 0 && x < w && !shell.m[y * w + x]) x += side;
      if (x < 0 || x >= w) continue;
      let n = 0;
      while (n < 60 && dark(img, x + side * n, y, 70)) n++;
      if (n > 0 && n < 60) out.push(n);
    }
  }
  out.sort((a, b) => a - b);
  return out[out.length >> 1];
}

function dark(img: Img, x: number, y: number, max: number) {
  const i = (y * img.w + x) * 4;
  return img.data[i + 3] > 128 && Math.max(img.data[i], img.data[i + 1], img.data[i + 2]) < max;
}

/* ---------- binary masks ---------- */

type Mask = { m: Uint8Array; w: number; h: number };

function maskOf(w: number, h: number, f: (x: number, y: number, i: number) => boolean): Mask {
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y, y * w + x)) m[y * w + x] = 1;
  return { m, w, h };
}

/** Dilate (grow) or erode by r px: alternating 4- and 8-neighbour steps, so the result is nearly round. */
function morph(src: Mask, r: number, grow: boolean): Mask {
  let cur = src;
  for (let k = 0; k < r; k++) {
    const { m, w, h } = cur;
    const diag = k % 2 === 1;
    cur = maskOf(w, h, (x, y, i) => {
      const at = (dx: number, dy: number) => {
        const X = x + dx;
        const Y = y + dy;
        return X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X] === 1;
      };
      const n = [at(1, 0), at(-1, 0), at(0, 1), at(0, -1)];
      if (diag) n.push(at(1, 1), at(-1, 1), at(1, -1), at(-1, -1));
      return grow ? m[i] === 1 || n.some(Boolean) : m[i] === 1 && n.every(Boolean);
    });
  }
  return cur;
}

/** Connected blobs (8-neighbour), largest first. */
function blobs(src: Mask): Mask[] {
  const { m, w, h } = src;
  const label = new Int32Array(w * h);
  const found: { pix: number[] }[] = [];
  const stack: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || label[s]) continue;
    const pix: number[] = [];
    label[s] = found.length + 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop()!;
      pix.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx;
          const Y = y + dy;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const j = Y * w + X;
          if (m[j] && !label[j]) {
            label[j] = found.length + 1;
            stack.push(j);
          }
        }
    }
    found.push({ pix });
  }
  found.sort((a, b) => b.pix.length - a.pix.length);
  return found.map(({ pix }) => {
    const out = new Uint8Array(w * h);
    for (const i of pix) out[i] = 1;
    return { m: out, w, h };
  });
}

const area = (src: Mask) => src.m.reduce((s, v) => s + v, 0);

/** Holes filled: everything the border cannot reach through empty pixels. */
function fillHoles(src: Mask): Mask {
  const { m, w, h } = src;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!m[i] && !seen[i]) {
      seen[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }
  return maskOf(w, h, (_x, _y, i) => !seen[i]);
}

/** Closed: dilated then eroded by r, bridging small gaps. */
const close = (src: Mask, r: number) => morph(morph(src, r, true), r, false);

/** Outer boundary of the first blob in scan order (Moore-neighbour trace). */
function traceContour(mask: Uint8Array, w: number, h: number): P[] {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  let start: P | null = null;
  for (let y = 0; y < h && !start; y++)
    for (let x = 0; x < w; x++)
      if (at(x, y)) {
        start = [x, y];
        break;
      }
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

/** A mask's outline as a smooth closed polygon (clockwise on screen), in the target space. */
function outlineOf(src: Mask, map: (p: P) => P, n: number, radius: number): P[] {
  const raw = traceContour(src.m, src.w, src.h).map(([x, y]) => map([x + 0.5, y + 0.5]));
  let out = smooth(resample(raw, n), radius, 2);
  if (signedArea(out) < 0) out = out.reverse();
  return out;
}

/* ---------- geometry ---------- */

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
    while (acc + segs[i] < t) {
      acc += segs[i];
      i++;
    }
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

/** The shadow band's mask: the shell, minus the shell moved toward the
    light. What is left is a hard-edged crescent that follows the outline. */
function shadeMask(view: View, ids: string): string {
  const b = bbox(view.outline);
  const [dx, dy] = [view.shadow[0] * (b.x1 - b.x0), view.shadow[1] * (b.y1 - b.y0)];
  const box = `x="${r1(b.x0 - 20)}" y="${r1(b.y0 - 20)}" width="${r1(b.x1 - b.x0 + 40)}" height="${r1(b.y1 - b.y0 + 40)}"`;
  return `<mask id="${ids}-shade" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/><use href="#${ids}-s" transform="translate(${r1(dx)} ${r1(dy)})" fill="#000"/></mask>`;
}

/** A hard streak inset from the outline over a sector. */
function streak(poly: P[], nrm: P[], c: P, a0: number, a1: number, inset: number): string {
  const idx = sector(poly, c, a0, a1);
  const pts = idx.map((i) => [poly[i][0] - nrm[i][0] * inset, poly[i][1] - nrm[i][1] * inset] as P);
  return polyPath(pts, false);
}

/** The visor's one hard highlight: a straight streak between two points
    given as fractions of the visor's box (as the 3D visor's band). */
function visorStreak(visor: P[], a: P, b: P, width: number): P[] {
  const v = bbox(visor);
  const at = ([u, w]: P): P => [v.x0 + u * (v.x1 - v.x0), v.y0 + w * (v.y1 - v.y0)];
  const [A, B] = [at(a), at(b)];
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const n: P = [(-(B[1] - A[1]) / l) * (width / 2), ((B[0] - A[0]) / l) * (width / 2)];
  return [
    [A[0] - n[0], A[1] - n[1]],
    [B[0] - n[0], B[1] - n[1]],
    [B[0] + n[0], B[1] + n[1]],
    [A[0] + n[0], A[1] + n[1]],
  ];
}

/* ---------- the renders ---------- */

/** scripts/render/entry.ts, bundled and drawn in headless Chromium, as
    render-helmets.ts does. */
async function harness(work: (shoot: (shot: Shot) => Promise<Buffer>) => Promise<void>) {
  const cache = resolve(".cache", "helmet2d-render");
  const dirs = [cache, resolve("public"), resolve("app")];
  mkdirSync(cache, { recursive: true });
  await build({
    entryPoints: [resolve("scripts", "render", "entry.ts")],
    outfile: join(cache, "bundle.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    tsconfig: resolve("tsconfig.json"),
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "warning",
  });
  writeFileSync(
    join(cache, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style><script type="module" src="/bundle.js"></script>`,
  );
  const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    for (const dir of dirs) {
      const file = normalize(join(dir, path));
      if (file.startsWith(dir) && existsSync(file) && statSync(file).isFile()) {
        res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
        res.end(readFileSync(file));
        return;
      }
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "1", null, { timeout: 60_000 });
    await work(async (shot) => {
      const url = await page.evaluate((s) => window.renderHelmet(s), shot);
      return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
    });
  } finally {
    await browser.close();
    server.close();
  }
}

/* ---------- the traces ---------- */

type Trace = { outline: P[]; visor: P[]; lights: P[][]; shades: P[][][]; ink: number; box: ReturnType<typeof bbox> };

/** The silhouette, visor, highlights and shadow bands of a "parts" render,
    in `map`'s space. */
async function traceParts(png: Buffer, map: (p: P) => P, scale: number): Promise<Trace> {
  const img = await load(png);
  const { data, w, h } = img;
  const alpha = fillHoles(blobs(maskOf(w, h, (_x, _y, i) => data[i * 4 + 3] > 128))[0]);
  const ink = renderInk(img, alpha);
  const inner = morph(alpha, Math.round(ink * 1.3), false);
  const pick = (f: (r: number, g: number, b: number) => boolean) => maskOf(w, h, (_x, _y, i) => inner.m[i] === 1 && f(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]));
  const shapes = (m: Mask, min: number) =>
    blobs(m)
      .filter((b) => area(b) >= min)
      .map((b) => outlineOf(b, map, 70, 2));
  const visor = fillHoles(close(blobs(pick((r, g, b) => b > 90 && b > g * 1.15))[0], 4));
  /* Inked lines (the seam) are black: never a shadow. */
  const shade = (max: number) => shapes(close(pick((r, g, b) => g > 90 && g < max && r < 90 && b < 90), 4), 4000);
  return {
    outline: outlineOf(morph(alpha, Math.round(ink / 2), false), map, 240, 3),
    visor: outlineOf(visor, map, 160, 2),
    lights: shapes(pick((r, g, b) => Math.min(r, g, b) > 150), 400),
    shades: [shade(222), shade(190)],
    ink: r1(ink * scale),
    box: bbox(outlineOf(alpha, map, 240, 1)),
  };
}

/* ---------- the views ---------- */

type View = { outline: P[]; visor: P[]; shadow: P; light: [number, number]; visorLight: P[] };

/** The painted render as an AVIF inside an SVG, cropped to the helmet.
    `map` takes render pixels (at 1×) to the SVG's units; `density` is the
    picture's pixels per unit. */
async function painted(png: Buffer, pixelRatio: number, map: (p: P) => P, density: number) {
  const { data, info } = await sharp(png).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const x = -(info.trimOffsetLeft ?? 0) / pixelRatio;
  const y = -(info.trimOffsetTop ?? 0) / pixelRatio;
  const a = map([x, y]);
  const b = map([x + info.width / pixelRatio, y + info.height / pixelRatio]);
  const width = Math.round((b[0] - a[0]) * density);
  const avif = await sharp(data).resize({ width, kernel: "lanczos3" }).avif({ quality: 52, effort: 7 }).toBuffer();
  return `<image x="${r1(a[0])}" y="${r1(a[1])}" width="${r1(b[0] - a[0])}" height="${r1(b[1] - a[1])}" href="data:image/avif;base64,${avif.toString("base64")}"/>`;
}

/** The three-quarter view as a dark cel silhouette, for a dark page: a
    raised graphite fill, two hard bands (a shadow crescent and a rim-light
    streak), a thin rim light, the visor, and the ink outline. No livery:
    that shows only inside the reveal circle. */
function renderDark(view: View, ids: string, ink: number): string {
  const shell = closedPath(resample(view.outline, 90));
  const b = bbox(view.outline);
  const c: P = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const nrm = normals(view.outline);
  const W = b.x1 - b.x0;
  const visor = closedPath(resample(view.visor, 80));
  return [
    `<defs>`,
    `<path id="${ids}-s" d="${shell}"/><path id="${ids}-v" d="${visor}"/>`,
    `<clipPath id="${ids}-shell"><use href="#${ids}-s"/></clipPath>`,
    `<clipPath id="${ids}-visor"><use href="#${ids}-v"/></clipPath>`,
    shadeMask(view, ids),
    `</defs>`,
    `<g clip-path="url(#${ids}-shell)">`,
    `<use href="#${ids}-s" fill="${GRAPHITE_RAISED}"/>`,
    `<use href="#${ids}-s" fill="${GRAPHITE_DEEP}" fill-opacity="0.6" mask="url(#${ids}-shade)"/>`,
    `<path d="${streak(view.outline, nrm, c, view.light[0], view.light[1], W * 0.06)}" fill="none" stroke="${RIM}" stroke-width="${r1(W * 0.03)}" stroke-linecap="round"/>`,
    /* a thin rim light just inside the edge, as on the 3D silhouette */
    `<use href="#${ids}-s" fill="none" stroke="${RIM}" stroke-opacity="0.8" stroke-width="${r1(ink * 2.2)}"/>`,
    `<use href="#${ids}-v" fill="${GRAPHITE_DEEP}"/>`,
    `<path d="${polyPath(view.visorLight)}" fill="${RIM}" fill-opacity="0.7" clip-path="url(#${ids}-visor)"/>`,
    `</g>`,
    `<use href="#${ids}-s" fill="none" stroke="${GRAPHITE}" stroke-width="${ink}" stroke-linejoin="round"/>`,
  ].join("");
}

async function main() {
  const inkPhone = await measureInk(HOLD, 470, 520);
  const inkDesk = await measureInk(HOLD_DESKTOP, 525, 578);
  console.log(`ink line weight: ${inkPhone.toFixed(2)} px at 900 px tall, ${inkDesk.toFixed(2)} px at 1000 px tall`);

  const shots: Record<string, Buffer> = {};
  await harness(async (shoot) => {
    shots.front = await shoot(FRONT);
    shots.frontParts = await shoot({ ...FRONT, look: "parts" });
    shots.three = await shoot(THREE);
    shots.threeParts = await shoot({ ...THREE, look: "parts" });
    shots.sideParts = await shoot({ ...SIDE, look: "parts", strip: 0.45 });
  });

  /* front: over the hold frame, mapped to the phone frame. */
  const unit = ([x, y]: P): P => [x * TO_PHONE.s + TO_PHONE.x, y * TO_PHONE.s + TO_PHONE.y];
  const f = await traceParts(shots.frontParts, ([x, y]) => unit([x / 2, y / 2]), TO_PHONE.s / 2);
  console.log(`front ink ${f.ink} px; shell x ${f.box.x0.toFixed(0)}–${f.box.x1.toFixed(0)}, y ${f.box.y0.toFixed(0)}–${f.box.y1.toFixed(0)}`);

  /* three-quarter: at the dive's resting yaw. */
  const half = ([x, y]: P): P => [x / 2, y / 2];
  const t = await traceParts(shots.threeParts, half, 0.5);
  const tb = t.box;
  console.log(`3/4 (yaw ${DIVE_YAW}) silhouette x ${tb.x0.toFixed(0)}–${tb.x1.toFixed(0)}, y ${tb.y0.toFixed(0)}–${tb.y1.toFixed(0)}; ink ${t.ink}`);
  const three: View = {
    ...t,
    /* The visor faces right: shadow under the chin bar and down the back,
       light over the crown's top left. */
    shadow: [-0.06, -0.09],
    light: [200, 255],
    visorLight: visorStreak(t.visor, [0.04, 0.28], [0.86, 0.74], 9),
  };
  const pad = 16;
  const vb34 = [Math.floor(tb.x0 - pad), Math.floor(tb.y0 - pad), Math.ceil(tb.x1 - tb.x0 + 2 * pad), Math.ceil(tb.y1 - tb.y0 + 2 * pad)];
  const spots = SPOTS_UV.map(([u, v]) => [
    r1(((tb.x0 + u * (tb.x1 - tb.x0) - vb34[0]) / vb34[2]) * 100),
    r1(((tb.y0 + v * (tb.y1 - tb.y0) - vb34[1]) / vb34[3]) * 100),
  ]);
  /* Phones number the dots 1–7 under the helmet, so there the same seven
     places are taken clockwise from the crown, in SKILL_DOMAINS order: the
     numbers then run round the shell in sequence. */
  const cx = spots.reduce((a, p) => a + p[0], 0) / spots.length;
  const cy = spots.reduce((a, p) => a + p[1], 0) / spots.length;
  const clock = (p: number[]) => (Math.atan2(p[0] - cx, -(p[1] - cy)) + 2 * Math.PI) % (2 * Math.PI);
  const crown = spots.reduce((a, p) => (p[1] < a[1] ? p : a));
  const spotsPhone = spots.slice().sort((a, b) => ((clock(a) - clock(crown) + 2 * Math.PI) % (2 * Math.PI)) - ((clock(b) - clock(crown) + 2 * Math.PI) % (2 * Math.PI)));

  const outline2d = closedPath(resample(f.outline, 72));
  const frontImage = await painted(shots.front, 2, unit, 1.4);
  const threeImage = await painted(shots.three, 2, (p) => p, 1.7);
  const wrap = (vbx: string, label: string, id: string, inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbx}" role="img" aria-labelledby="${id}-title"><title id="${id}-title">${label}</title>${inner}</svg>\n`;

  mkdirSync("public/img/helmets", { recursive: true });
  mkdirSync(".cache", { recursive: true });
  const save = (file: string, body: string) => {
    writeFileSync(file, body);
    console.log(`${file} ${(body.length / 1024).toFixed(1)} KB`);
  };
  save("public/img/helmets/s78-front.svg", wrap(`0 0 ${VIEW.w} ${VIEW.h}`, "The #78 helmet, front view", "s78f", frontImage));
  /* The 2D hero's ghost: the shell's outline alone in off-white, drawn
     faintly outside the reveal so the head reads as wearing a helmet. */
  save(
    "public/img/helmets/s78-ghost.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.w} ${VIEW.h}"><path d="${outline2d}" fill="none" stroke="#f5f5f4" stroke-width="${f.ink}" stroke-linejoin="round"/></svg>\n`,
  );
  save("public/img/helmets/s78-34.svg", wrap(vb34.join(" "), "The #78 helmet, three-quarter view", "s78q", threeImage));
  save("public/img/helmets/s78-34-dark.svg", wrap(vb34.join(" "), "The #78 helmet, three-quarter view", "s78k", renderDark(three, "s78k", t.ink)));
  save(
    "lib/hero/helmet34.ts",
    `/* Generated by scripts/helmet-svg.ts: do not edit. The #78 helmet's
   three-quarter view for the deep dive's 2D path (PROMPT.md §10 section 6,
   §12), from the 3D helmet at the dive's resting yaw: a dark cel
   silhouette (s78-34-dark.svg) under the livery (s78-34.svg), both drawn
   as <image> at this size so the page script does not carry them.
   spots: the seven hotspots on it, in % of the box, in SKILL_DOMAINS
   order (the places the 3D view shows them at rest). spotsPhone: the same
   places taken clockwise from the crown, in SKILL_DOMAINS order, so the
   phone's numbered dots run round the shell 1 to 7. */

export const HELMET_34 = {
  w: ${vb34[2]},
  h: ${vb34[3]},
  dark: "/img/helmets/s78-34-dark.svg",
  livery: "/img/helmets/s78-34.svg",
  spots: [${spots.map(([x, y]) => `[${x}, ${y}]`).join(", ")}],
  spotsPhone: [${spotsPhone.map(([x, y]) => `[${x}, ${y}]`).join(", ")}],
} as const;
`,
  );
  save(
    "lib/hero/helmet2d.ts",
    `/* Generated by scripts/helmet-svg.ts: do not edit. The #78 helmet's front
   view for the 2D hero (PROMPT.md §12), in the phone hold frame's own
   720×900 coordinates (public/img/hero-2d/look-23). The picture is
   public/img/helmets/s78-front.svg; this is its outline, for hit testing. */

export const HELMET_2D_VIEWBOX = "0 0 ${VIEW.w} ${VIEW.h}";
export const HELMET_2D_SIZE = { w: ${VIEW.w}, h: ${VIEW.h} } as const;
/** The ink line weight, px at 900 px tall (the 3D helmet's outline). */
export const HELMET_2D_INK = ${f.ink};
/** The shell's outline: for hit-testing the press-and-hold. */
export const HELMET_2D_OUTLINE = "${outline2d}";
`,
  );

  /* the side view's shapes, 400×340 (the stills at half size). */
  const quarter = ([x, y]: P): P => [x / 4, y / 4];
  const side = await traceParts(shots.sideParts, quarter, 0.25);
  const d = (list: P[][]) => list.map((p) => polyPath(p)).join("");
  save(
    "scripts/lib/helmet-side.ts",
    `/* GENERATED by scripts/helmet-svg.ts: do not edit. The 3D helmet in the
   project stills' pose (yaw ${SIDE.yaw} rad), as 400×340 shapes: what the flat
   liveries are drawn on (scripts/lib/flat-livery.ts). */
export const SIDE = {
  ink: ${side.ink},
  shell: "${closedPath(resample(side.outline, 48))}",
  visor: "${closedPath(resample(side.visor, 30))}",
  lights: "${d(side.lights.map((p) => resample(p, 24)))}",
  shades: [${side.shades.map((l) => `"${d(l.map((p) => resample(p, 40)))}"`).join(", ")}],
} as const;
`,
  );

  /* visual checks */
  const front = await sharp(shots.front).resize(Math.round(741 * TO_PHONE.s), 900).png().toBuffer();
  for (const [frame, out] of [[HOLD, ".cache/helmet2d-check.png"], [MID, ".cache/helmet2d-check-mid.png"]] as const)
    await sharp({ create: { width: VIEW.w, height: VIEW.h, channels: 4, background: GRAPHITE } })
      .composite([{ input: await sharp(frame).png().toBuffer() }, { input: await sharp({ create: { width: VIEW.w, height: VIEW.h + 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: front, left: 26, top: 0 }]).png().toBuffer().then((b) => sharp(b).extract({ left: 0, top: 1, width: VIEW.w, height: VIEW.h }).png().toBuffer()) }])
      .png()
      .toFile(out);
  await sharp(Buffer.from(readFileSync("public/img/helmets/s78-34-dark.svg", "utf8").replace("<svg ", `<svg width="${vb34[2] * 2}" height="${vb34[3] * 2}" `)))
    .flatten({ background: GRAPHITE })
    .png()
    .toFile(".cache/helmet2d-34-dark.png");

  /* how much head shows outside the shell on the hold frame and a mid frame */
  const shellMask = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${VIEW.h}"><path d="${closedPath(resample(f.outline, 120))}" fill="#fff"/></svg>`),
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  const inShell = (x: number, y: number) => shellMask.data[(y * shellMask.info.width + x) * shellMask.info.channels] >= 128;
  for (const file of [HOLD, MID]) {
    const { data, w } = await load(file);
    let outside = 0;
    let maxOut = 0;
    for (let y = 0; y < CUT_Y; y++)
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] <= 128 || inShell(x, y)) continue;
        outside++;
        let d = 0;
        for (let r = 1; r < 200; r++) {
          if (inShell(Math.min(w - 1, x + r), y) || inShell(Math.max(0, x - r), y) || inShell(x, Math.min(VIEW.h - 1, y + r))) {
            d = r;
            break;
          }
        }
        maxOut = Math.max(maxOut, d);
      }
    console.log(`${file}: head px outside the shell above the collar: ${outside} (max ${maxOut} px out)`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
