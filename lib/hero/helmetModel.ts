"use client";

import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, type Object3D, SRGBColorSpace } from "three";
import { helmetSvg } from "@/lib/livery";
import type { Project } from "@/lib/projects";
import { fetchWithProgress } from "@/lib/shell/assets";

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

const BRAND: LiveryProject = { slug: "s78", title: "The #78 helmet", livery: { seed: "s78-brand", palette: 0 } };

/** What a livery is drawn from: any project, or the brand helmet. */
export type LiveryProject = Pick<Project, "slug" | "title" | "livery">;

export type HelmetAsset = { model: Object3D; livery: { right: CanvasTexture; left: CanvasTexture } };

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

async function readGlb(buffer: ArrayBuffer): Promise<Group> {
  const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
  await MeshoptDecoder.ready;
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

/* The brand livery as a side view (lib/livery.ts, facing right), without
   its clip and its drawn visor: the shader draws the visor.
   - left: the livery as drawn. Seen from the helmet's left (−X) the front
     is on the viewer's right, as in the SVG.
   - right: seen from +X the front is on the viewer's left, so the livery is
     mirrored, and the "78" is then drawn again the right way round at the
     mirrored spot, so it reads correctly from both sides. */
const GLYPH = /<g fill="none" stroke="[^"]*" stroke-width="12"[^>]*>.*?<\/g>/;
const GLYPH_X = [84, 194] as const; // the "78" in the 400-wide side view

const svgImage = async (svg: string) => {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
};

async function liveryTextures(project: LiveryProject = BRAND, nudge = 0) {
  const full = helmetSvg(project, `${project.slug}-3d`, true)
    .replace(/ clip-path="url\([^)]*\)"/, "")
    .replace(/<path d="[^"]*" fill="#080808"\/>/, "");
  const glyph = full.match(GLYPH)?.[0] ?? "";
  const open = full.slice(0, full.indexOf(">") + 1);
  const shift = 400 - GLYPH_X[1] - GLYPH_X[0];
  const bare = full.replace(GLYPH, "");
  const [plain, blank, mark] = await Promise.all([
    svgImage(nudge ? bare.replace("</svg>", `<g transform="translate(${nudge} 0)">${glyph}</g></svg>`) : full),
    svgImage(bare),
    svgImage(`${open}<g transform="translate(${shift - nudge} 0)">${glyph}</g></svg>`),
  ]);
  const canvas = () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 870;
    /* CPU-backed: three uploads it with texImage2D, with no GPU-canvas blit
       (Chromium logged a blit feedback-loop error on the GPU path). */
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("helmet livery: no 2D context");
    return { c, ctx };
  };
  const texture = (c: HTMLCanvasElement) => {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  };
  const left = canvas();
  left.ctx.drawImage(plain, 0, 0, left.c.width, left.c.height);
  const right = canvas();
  right.ctx.save();
  right.ctx.translate(right.c.width, 0);
  right.ctx.scale(-1, 1);
  right.ctx.drawImage(blank, 0, 0, right.c.width, right.c.height);
  right.ctx.restore();
  right.ctx.drawImage(mark, 0, 0, right.c.width, right.c.height);
  return { right: texture(right.c), left: texture(left.c) };
}

/** One project's livery as the two side textures, drawn the same way as the
    brand helmet's (the site's helmet always wears the brand livery; this
    is for the offline renders in scripts/render-helmets.ts). `nudge` moves
    the "78" toward the visor, in side-view units, on both cheeks: in a
    three-quarter view the back of the cheek turns away and the shader
    fades the livery there, which would eat the start of the "7". */
export function liveryTexturesFor(project: LiveryProject, nudge = 0) {
  return liveryTextures(project, nudge);
}

export function loadHelmet(onProgress?: (f: number) => void): Promise<HelmetAsset> {
  asset ??= (async () => {
    const [buffer, livery] = await Promise.all([fetchWithProgress(HELMET_URL, (f) => onProgress?.(f)), liveryTextures()]);
    return { model: await readGlb(buffer), livery };
  })();
  asset.catch(() => {
    asset = null;
  });
  return asset;
}
