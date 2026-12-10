"use client";

import { BufferAttribute, BufferGeometry, Group, Mesh, RepeatWrapping, SRGBColorSpace, Texture } from "three";
import { fetchWithProgress } from "@/lib/shell/assets";
import type { HelmetLivery } from "./celMaterial";
import { decode } from "./frames";
import { ease, formOf, stitch, unfold } from "./helmetForm";
import { HOME } from "./liveryChart";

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

export type HelmetAsset = { model: Group; livery: HelmetLivery };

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

/* The scan's lumps eased out, and the visor stitched in (helmetForm.ts).
   The file's order: the shell, then the visor. */
function smooth(group: Group) {
  const meshes = group.children as Mesh<BufferGeometry>[];
  const get = (m: Mesh<BufferGeometry>, name: string) => m.geometry.getAttribute(name).array as Float32Array;
  const places = meshes.map((m) => get(m, "position"));
  const reach = formOf(places);
  stitch(places[0], places[1]);
  for (const m of meshes) {
    ease(get(m, "position"), get(m, "normal"), reach);
    unfold(get(m, "position"), m.geometry.index!.array);
    m.geometry.computeBoundingSphere();
  }
}

/** The home livery's two baked pictures, as textures. */
async function homeLivery(): Promise<HelmetLivery> {
  const [wall, cap] = await Promise.all(
    [HOME.wall, HOME.cap].map(async (src) => {
      const t = new Texture(await decode(src, true));
      t.colorSpace = SRGBColorSpace;
      t.wrapS = RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    }),
  );
  return { wall, cap, paint: HOME.paint };
}

/** Run once; a failure is forgotten, so a retry starts again. */
function once<T, A extends unknown[]>(run: (...a: A) => Promise<T>) {
  let done: Promise<T> | null = null;
  return (...a: A) =>
    (done ??= run(...a).catch((e: unknown) => {
      done = null;
      throw e;
    }));
}

/** The helmet's shape alone: all a project's helmet needs. */
export const loadModel = once(async (onProgress?: (f: number) => void) => {
  const [buffer, decoder] = await Promise.all([fetchWithProgress(HELMET_URL, (f) => onProgress?.(f)), meshopt()]);
  const model = readGlb(buffer, decoder);
  smooth(model);
  return model;
});

/** The home helmet: the shape and its livery. */
export const loadHelmet = once(async (onProgress?: (f: number) => void): Promise<HelmetAsset> => {
  const [model, livery] = await Promise.all([loadModel(onProgress), homeLivery()]);
  return { model, livery };
});
