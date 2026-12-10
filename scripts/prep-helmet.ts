/* Helmet base prep (PROMPT.md §13 "Helmet base", §15 budgets):
     npx tsx scripts/prep-helmet.ts [--views <dir>]   (--views: PNG of the visor split)

   Source: .cache/helmet-src/source.glb, "Hight detail racing helm" by
   radityoarifn (CC BY 4.0), downloaded from Sketchfab
   (uid dfa7143333504ec094965276b46e12f4). git-ignored; never committed.

   Outputs:
   - public/models/helmet.glb            meshopt-compressed, committed
   - .cache/helmet-src/helmet-plain.glb  same scene, uncompressed, for inspection
   - .cache/helmet-src/report.json       the stats printed below

   Steps:
   1. inspect the source: meshes, triangles, materials, textures, UV overlap
      (UV triangles rasterised into a 512² grid), bounds.
   2. bake node transforms into the vertices (Sketchfab's root already turns
      the FBX's Z-up into Y-up), then turn the helmet so it faces +Z (the
      source faces +X).
   3. the source is one mesh with the visor painted into the base-colour
      texture, not modelled apart. Split it: grow a region from the front of
      the visor over light, low-saturation texels (the painted visor), close
      small holes, and move those triangles into their own `visor` mesh.
      The cut follows the existing triangle edges, so it is as fine as the
      mesh (no new vertices).
   4. drop every texture and the second UV set; keep TEXCOORD_0 and normals.
      Two flat materials, `shell` and `visor` (the site swaps in its own
      MeshToonMaterial).
   5. +Y up, facing +Z, 1 unit tall. The source has no liner: the neck
      opening is closed by one cap that slopes from the nape down to the chin
      bar. Origin: x/z at the centre of that cap, y = 0 at the lowest point
      (the chin bar), so the helmet rests on y = 0.
   6. weld, simplify only above 50k triangles, meshopt-compress, write. */
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  clearNodeTransform,
  compactPrimitive,
  flatten,
  getBounds,
  meshopt,
  prune,
  simplify,
  transformMesh,
  weld,
} from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp, { type OverlayOptions } from 'sharp';

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '.cache/helmet-src/source.glb');
const PLAIN = path.join(ROOT, '.cache/helmet-src/helmet-plain.glb');
const REPORT = path.join(ROOT, '.cache/helmet-src/report.json');
const OUT = path.join(ROOT, 'public/models/helmet.glb');
const MAX_TRIS = 50_000;
/** The source faces +X once Sketchfab's root is applied: turn -90° about Y. */
const FACE_PLUS_Z = -Math.PI / 2;

type V3 = [number, number, number];
const triCount = (p: Primitive) => (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3;

/** Share of covered cells hit by more than one UV triangle (512² grid). */
function uvOverlap(p: Primitive, set: string) {
  const uv = p.getAttribute(set);
  const I = p.getIndices()?.getArray();
  if (!uv || !I) return null;
  const G = 512;
  const grid = new Uint16Array(G * G);
  const t = [0, 0];
  let outside = 0;
  const P: number[][] = [[], [], []];
  for (let i = 0; i < I.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      uv.getElement(I[i + k], t);
      if (t[0] < 0 || t[0] > 1 || t[1] < 0 || t[1] > 1) outside++;
      P[k] = [t[0] * G, t[1] * G];
    }
    const e = (a: number[], b: number[], x: number, y: number) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const area = e(P[0], P[1], P[2][0], P[2][1]);
    if (Math.abs(area) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])));
    const x1 = Math.min(G - 1, Math.floor(Math.max(P[0][0], P[1][0], P[2][0])));
    const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])));
    const y1 = Math.min(G - 1, Math.floor(Math.max(P[0][1], P[1][1], P[2][1])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const w0 = e(P[1], P[2], x + 0.5, y + 0.5) / area;
        const w1 = e(P[2], P[0], x + 0.5, y + 0.5) / area;
        const w2 = e(P[0], P[1], x + 0.5, y + 0.5) / area;
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) grid[y * G + x]++;
      }
  }
  let covered = 0;
  let overlapping = 0;
  for (const g of grid) {
    if (g) covered++;
    if (g > 1) overlapping++;
  }
  return { covered, overlapping, overlapPct: +((100 * overlapping) / Math.max(1, covered)).toFixed(2), coordsOutside01: outside };
}

