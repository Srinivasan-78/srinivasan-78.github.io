/* The #78 helmet's smooth form. The model (public/models/helmet.glb) is a
   scan of a real helmet: its surface carries the scan's grain, the ghost
   of that helmet's lettering, and stepped vents that broke the paint's
   edges and the gloss into flecks. So the shell is eased onto its own
   smooth form: how far the surface sits from the middle, in every
   direction, averaged over a few degrees. One field gives both meshes
   their positions and normals, so they stay one skin.

   Plain numbers, no three.js: the site eases the model with it
   (helmetModel.ts) and the scripts project the flat liveries with it. */

/** The shell's middle, in helmet units: directions from here place the
    paint (celMaterial.ts) and shape the form. */
export const MIDDLE = [0, 0.5, -0.03] as const;

const RAD = Math.PI / 180;
const CELL = 2; /* degrees */
const T = 360 / CELL;
const F = 180 / CELL;
const BLUR = 2; /* cells, three passes: nearly a Gaussian */

/** How far the smoothed shell is from the middle in the direction (x, y, z). */
export type Reach = (x: number, y: number, z: number) => number;

/** Above the rubber round the bottom edge: 0 at it, 1 clear of it. The
    edge itself keeps the scan's shape. */
export const clearOfHem = (y: number, z: number) => Math.max(0, Math.min(1, (y - 0.21 * (0.45 - z) - 0.02) / 0.1));

/** The field, from every vertex of every mesh. */
export function formOf(parts: readonly Float32Array[]): Reach {
  const [cx, cy, cz] = MIDDLE;
  let sum = new Float32Array(T * F);
  let count = new Float32Array(T * F);
  for (const p of parts)
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] - cx;
      const y = p[i + 1] - cy;
      const z = p[i + 2] - cz;
      const r = Math.hypot(x, y, z);
      const a = Math.min(T - 1, Math.floor((Math.atan2(x, z) / RAD + 180) / CELL));
      const b = Math.min(F - 1, Math.floor((Math.asin(y / r) / RAD + 90) / CELL));
      sum[b * T + a] += r;
      count[b * T + a] += 1;
    }
  /* A box blur as wide in degrees of arc at the crown as at the middle.
     The radii and their counts are both blurred, so an empty cell takes
     its neighbours' mean. */
  const blur = (src: Float32Array) => {
    const mid = new Float32Array(T * F);
    const out = new Float32Array(T * F);
    for (let b = 0; b < F; b++) {
      const w = Math.min(T / 2 - 1, Math.round(BLUR / Math.max(0.03, Math.cos(((b + 0.5) * CELL - 90) * RAD))));
      let s = 0;
      for (let k = -w; k <= w; k++) s += src[b * T + ((k + T) % T)];
      for (let a = 0; a < T; a++) {
        mid[b * T + a] = s / (2 * w + 1);
        s += src[b * T + ((a + w + 1) % T)] - src[b * T + ((a - w + T) % T)];
      }
    }
    for (let a = 0; a < T; a++)
      for (let b = 0; b < F; b++) {
        let s = 0;
        for (let k = -BLUR; k <= BLUR; k++) s += mid[Math.max(0, Math.min(F - 1, b + k)) * T + a];
        out[b * T + a] = s / (2 * BLUR + 1);
      }
    return out;
  };
  for (let n = 0; n < 3; n++) [sum, count] = [blur(sum), blur(count)];
  for (let i = 0; i < sum.length; i++) sum[i] /= count[i] || 1;
  const field = sum;
  return (x, y, z) => {
    const a = (Math.atan2(x, z) / RAD + 180) / CELL - 0.5 + T;
    const b = Math.max(0, Math.min(F - 1.001, (Math.asin(y / Math.hypot(x, y, z)) / RAD + 90) / CELL - 0.5));
    const a0 = Math.floor(a);
    const b0 = Math.floor(b);
    const u = a - a0;
    const v = b - b0;
    const p = b0 * T + (a0 % T);
    const q = b0 * T + ((a0 + 1) % T);
    return (field[p] * (1 - u) + field[q] * u) * (1 - v) + (field[p + T] * (1 - u) + field[q + T] * u) * v;
  };
}

