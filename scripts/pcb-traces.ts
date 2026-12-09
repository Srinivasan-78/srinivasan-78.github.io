/* Surface detail (PROMPT.md v14 owner decisions, §7):
     npx tsx scripts/pcb-traces.ts

   - public/img/pcb/<section>.svg: circuit-board traces behind the quieter
     sections. Routed on a grid in 45° and 90° runs, ending in vias (small
     rings) and pads, with a few parallel bus groups that bend together and
     the odd gentle arc where a trace turns 90°. Every section has its own
     seed and composition (where the traces gather, how many buses, how
     many arcs), so no two share a pattern. Off-white strokes; the CSS sets
     the opacity. Each file is kept under 6 KB.
   - public/img/grain.png: a 256 px tile of fine monochrome film grain
     (moved here from the retired scripts/contours.ts, same seed, same
     bytes).

   Deterministic: the same seeds give the same files. Rerun to regenerate;
   the output is committed. */
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import sharp from "sharp";

const W = 1600;
const H = 1000;
const G = 20; // grid pitch, user units
const COLS = W / G;
const ROWS = H / G;
const MAX_BYTES = 6000;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

type P = [number, number];
/* Eight directions, clockwise from east. Odd ones are the 45° diagonals. */
const DIRS: P[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

type Section = {
  name: string;
  seed: number;
  traces: number;
  buses: number;
  arcs: number;
  /** Where traces gather: weight of a start point in 0..1 page space. */
  weight: (x: number, y: number) => number;
  /** Preferred start directions (indices into DIRS). */
  dirs: number[];
};

const SECTIONS: Section[] = [
  /* Statement: a dense field on the right, clearing toward the type on the left. */
  { name: "statement", seed: 1101, traces: 50, buses: 2, arcs: 2, weight: (x) => x ** 2, dirs: [0, 4, 2, 6] },
  /* Pit stop: low and to the left, buses running on the diagonal. */
  { name: "pit", seed: 2207, traces: 44, buses: 3, arcs: 1, weight: (x, y) => (1 - x) * 0.6 + y * 0.8, dirs: [1, 7, 0, 2] },
  /* Partners: sparse and even, mostly vertical, the most arcs. */
  { name: "partners", seed: 3313, traces: 34, buses: 1, arcs: 4, weight: () => 1, dirs: [2, 6, 2, 0] },
  /* Footer: gathered along the top and both edges, quiet in the middle. */
  {
    name: "footer",
    seed: 4421,
    traces: 46,
    buses: 2,
    arcs: 2,
    weight: (x, y) => Math.max(1 - y * 1.6, Math.abs(x - 0.5) * 2) ** 2,
    dirs: [0, 4, 3, 5],
  },
];

function generate(s: Section, traceCount: number) {
  const rand = rng(s.seed);
  const ri = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  /* Occupancy on a doubled grid, so diagonal runs also block their midpoints
     (two diagonals may never cross between grid points). */
  const occ = new Uint8Array((COLS * 2 + 1) * (ROWS * 2 + 1));
  const oi = (x2: number, y2: number) => y2 * (COLS * 2 + 1) + x2;
  const inside = (x: number, y: number) => x >= 1 && y >= 1 && x <= COLS - 1 && y <= ROWS - 1;
  const free = (x2: number, y2: number) => x2 >= 0 && y2 >= 0 && x2 <= COLS * 2 && y2 <= ROWS * 2 && !occ[oi(x2, y2)];
  const mark = (x2: number, y2: number, halo: number) => {
    for (let dy = -halo; dy <= halo; dy++)
      for (let dx = -halo; dx <= halo; dx++) {
        const X = x2 + dx, Y = y2 + dy;
        if (X >= 0 && Y >= 0 && X <= COLS * 2 && Y <= ROWS * 2) occ[oi(X, Y)] = 1;
      }
  };
  const pickStart = (): P => {
    for (let k = 0; k < 200; k++) {
      const x = ri(2, COLS - 2), y = ri(2, ROWS - 2);
      if (free(x * 2, y * 2) && rand() < s.weight(x / COLS, y / ROWS)) return [x, y];
    }
    return [ri(2, COLS - 2), ri(2, ROWS - 2)];
  };

  const paths: string[] = [];
  const vias: P[] = [];
  const pads: P[] = [];
  const n = (v: number) => String(Math.round(v * 10) / 10);

  /* Bus groups: 3 to 5 lanes, one shared route offset sideways with mitred
     corners, ending in a row of pads at one end and vias at the other. */
  for (let b = 0; b < s.buses; b++) {
    const lanes = ri(3, 5);
    const [sx, sy] = pickStart();
    let d = s.dirs[ri(0, s.dirs.length - 1)];
    const route: P[] = [[sx * G, sy * G]];
    for (let seg = 0; seg < ri(2, 4); seg++) {
      const len = (d % 2 ? ri(2, 5) : ri(5, 14)) * G;
      const [px, py] = route[route.length - 1];
      route.push([px + DIRS[d][0] * len, py + DIRS[d][1] * len]);
      d = (d + (rand() < 0.5 ? 1 : 7)) % 8;
    }
    const units = route.slice(1).map((p, i) => {
      const dx = p[0] - route[i][0], dy = p[1] - route[i][1];
      const l = Math.hypot(dx, dy);
      return [dx / l, dy / l] as P;
    });
    const normal = (u: P): P => [-u[1], u[0]];
    for (let lane = 0; lane < lanes; lane++) {
      const off = (lane - (lanes - 1) / 2) * G * 0.75;
      const pts: P[] = route.map((v, i) => {
        if (i === 0 || i === route.length - 1) {
          const nn = normal(units[Math.min(i, units.length - 1)]);
          return [v[0] + nn[0] * off, v[1] + nn[1] * off];
        }
        const a = normal(units[i - 1]), c = normal(units[i]);
        const k = off / (1 + a[0] * c[0] + a[1] * c[1]);
        return [v[0] + (a[0] + c[0]) * k, v[1] + (a[1] + c[1]) * k];
      });
      paths.push(`M${n(pts[0][0])} ${n(pts[0][1])}` + pts.slice(1).map((p, i) => `l${n(p[0] - pts[i][0])} ${n(p[1] - pts[i][1])}`).join(""));
      pads.push(pts[0]);
      vias.push(pts[pts.length - 1]);
      /* Block the lane and a halo so single traces keep their distance. */
      for (let i = 0; i < pts.length - 1; i++) {
        const steps = Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / (G / 2));
        for (let t = 0; t <= steps; t++) {
          const x = pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * t) / steps;
          const y = pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * t) / steps;
          mark(Math.round((x / G) * 2), Math.round((y / G) * 2), 1);
        }
      }
    }
  }

  /* Single traces: long orthogonal runs joined by short 45° doglegs, the
     odd 90° turn drawn as a gentle arc. A run stops where it would touch
     another trace or the edge. */
  let arcsLeft = s.arcs;
  for (let t = 0; t < traceCount; t++) {
    const start = pickStart();
    let [x, y] = start;
    if (!free(x * 2, y * 2)) continue;
    let d = s.dirs[ri(0, s.dirs.length - 1)];
    const cells: P[] = [[x, y]];
    let cmd = "";
    const mine: number[] = [];
    let stopped = false;
    const segs = ri(2, 5);
    for (let seg = 0; seg < segs && !stopped; seg++) {
      const len = d % 2 ? ri(1, 4) : ri(3, 12);
      let run = 0;
      for (let k = 0; k < len; k++) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        const mx = x * 2 + DIRS[d][0], my = y * 2 + DIRS[d][1];
        if (!inside(nx, ny) || !free(nx * 2, ny * 2) || !free(mx, my)) {
          stopped = true;
          break;
        }
        mine.push(oi(mx, my), oi(nx * 2, ny * 2));
        occ[oi(mx, my)] = occ[oi(nx * 2, ny * 2)] = 1;
        x = nx;
        y = ny;
        run++;
      }
      if (run) {
        const dx = DIRS[d][0] * run * G, dy = DIRS[d][1] * run * G;
        cmd += dx && dy ? `l${dx} ${dy}` : dx ? `h${dx}` : `v${dy}`;
        cells.push([x, y]);
      }
      if (stopped) break;
      /* A gentle arc in place of a 90° corner on an orthogonal run. */
      if (arcsLeft > 0 && d % 2 === 0 && run >= 3 && rand() < 0.5) {
        const turn = rand() < 0.5 ? 2 : 6;
        const nd = (d + turn) % 8;
        const r = ri(2, 4);
        const ex = x + (DIRS[d][0] + DIRS[nd][0]) * r, ey = y + (DIRS[d][1] + DIRS[nd][1]) * r;
        if (inside(ex, ey) && free(ex * 2, ey * 2)) {
          cmd += `a${r * G} ${r * G} 0 0 ${turn === 2 ? 1 : 0} ${(ex - x) * G} ${(ey - y) * G}`;
          for (let k = 0; k <= r * 2; k++) {
            const ax = Math.round(x * 2 + ((ex - x) * 2 * k) / (r * 2)), ay = Math.round(y * 2 + ((ey - y) * 2 * k) / (r * 2));
            if (free(ax, ay)) {
              occ[oi(ax, ay)] = 1;
              mine.push(oi(ax, ay));
            }
          }
          x = ex;
          y = ey;
          d = nd;
          arcsLeft--;
          cells.push([x, y]);
          continue;
        }
      }
      /* Orthogonal runs turn 45° into a dogleg; doglegs turn back. */
      d = (d + (rand() < 0.5 ? 1 : 7)) % 8;
    }
    if (cells.length < 2 || mine.length < 6) {
      for (const m of mine) occ[m] = 0;
      continue;
    }
    occ[oi(start[0] * 2, start[1] * 2)] = 1;
    paths.push(`M${start[0] * G} ${start[1] * G}${cmd}`);
    (rand() < 0.4 ? pads : vias).push([start[0] * G, start[1] * G]);
    vias.push([x * G, y * G]);
  }

  const uses = (id: string, pts: P[]) => pts.map(([px, py]) => `<use href="#${id}" x="${n(px)}" y="${n(py)}"/>`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><circle id="v" r="5" fill="none" stroke-width="1.6"/><rect id="p" x="-6" y="-4" width="12" height="8" rx="1"/></defs>` +
    `<g fill="none" stroke="#F5F5F4" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths.join("")}"/></g>` +
    `<g stroke="#F5F5F4" fill="#F5F5F4">${uses("v", vias)}${uses("p", pads)}</g></svg>`
  );
}

async function main() {
  mkdirSync("public/img/pcb", { recursive: true });
  for (const s of SECTIONS) {
    /* Fewer traces until the file fits the budget. */
    let count = s.traces;
    let svg = generate(s, count);
    while (Buffer.byteLength(svg) > MAX_BYTES && count > 6) svg = generate(s, --count);
    writeFileSync(`public/img/pcb/${s.name}.svg`, svg);
    console.log(`[pcb] ${s.name}: ${count} traces, ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB, ${(gzipSync(svg).length / 1024).toFixed(1)} KB gzip`);
  }

  const rand = rng(7878);
  const N = 256;
  const px = Buffer.alloc(N * N * 2);
  for (let i = 0; i < N * N; i++) {
    px[i * 2] = rand() < 0.5 ? 0 : 255;
    px[i * 2 + 1] = Math.round(rand() * 255);
  }
  await sharp(px, { raw: { width: N, height: N, channels: 2 } }).png({ compressionLevel: 9 }).toFile("public/img/grain.png");
  console.log(`[pcb] grain tile ${N}px`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