function inspect(doc: Document) {
  const root = doc.getRoot();
  return {
    meshes: root.listMeshes().map((m) => ({
      name: m.getName(),
      primitives: m.listPrimitives().map((p) => ({
        triangles: triCount(p),
        vertices: p.getAttribute('POSITION')!.getCount(),
        attributes: p.listSemantics(),
        material: p.getMaterial()?.getName(),
        uv: Object.fromEntries(p.listSemantics().filter((s) => s.startsWith('TEXCOORD')).map((s) => [s, uvOverlap(p, s)])),
      })),
    })),
    materials: root.listMaterials().map((m) => m.getName()),
    textures: root.listTextures().map((t) => ({ mime: t.getMimeType(), size: t.getSize(), bytes: t.getImage()?.byteLength })),
    bounds: getBounds(root.listScenes()[0]),
  };
}

async function main() {
  const viewsAt = process.argv.indexOf('--views');
  const viewsDir = viewsAt > 0 ? process.argv[viewsAt + 1] : null;
  if (!fs.existsSync(SRC)) throw new Error(`missing ${SRC}: download the Sketchfab model first (see CREDITS.md)`);
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(SRC);
  doc.setLogger({ debug() {}, info() {}, warn: console.warn, error: console.error } as never);
  const root = doc.getRoot();
  const asset = root.getAsset() as { extras?: Record<string, string> };
  const raw = { asset: asset.extras ?? {}, ...inspect(doc) };
  console.log('raw:', JSON.stringify(raw, null, 1));

  // 1–2. bake transforms, face +Z.
  await doc.transform(flatten());
  for (const n of root.listNodes()) if (n.getMesh()) clearNodeTransform(n);
  const c = Math.cos(FACE_PLUS_Z);
  const s = Math.sin(FACE_PLUS_Z);
  // column-major rotation about Y
  for (const m of root.listMeshes()) transformMesh(m, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  await doc.transform(weld());

  const mesh = root.listMeshes()[0];
  const prim = mesh.listPrimitives()[0];
  const pos = prim.getAttribute('POSITION')!;
  const uv = prim.getAttribute('TEXCOORD_0')!;
  const I = prim.getIndices()!.getArray()!;
  const T = I.length / 3;

  // 3. visor split. Colour per triangle from the base-colour texture.
  const tex = prim.getMaterial()!.getBaseColorTexture()!;
  const img = await sharp(Buffer.from(tex.getImage()!)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = img.info.width;
  const H = img.info.height;
  const texel = (u: number, v: number) => {
    const x = Math.min(W - 1, Math.max(0, Math.floor((u - Math.floor(u)) * W)));
    const y = Math.min(H - 1, Math.max(0, Math.floor((v - Math.floor(v)) * H)));
    const o = (y * W + x) * 3;
    return [img.data[o], img.data[o + 1], img.data[o + 2]];
  };
  const centroid: V3[] = [];
  const colour: number[][] = [];
  const v: V3 = [0, 0, 0];
  const t = [0, 0];
  for (let f = 0; f < T; f++) {
    const cen: V3 = [0, 0, 0];
    const uvc = [0, 0];
    for (let k = 0; k < 3; k++) {
      pos.getElement(I[f * 3 + k], v);
      uv.getElement(I[f * 3 + k], t);
      for (let a = 0; a < 3; a++) cen[a] += v[a] / 3;
      uvc[0] += t[0] / 3;
      uvc[1] += t[1] / 3;
    }
    centroid.push(cen);
    colour.push(texel(uvc[0], uvc[1]));
  }
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const sat = (c: number[]) => Math.max(...c) - Math.min(...c);
  const isVisorTexel = (c: number[]) => luma(c) > VISOR_LUMA && sat(c) < 40;

  // adjacency over shared position-welded edges
  const pkey = new Map<string, number>();
  const pid = new Int32Array(pos.getCount());
  for (let i = 0; i < pos.getCount(); i++) {
    pos.getElement(i, v);
    const k = v.map((x) => Math.round(x * 1e5)).join(',');
    let id = pkey.get(k);
    if (id === undefined) pkey.set(k, (id = pkey.size));
    pid[i] = id;
  }
  const edgeFaces = new Map<number, number[]>();
  const N = pkey.size;
  for (let f = 0; f < T; f++)
    for (let k = 0; k < 3; k++) {
      const a = pid[I[f * 3 + k]];
      const b = pid[I[f * 3 + ((k + 1) % 3)]];
      const key = Math.min(a, b) * N + Math.max(a, b);
      const list = edgeFaces.get(key);
      if (list) list.push(f);
      else edgeFaces.set(key, [f]);
    }
  const nbrs: number[][] = Array.from({ length: T }, () => []);
  let boundaryEdges = 0;
  for (const fs_ of edgeFaces.values()) {
    if (fs_.length === 1) boundaryEdges++;
    for (const a of fs_) for (const b of fs_) if (a !== b) nbrs[a].push(b);
  }

  // seed: the front-most light triangle at visor height on the outer surface
  const b0 = getBounds(doc.getRoot().listScenes()[0]);
  const h0 = b0.max[1] - b0.min[1];
  let seed = -1;
  for (let f = 0; f < T; f++) {
    const y = (centroid[f][1] - b0.min[1]) / h0;
    if (y < 0.45 || y > 0.65 || Math.abs(centroid[f][0]) > 0.05 * h0 || !isVisorTexel(colour[f])) continue;
    if (seed < 0 || centroid[f][2] > centroid[seed][2]) seed = f;
  }
  if (seed < 0) throw new Error('no visor seed found');
  const inVisor = new Uint8Array(T);
  const queue = [seed];
  inVisor[seed] = 1;
  while (queue.length) {
    const f = queue.pop()!;
    for (const g of nbrs[f])
      if (!inVisor[g] && isVisorTexel(colour[g]) && centroid[g][2] > VISOR_MIN_Z * h0) {
        inVisor[g] = 1;
        queue.push(g);
      }
  }
  // close pin-holes and drop whiskers: majority vote over neighbours, a few passes
  for (let pass = 0; pass < 3; pass++) {
    const next = inVisor.slice();
    for (let f = 0; f < T; f++) {
      const n = nbrs[f].length;
      if (!n) continue;
      const k = nbrs[f].reduce((acc, g) => acc + inVisor[g], 0);
      if (!inVisor[f] && k >= 2 && centroid[f][2] > VISOR_MIN_Z * h0) next[f] = 1;
      if (inVisor[f] && k <= 1) next[f] = 0;
    }
    inVisor.set(next);
  }
  const visorTris = inVisor.reduce((a, b) => a + b, 0);
  console.log(`visor split: seed ${seed}, ${visorTris} of ${T} triangles; boundary edges ${boundaryEdges}`);

  if (viewsDir) await renderViews(viewsDir, pos, I, inVisor, colour);

  // split into two primitives that share nothing (compactPrimitive copies the used vertices)
  const parts = { shell: [] as number[], visor: [] as number[] };
  for (let f = 0; f < T; f++) (inVisor[f] ? parts.visor : parts.shell).push(I[f * 3], I[f * 3 + 1], I[f * 3 + 2]);
  const buffer = root.listBuffers()[0];
  const scene = root.listScenes()[0];
  for (const n of root.listNodes()) n.dispose();

  // 4. flat materials, no textures, one UV set
  const mats = {
    shell: doc.createMaterial('shell').setBaseColorFactor([0.1, 0.1, 0.11, 1]).setMetallicFactor(0).setRoughnessFactor(1),
    visor: doc.createMaterial('visor').setBaseColorFactor([0.02, 0.02, 0.03, 1]).setMetallicFactor(0).setRoughnessFactor(0.3),
  };
  const meshes: Record<string, import('@gltf-transform/core').Mesh> = {};
  for (const name of ['shell', 'visor'] as const) {
    const p = prim.clone().setMaterial(mats[name]).setAttribute('TEXCOORD_1', null);
    p.setIndices(doc.createAccessor(`${name}_indices`).setType('SCALAR').setArray(new Uint32Array(parts[name])).setBuffer(buffer));
    compactPrimitive(p);
    meshes[name] = doc.createMesh(name).addPrimitive(p);
    scene.addChild(doc.createNode(name).setMesh(meshes[name]));
  }
  mesh.dispose();
  await doc.transform(prune({ keepAttributes: true }));

  // 5. origin at the bottom centre of the neck opening, 1 unit tall. The source
  // has no liner: the neck opening is closed by one sloping cap surface that
  // runs from the nape down to the chin bar. The cap = the shell triangles in
  // the lower 45% whose (vertex-averaged) normals point down (n.y < -0.6).
  // Origin x/z = the centre of the cap's extent; y = 0 is the helmet's lowest
  // point (the chin bar's lower edge), so the helmet rests on y = 0.
  const b = getBounds(scene);
  const height = b.max[1] - b.min[1];
  const shellPrim = meshes.shell.listPrimitives()[0];
  const sp = shellPrim.getAttribute('POSITION')!;
  const sn = shellPrim.getAttribute('NORMAL')!;
  const SI = shellPrim.getIndices()!.getArray()!;
  const nrm: V3 = [0, 0, 0];
  const cap: V3[] = [];
  for (let f = 0; f < SI.length / 3; f++) {
    let ny = 0;
    let cy = 0;
    for (let q = 0; q < 3; q++) {
      sn.getElement(SI[f * 3 + q], nrm);
      sp.getElement(SI[f * 3 + q], v);
      ny += nrm[1] / 3;
      cy += v[1] / 3;
    }
    if (ny > -0.6 || cy > b.min[1] + 0.45 * height) continue;
    for (let q = 0; q < 3; q++) cap.push(sp.getElement(SI[f * 3 + q], [0, 0, 0]) as V3);
  }
  const ext = (a: number) => [Math.min(...cap.map((p) => p[a])), Math.max(...cap.map((p) => p[a]))];
  const [bx, by, bz] = [ext(0), ext(1), ext(2)];
  const o: V3 = [(bx[0] + bx[1]) / 2, b.min[1], (bz[0] + bz[1]) / 2];
  // least-squares slope of the cap front to back: y = a + s·z
  const mz = cap.reduce((acc, p) => acc + p[2], 0) / cap.length;
  const my = cap.reduce((acc, p) => acc + p[1], 0) / cap.length;
  const slope = cap.reduce((acc, p) => acc + (p[2] - mz) * (p[1] - my), 0) / cap.reduce((acc, p) => acc + (p[2] - mz) ** 2, 0);
  const n4 = (x: number) => +x.toFixed(4);
  const opening = {
    width: n4((bx[1] - bx[0]) / height),
    depth: n4((bz[1] - bz[0]) / height),
    centreY: n4((my + slope * ((bz[0] + bz[1]) / 2 - mz) - b.min[1]) / height),
    frontY: n4((by[0] - b.min[1]) / height),
    backY: n4((by[1] - b.min[1]) / height),
    tiltDeg: n4((Math.atan(-slope) * 180) / Math.PI),
  };
  const k = 1 / height;
  for (const m of Object.values(meshes))
    transformMesh(m, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, -o[0] * k, -o[1] * k, -o[2] * k, 1]);

  // 6. weld, simplify if needed, write
  await doc.transform(weld());
  const tris = () => Object.values(meshes).reduce((n, m) => n + triCount(m.listPrimitives()[0]), 0);
  if (tris() > MAX_TRIS) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: MAX_TRIS / tris(), error: 0.001 }));
  root.getAsset().extras = {
    ...asset.extras,
    modified:
      'Prepared for srinidevops.com by scripts/prep-helmet.ts: textures and second UV set removed, visor split into its own mesh from the painted texture, re-oriented (+Y up, facing +Z), origin at the neck ring, scaled to 1 unit tall, welded, meshopt-compressed.',
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await io.write(PLAIN, doc);
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await io.write(OUT, doc);

  // measure on the plain copy (no quantisation)
  const check = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(PLAIN);
  const node = (n: string) => check.getRoot().listNodes().find((x) => x.getName() === n)!;
  const fb = getBounds(check.getRoot().listScenes()[0]);
  const vb = getBounds(node('visor'));
  const r3 = (a: number[]) => a.map((x) => +x.toFixed(4));
  const final = {
    file: path.relative(ROOT, OUT).replaceAll('\\', '/'),
    bytes: fs.statSync(OUT).size,
    plainBytes: fs.statSync(PLAIN).size,
    triangles: { shell: triCount(node('shell').getMesh()!.listPrimitives()[0]), visor: triCount(node('visor').getMesh()!.listPrimitives()[0]) },
    bounds: { min: r3(fb.min), max: r3(fb.max) },
    size: { width: +(fb.max[0] - fb.min[0]).toFixed(4), height: +(fb.max[1] - fb.min[1]).toFixed(4), depth: +(fb.max[2] - fb.min[2]).toFixed(4) },
    visor: { min: r3(vb.min), max: r3(vb.max), centre: r3(vb.min.map((x, i) => (x + vb.max[i]) / 2)) },
    neckOpening: opening,
    sourceUnitsPerHeight: +height.toFixed(4),
  };
  console.log('final:', JSON.stringify(final, null, 1));
  fs.writeFileSync(REPORT, JSON.stringify({ raw, visorSplit: { triangles: visorTris, boundaryEdges }, final }, null, 2));
}