/** The visor was cut out of the shell, and the file rounds the two apart
    by a hair, so the page showed through the cut in specks. Put each visor
    vertex that has a twin on the shell exactly on it. */
export function stitch(shell: Float32Array, visor: Float32Array) {
  const at = (v: number) => (v + 1) * 2500; /* cells four times the gap */
  const key = (x: number, y: number, z: number) => (Math.floor(x) * 8192 + Math.floor(y)) * 8192 + Math.floor(z);
  const twins = new Map<number, number>();
  for (let i = 0; i < shell.length; i += 3) twins.set(key(at(shell[i]), at(shell[i + 1]), at(shell[i + 2])), i);
  for (let i = 0; i < visor.length; i += 3)
    for (let c = 0; c < 8; c++) {
      const j = twins.get(key(at(visor[i]) + (c & 1) - 0.5, at(visor[i + 1]) + ((c >> 1) & 1) - 0.5, at(visor[i + 2]) + (c >> 2) - 0.5));
      if (j === undefined) continue;
      visor.set(shell.subarray(j, j + 3), i);
      break;
    }
}

/** Move a mesh's vertices onto the form, with normals to match, in place. */
export function ease(p: Float32Array, n: Float32Array, reach: Reach) {
  const [cx, cy, cz] = MIDDLE;
  const E = 0.06; /* a step across the surface, to find which way it faces */
  const spot = new Float64Array(12);
  for (let i = 0; i < p.length; i += 3) {
    const w = clearOfHem(p[i + 1], p[i + 2]);
    if (!w) continue;
    let x = p[i] - cx;
    let y = p[i + 1] - cy;
    let z = p[i + 2] - cz;
    const l = Math.hypot(x, y, z);
    x /= l;
    y /= l;
    z /= l;
    /* Two directions across it: level (ax, az) and up (bx, by, bz). */
    const q = Math.hypot(x, z) || 1;
    const ax = z / q;
    const az = -x / q;
    const bx = y * az;
    const by = z * ax - x * az;
    const bz = -y * ax;
    for (let k = 0; k < 4; k++) {
      const s = k === 0 ? E : k === 1 ? -E : 0;
      const t = k === 2 ? E : k === 3 ? -E : 0;
      const dx = x + ax * s + bx * t;
      const dy = y + by * t;
      const dz = z + az * s + bz * t;
      const r = reach(dx, dy, dz) / Math.hypot(dx, dy, dz);
      spot[k * 3] = dx * r;
      spot[k * 3 + 1] = dy * r;
      spot[k * 3 + 2] = dz * r;
    }
    const sx = spot[0] - spot[3];
    const sy = spot[1] - spot[4];
    const sz = spot[2] - spot[5];
    const tx = spot[6] - spot[9];
    const ty = spot[7] - spot[10];
    const tz = spot[8] - spot[11];
    const mx = sy * tz - sz * ty;
    const my = sz * tx - sx * tz;
    const mz = sx * ty - sy * tx;
    const g = (Math.sign(mx * x + my * y + mz * z) * w) / Math.hypot(mx, my, mz);
    n[i] = n[i] * (1 - w) + mx * g;
    n[i + 1] = n[i + 1] * (1 - w) + my * g;
    n[i + 2] = n[i + 2] * (1 - w) + mz * g;
    const r = l + (reach(x, y, z) - l) * w;
    p[i] = cx + x * r;
    p[i + 1] = cy + y * r;
    p[i + 2] = cz + z * r;
  }
}

/** Where the scan overhung (a vent's lip, the tail), easing folds it flat,
    and the fold's underside faces out: the ink hull showed there as stray
    strokes. Close those triangles up; the surface over them stays. */
export function unfold(p: Float32Array, index: { [i: number]: number; length: number }) {
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
    if (!clearOfHem(p[a + 1], p[a + 2])) continue;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    const out = (uy * vz - uz * vy) * (p[a] - MIDDLE[0]) + (uz * vx - ux * vz) * (p[a + 1] - MIDDLE[1]) + (ux * vy - uy * vx) * (p[a + 2] - MIDDLE[2]);
    if (out < 0) index[i + 1] = index[i + 2] = index[i];
  }
}
