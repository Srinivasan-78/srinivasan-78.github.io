"use client";

import { BufferAttribute, BufferGeometry, Group, Mesh, type Object3D } from "three";
import { fetchWithProgress } from "@/lib/shell/assets";
import { HELMET_PAINT, type HelmetLivery } from "./celMaterial";
import { HOME_LIVERY } from "./liveryHome";
import { paintLivery } from "./liveryPaint";

/* The #78 helmet model (PROMPT.md §13): "Hight detail racing helm" by
   radityoarifn, CC BY 4.0, prepared by scripts/prep-helmet.ts. Meshes
   `shell` and `visor`; +Y up, the visor facing +Z, 1 unit tall, origin at
   the bottom of the chin bar. Meshopt-compressed, so the loader and the
   decoder is imported on demand, and the file is read by the small reader
   below, not GLTFLoader.

   On load the quantised geometry is expanded to float positions in helmet
   units, with the node transforms baked in. The cel shader
   (lib/hero/celMaterial.ts) reads those positions to place the visor and
   to project the livery, because the model's UVs are a scan atlas, not a
   livery layout. */

export const HELMET_URL = "/models/helmet.glb";
/** Measured by scripts/prep-helmet.ts, in helmet units. */
export const HELMET_BOUNDS = { x: [-0.446, 0.439], y: [0, 1], z: [-0.581, 0.515] } as const;

export type HelmetAsset = { model: Object3D; livery: HelmetLivery };

/** Pixels per degree: the home helmet fills the hero, so it is painted
    finer than a card's. */
const HOME_DETAIL = 8;

let asset: Promise<HelmetAsset> | null = null;

/* A minimal reader for this one GLB, instead of three's GLTFLoader (13 KB
   gzip of material, animation and extension code this file never uses; the
   home page has a 450 KB script budget). It handles exactly what
   scripts/prep-helmet.ts writes: EXT_meshopt_compression buffer views,
   KHR_mesh_quantization (normalised int positions and normals), node
   translation and uniform scale, uint16 indices. UVs are skipped: the cel
   shader places everything from position. Anything else throws. */
type Gltf = {
  nodes: { name: string; mesh: number; translation?: number[]; scale?: number[] }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean }[];
  bufferViews: {
    byteStride?: number;
    extensions?: { EXT_meshopt_compression?: { byteOffset?: number; byteLength: number; byteStride: number; count: number; mode: string; filter?: string } };
  }[];
};

const ARRAYS: Record<number, { new (b: ArrayBuffer, o: number, n: number): ArrayLike<number> }> = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
};
const MAX: Record<number, number> = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3 };

/* The decoder is its own small chunk; it is fetched alongside the GLB
   rather than after it (loadHelmet). */
async function meshopt() {
  const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
  await MeshoptDecoder.ready;
  return MeshoptDecoder;
}

function readGlb(buffer: ArrayBuffer, MeshoptDecoder: Awaited<ReturnType<typeof meshopt>>): Group {
  const dv = new DataView(buffer);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("helmet: not a GLB");
  const jsonLength = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength))) as Gltf;
  const binStart = 20 + jsonLength + 8;
  const views = json.bufferViews.map((v) => {
    const m = v.extensions?.EXT_meshopt_compression;
    if (!m) throw new Error("helmet: expected meshopt buffer views");
    const out = new Uint8Array(m.count * m.byteStride);
    const src = new Uint8Array(buffer, binStart + (m.byteOffset ?? 0), m.byteLength);
    MeshoptDecoder.decodeGltfBuffer(out, m.count, m.byteStride, src, m.mode, m.filter ?? "NONE");
    return { data: out, stride: m.byteStride };
  });
  /* An accessor as floats (denormalised), tightly packed. */
  const read = (index: number) => {
    const a = json.accessors[index];
    const { data, stride } = views[a.bufferView];
    const Arr = ARRAYS[a.componentType];
    const size = SIZE[a.type];
    const bytes = Arr === Int8Array || Arr === Uint8Array ? 1 : 2;
    const src = new Arr(data.buffer, data.byteOffset, data.byteLength / bytes);
    const step = stride / bytes;
    const first = (a.byteOffset ?? 0) / bytes;
    const scale = a.normalized ? 1 / MAX[a.componentType] : 1;
    const out = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < size; k++) out[i * size + k] = Math.max(-1, src[first + i * (a.type === "SCALAR" ? 1 : step) + k] * scale);
    return out;
  };
  const group = new Group();
  for (const node of json.nodes) {
    const prim = json.meshes[node.mesh].primitives[0];
    const pos = read(prim.attributes.POSITION);
    const t = node.translation ?? [0, 0, 0];
    const sc = node.scale?.[0] ?? 1;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = pos[i] * sc + t[0];
      pos[i + 1] = pos[i + 1] * sc + t[1];
      pos[i + 2] = pos[i + 2] * sc + t[2];
    }
    const idx = json.accessors[prim.indices];
    const iv = views[idx.bufferView];
    const indices = new Uint16Array(iv.data.buffer, iv.data.byteOffset + (idx.byteOffset ?? 0), idx.count);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(pos, 3));
    geometry.setAttribute("normal", new BufferAttribute(read(prim.attributes.NORMAL), 3));
    geometry.setIndex(new BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    const mesh = new Mesh(geometry);
    mesh.name = node.name;
    group.add(mesh);
  }
  return group;
}

/* The model is a scan of a real helmet: its surface carries the scan's
   grain, the ghost of that helmet's lettering, and stepped vents that broke
   the paint's edges and the gloss into flecks. So the shell is eased onto
   its own smooth form: how far the surface sits from the middle, in every
   direction, averaged over a few degrees. The same field gives both meshes
   their positions and normals, so they stay one skin. The bottom edge is
   left as it was, and the fit over the head does not change. */