const VISOR_LUMA = 150;
/** visor triangles sit in front of this z, in helmet heights */
const VISOR_MIN_Z = -0.05;

async function renderViews(dir: string, pos: import('@gltf-transform/core').Accessor, I: ArrayLike<number>, mask: Uint8Array, colour: number[][]) {
  fs.mkdirSync(dir, { recursive: true });
  const S = 500;
  const v = [0, 0, 0];
  // [name, screen-x axis/sign, screen-y axis/sign, depth axis/sign]
  const views: [string, number, number, number, number, number, number][] = [
    ['front', 0, 1, 1, -1, 2, 1],
    ['side', 2, -1, 1, -1, 0, 1],
    ['quarter', 0, 1, 1, -1, 2, 1],
    ['bottom', 0, 1, 2, 1, 1, -1],
  ];
  const tiles: OverlayOptions[] = [];
  for (const [vi, [name, ax, sx, ay, sy, az, sz]] of views.entries()) {
    const buf = Buffer.alloc(S * S * 3, 16);
    const zb = new Float32Array(S * S).fill(-1e9);
    const P: number[][] = [[], [], []];
    for (let f = 0; f < I.length / 3; f++) {
      for (let k = 0; k < 3; k++) {
        pos.getElement(I[f * 3 + k], v);
        let [x, y, z] = v;
        if (name === 'quarter') {
          const a = Math.PI / 4;
          [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
        }
        const w = [x, y, z];
        P[k] = [(w[ax] * sx + 0.6) / 1.2 * S, (w[ay] * sy + 0.6) / 1.2 * S, w[az] * sz];
      }
      const col = mask[f] ? [240, 70, 60] : colour[f].map((c) => c * 0.8);
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])));
      const x1 = Math.min(S - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])));
      const y1 = Math.min(S - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const e = (a: number[], b: number[]) => (b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0]);
          const w0 = e(P[1], P[2]) / area;
          const w1 = e(P[2], P[0]) / area;
          const w2 = e(P[0], P[1]) / area;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2];
          const o = y * S + x;
          if (z > zb[o]) {
            zb[o] = z;
            buf[o * 3] = col[0];
            buf[o * 3 + 1] = col[1];
            buf[o * 3 + 2] = col[2];
          }
        }
    }
    tiles.push({ input: await sharp(buf, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer(), left: vi * S, top: 0 });
  }
  await sharp({ create: { width: S * views.length, height: S, channels: 3, background: '#000' } })
    .composite(tiles)
    .png()
    .toFile(path.join(dir, 'visor-split.png'));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
