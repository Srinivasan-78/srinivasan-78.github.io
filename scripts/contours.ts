/* Surface detail (PROMPT.md §7 world: an F1 race weekend):
     npx tsx scripts/contours.ts

   - public/img/contours.svg: elevation contour lines, like a circuit's
     survey map, generated from a seeded height field (sum of smooth noise
     octaves) with marching squares and Chaikin smoothing. Drawn in
     currentColor-free off-white strokes; the CSS sets its opacity.
   - public/img/grain.png: a 256 px tile of fine monochrome film grain.

   Both are generated here, from the site's own seed, so nothing is
   borrowed. Rerun to regenerate; the output is committed. */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const W = 1600;
const H = 1000;
const CELL = 8;
const LEVELS = 16;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

/* Smooth value noise on a lattice, cosine-interpolated. */
function noise2(rand: () => number, size: number) {
  const g = Array.from({ length: size + 1 }, () => Array.from({ length: size + 1 }, rand));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * (0.5 - Math.cos(t * Math.PI) / 2);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const a = g[yi % size][xi % size], b = g[yi % size][(xi + 1) % size];
    const c = g[(yi + 1) % size][xi % size], d = g[(yi + 1) % size][(xi + 1) % size];
    return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
  };
}

function heightField() {
  const rand = rng(78);
  const octaves = [noise2(rand, 64), noise2(rand, 64), noise2(rand, 64)];
  const cols = W / CELL + 1, rows = H / CELL + 1;
  const f = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i * CELL, y = j * CELL;
      f[j * cols + i] =
        octaves[0](x / 420 + 3, y / 420 + 5) * 0.62 + octaves[1](x / 180 + 9, y / 180 + 1) * 0.28 + octaves[2](x / 80 + 2, y / 80 + 7) * 0.1;
    }
  return { f, cols, rows };
}

type P = [number, number];

/* Marching squares → segments, joined into polylines. */
function contour(field: ReturnType<typeof heightField>, level: number): P[][] {
  const { f, cols, rows } = field;
  const segs: [P, P][] = [];
  const at = (i: number, j: number) => f[j * cols + i];
  const lerpP = (i0: number, j0: number, i1: number, j1: number): P => {
    const a = at(i0, j0), b = at(i1, j1);
    const t = (level - a) / (b - a);
    return [(i0 + (i1 - i0) * t) * CELL, (j0 + (j1 - j0) * t) * CELL];
  };
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const c = (at(i, j) > level ? 8 : 0) | (at(i + 1, j) > level ? 4 : 0) | (at(i + 1, j + 1) > level ? 2 : 0) | (at(i, j + 1) > level ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const top = () => lerpP(i, j, i + 1, j), right = () => lerpP(i + 1, j, i + 1, j + 1);
      const bottom = () => lerpP(i, j + 1, i + 1, j + 1), left = () => lerpP(i, j, i, j + 1);
      const table: Record<number, [() => P, () => P][]> = {
        1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]],
        5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]], 8: [[left, top]],
        9: [[top, bottom]], 10: [[left, bottom], [top, right]], 11: [[top, right]], 12: [[left, right]],
        13: [[bottom, right]], 14: [[left, bottom]],
      };
      for (const [a, b] of table[c]) segs.push([a(), b()]);
    }
  const key = (p: P) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const ends = new Map<string, number[]>();
  segs.forEach(([a, b], n) => {
    for (const p of [a, b]) (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))!).push(n);
  });
  const used = new Uint8Array(segs.length);
  const lines: P[][] = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    used[n] = 1;
    const line: P[] = [segs[n][0], segs[n][1]];
    for (const dir of [1, 0]) {
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0];
        const next = (ends.get(key(tip)) ?? []).find((m) => !used[m]);
        if (next === undefined) break;
        used[next] = 1;
        const [a, b] = segs[next];
        const other = key(a) === key(tip) ? b : a;
        if (dir) line.push(other);
        else line.unshift(other);
      }
    }
    if (line.length > 6) lines.push(line);
  }
  return lines;
}

function chaikin(pts: P[], rounds = 2): P[] {
  let p = pts;
  for (let r = 0; r < rounds; r++) {
    const q: P[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1];
      q.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  /* Thin to every 3rd point: the curve is already smooth. */
  return p.filter((_, i) => i % 3 === 0 || i === p.length - 1);
}

async function main() {
  const field = heightField();
  let min = Infinity, max = -Infinity;
  for (const v of field.f) {
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  const paths: string[] = [];
  for (let k = 1; k < LEVELS; k++) {
    const level = min + ((max - min) * k) / LEVELS;
    /* Every fourth line is an index contour, drawn heavier, as on a survey map. */
    const width = k % 4 === 0 ? 1.4 : 0.8;
    for (const line of contour(field, level)) {
      const d = chaikin(line).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
      paths.push(`<path d="${d}" stroke-width="${width}"/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#F2F4F7" stroke-linecap="round" stroke-linejoin="round">${paths.join("")}</g></svg>`;
  writeFileSync("public/img/contours.svg", svg);

  const rand = rng(7878);
  const N = 256;
  const px = Buffer.alloc(N * N * 2);
  for (let i = 0; i < N * N; i++) {
    px[i * 2] = rand() < 0.5 ? 0 : 255;
    px[i * 2 + 1] = Math.round(rand() * 255);
  }
  await sharp(px, { raw: { width: N, height: N, channels: 2 } }).png({ compressionLevel: 9 }).toFile("public/img/grain.png");
  console.log(`[contours] ${paths.length} contour lines, ${(svg.length / 1024).toFixed(1)} KB; grain tile ${N}px`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