const FIELD = { cell: 2, t: 180, f: 90, blur: 4 } as const;
const RAD = Math.PI / 180;

function ease(group: Group) {
  const { cell, t: T, f: F, blur } = FIELD;
  const [cx, cy, cz] = HELMET_PAINT.middle;
  let sum = new Float32Array(T * F);
  let count = new Float32Array(T * F);
  const meshes = group.children as Mesh<BufferGeometry>[];
  for (const { geometry } of meshes) {
    const p = geometry.getAttribute("position").array;
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = [p[i] - cx, p[i + 1] - cy, p[i + 2] - cz];
      const r = Math.hypot(x, y, z);
      const a = Math.min(T - 1, Math.floor((Math.atan2(x, z) / RAD + 180) / cell));
      const b = Math.min(F - 1, Math.floor((Math.asin(y / r) / RAD + 90) / cell));
      sum[b * T + a] += r;
      count[b * T + a] += 1;
    }
  }
  /* A box blur, three times over (nearly a Gaussian), as wide in degrees
     of arc at the crown as at the middle. Both the radii and their counts
     are blurred, so an empty cell takes its neighbours' mean. */
  const pass = (src: Float32Array) => {
    const mid = new Float32Array(T * F);
    const out = new Float32Array(T * F);
    for (let b = 0; b < F; b++) {
      const w = Math.min(T / 2 - 1, Math.round(blur / cell / Math.max(0.03, Math.cos((b * cell + cell / 2 - 90) * RAD))));
      let s = 0;
      for (let k = -w; k <= w; k++) s += src[b * T + ((k + T) % T)];
      for (let a = 0; a < T; a++) {
        mid[b * T + a] = s / (2 * w + 1);
        s += src[b * T + ((a + w + 1) % T)] - src[b * T + ((a - w + T) % T)];
      }
    }
    const h = Math.round(blur / cell);
    for (let b = 0; b < F; b++)
      for (let a = 0; a < T; a++) {
        let s = 0;
        for (let k = -h; k <= h; k++) s += mid[Math.max(0, Math.min(F - 1, b + k)) * T + a];
        out[b * T + a] = s / (2 * h + 1);
      }
    return out;
  };
  for (let n = 0; n < 3; n++) [sum, count] = [pass(sum), pass(count)];
  const field = sum.map((v, i) => v / (count[i] || 1));
  /* The field in the direction (x, y, z), between cells. */
  const reach = (x: number, y: number, z: number) => {
    const l = Math.hypot(x, y, z);
    const a = (Math.atan2(x, z) / RAD + 180) / cell - 0.5;
    const b = Math.max(0, Math.min(F - 1.001, (Math.asin(y / l) / RAD + 90) / cell - 0.5));
    const a0 = Math.floor(a);
    const b0 = Math.floor(b);
    const at = (q: number, w: number) => field[w * T + ((q + T) % T)];
    const [u, v] = [a - a0, b - b0];
    return (at(a0, b0) * (1 - u) + at(a0 + 1, b0) * u) * (1 - v) + (at(a0, b0 + 1) * (1 - u) + at(a0 + 1, b0 + 1) * u) * v;
  };
  const E = 0.06;
  for (const { geometry } of meshes) {
    const p = geometry.getAttribute("position").array as Float32Array;
    const n = geometry.getAttribute("normal").array as Float32Array;
    for (let i = 0; i < p.length; i += 3) {
      let [x, y, z] = [p[i] - cx, p[i + 1] - cy, p[i + 2] - cz];
      const l = Math.hypot(x, y, z);
      /* 0 at the rubber round the bottom edge, 1 above it. */
      const hem = (p[i + 1] - 0.21 * (0.45 - p[i + 2]) - 0.02) / 0.1;
      const w = Math.max(0, Math.min(1, hem));
      if (!w) continue;
      x /= l;
      y /= l;
      z /= l;
      /* Two directions across the surface, and the field a step along each. */
      const q = Math.hypot(x, z) || 1;
      const [ax, az] = [z / q, -x / q];
      const [bx, by, bz] = [y * az, z * ax - x * az, -y * ax];
      const spot = (s: number, t: number) => {
        const d = [x + ax * s + bx * t, y + by * t, z + az * s + bz * t];
        const r = reach(d[0], d[1], d[2]) / Math.hypot(d[0], d[1], d[2]);
        return [d[0] * r, d[1] * r, d[2] * r];
      };
      const [e, g, c, d] = [spot(E, 0), spot(-E, 0), spot(0, E), spot(0, -E)];
      const s = [e[0] - g[0], e[1] - g[1], e[2] - g[2]];
      const t = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      const m = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      const k = (Math.sign(m[0] * x + m[1] * y + m[2] * z) * w) / Math.hypot(m[0], m[1], m[2]);
      for (let o = 0; o < 3; o++) n[i + o] = n[i + o] * (1 - w) + m[o] * k;
      const r = l + (reach(x, y, z) - l) * w;
      p[i] = cx + x * r;
      p[i + 1] = cy + y * r;
      p[i + 2] = cz + z * r;
    }
    geometry.computeBoundingSphere();
  }
}

export function loadHelmet(onProgress?: (f: number) => void): Promise<HelmetAsset> {
  asset ??= (async () => {
    const [buffer, livery, decoder] = await Promise.all([
      fetchWithProgress(HELMET_URL, (f) => onProgress?.(f)),
      paintLivery(HOME_LIVERY, HOME_DETAIL),
      meshopt(),
    ]);
    const model = readGlb(buffer, decoder);
    const t0 = performance.now();
    ease(model);
    console.error("ease ms", performance.now() - t0);
    return { model, livery };
  })();
  asset.catch(() => {
    asset = null;
  });
  return asset;
}
