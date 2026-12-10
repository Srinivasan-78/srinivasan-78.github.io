/* The helmet interior: the footer's last frame (PROMPT.md §10 section 10),
   the view from inside the #78 helmet looking out through the visor, with
   the contact content seen through the opening like a HUD.

   Plain three.js, no React: components/gl/HelmetInterior.tsx wraps it and
   HeadRig places it over #visor-anchor with placeInterior().

   Units. The group is built in helmet units, the same as the model from
   lib/hero/helmetModel.ts: 1 tall, origin at the chin bottom, +Y up, the
   visor facing +Z. The group itself is turned half a turn about Y, so the
   visor faces −Z, away from the site camera (Stage: fov 30, at z 10,
   looking −Z), and the camera looks out through it.

   What is drawn:
   - the shell's inside (BackSide), dark graphite cel, cut away in front of
     the visor plane (INTERIOR_VIEW.visorZ) so the front is open;
   - the faceplate: the inside of the chin bar and brow, a flat panel in
     the visor plane with the visor opening as its hole;
   - the visor rim: a rounded ring around the opening, its outer edge
     inked with celOutline (on its own uniform, interiorInk) and the
     opening's edge with a flat INK ring in the visor plane;
   - padding: a brow pad and two cheek pads, cel-shaded.
   The opening itself is empty: nothing is drawn there, so the DOM footer
   shows through the transparent canvas.

   The fit is a one-view illusion, not a real eye: placeInterior() scales
   the helmet so the opening, in the visor plane at world z 0 (where
   HeadRig's px → world `unit` holds), covers the anchor box exactly
   (x and y scale separately, so the opening takes the box's aspect), and
   gives depth the mean of the two (true proportions; never deeper than
   would put the camera past INTERIOR_VIEW.eye). The shell's inside is cut
   away wherever it would cover the opening as seen from the camera, and
   the faceplate is wider than the frustum, so the whole canvas is helmet
   edge to edge except the opening. */
import {
  BackSide,
  CapsuleGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  type Object3D,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { celOutline, HELMET_PAINT, INK, LINE, toonRamp } from "./celMaterial";
import type { HelmetAsset } from "./helmetModel";

/** Interior tones, darkest to lightest, so each part reads as its own
    plane (they sat within a few levels of each other and read as mud):
    the faceplate (graphite deep), the shell's inside, the padding, and the
    visor rim, the nearest and lightest part around the opening. */
export const INTERIOR_TONES = { deep: "#0F0F10", graphite: "#18181a", pad: "#2a2a2e", lift: "#3c3c41" } as const;

/** Where the view sits, helmet units (visor faces +Z).
    - eye: the nominal eye; the camera never goes deeper than this (at
      typical sizes it sits just behind the shell, which looks the same
      from here: the back wall faces away and is culled).
    - visorZ: the visor plane: the opening's rim and the faceplate sit
      here; the shell in front of it is cut away.
    - opening: the opening's centre, half-size and superellipse power
      (HELMET_PAINT's visor shape).
    - angle: the opening's angular half-size, radians, seen from the eye
      in an undistorted helmet. Informational: the real on-screen size is
      whatever box placeInterior() is given. */
const V = HELMET_PAINT.visor;
const EYE = { x: 0, y: 0.5, z: -0.05 };
const VISOR_Z = 0.36;
/** Depth stretch: helmet z → world, as a multiple of the mean x/y scale. */
const DEPTH = 1;
export const INTERIOR_VIEW = {
  eye: EYE,
  lookAt: "+Z",
  visorZ: VISOR_Z,
  opening: { x: V.x, y: V.y, rx: V.rx, ry: V.ry, power: V.power },
  angle: {
    x: Math.atan(V.rx / (VISOR_Z - EYE.z)),
    y: Math.atan(V.ry / (VISOR_Z - EYE.z)),
  },
} as const;

/* ------------------------------------------------------------- shapes */

/** The superellipse |x/rx|^p + |y/ry|^p = 1 as a closed point loop. */
function superellipse(rx: number, ry: number, power: number, steps = 96) {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    pts.push([V.x + rx * Math.sign(c) * Math.abs(c) ** (2 / power), V.y + ry * Math.sign(s) * Math.abs(s) ** (2 / power)]);
  }
  return pts;
}

function loop<T extends Path>(into: T, pts: [number, number][], reverse = false) {
  const list = reverse ? [...pts].reverse() : pts;
  into.moveTo(list[0][0], list[0][1]);
  for (const [x, y] of list.slice(1)) into.lineTo(x, y);
  into.closePath();
  return into;
}

const RIM = { width: 0.034, depth: 0.014, bevel: 0.01 };
/** The opening's ink line, helmet units: about 3 px on a 1440 × 900 fit;
    it scales with the anchor box. */
const INK_W = 0.003;
/** The opening's edge: a light hairline, the one crisp edge in the view. */
const EDGE = "#5a5a5e";

/* ---------------------------------------------------------- materials */

function cel(colour: string, side: typeof BackSide | typeof DoubleSide | undefined = undefined) {
  const m = new MeshToonMaterial({ color: new Color(colour), gradientMap: toonRamp() });
  if (side !== undefined) m.side = side;
  return m;
}

/** The shell's inside: BackSide, and every fragment in front of the visor
    plane discarded, so the closed mesh opens at the front. `position` is
    in helmet units (helmetModel bakes it in; celHelmet relies on the same). */
const f = (n: number) => n.toFixed(4);
function shellInside() {
  const m = cel(INTERIOR_TONES.graphite, BackSide);
  m.customProgramCacheKey = () => "s78-interior-shell";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;\nvarying vec3 vEye;")
      /* Light on the smoothed normal (as celDive does): on the scan's
         noisy normals the toon bands broke into grey blotches. */
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        {
          vec3 s78e = (position - vec3(0.0, 0.5, -0.03)) / vec3(0.19, 0.25, 0.3);
          objectNormal = normalize(mix(normalize(objectNormal), normalize(s78e), 0.9));
        }`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvHelm = position;\nvEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHelm;\nvarying vec3 vEye;")
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        {
          if (vHelm.z > ${f(VISOR_Z)}) discard;
          /* Anything between the eye and the visor plane that would cover
             the opening (the shell narrows toward the chin bar). */
          vec3 d = vHelm - vEye;
          if (d.z > 1e-4) {
            vec2 q = vEye.xy + d.xy * ((${f(VISOR_Z)} - vEye.z) / d.z);
            vec2 r = abs(q - vec2(${f(V.x)}, ${f(V.y)})) / vec2(${f(V.rx + RIM.width)}, ${f(V.ry + RIM.width)});
            if (pow(r.x, ${f(V.power)}) + pow(r.y, ${f(V.power)}) < 1.0) discard;
          }
        }`,
      );
  };
  return m;
}

/** The interior's own line width, in helmet units (the outline is pushed
    out before the group's scale). Separate from outlineUniform, which the
    rig sets for the head's helmet at a different scale; HeadRig sets this
    one from placeInterior()'s `ink`. */
export const interiorInk = { value: 0.006 };

/** celOutline on interiorInk, with the plain normal push and no depth
    offset (the smoothing ellipsoid is the shell's, not this mesh's). */
function interiorOutline() {
  const m = celOutline({ smooth: 0, depth: 0, colour: LINE });
  const compile = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.uInk = interiorInk;
  };
  return m;
}

/* ------------------------------------------------------------- build */

/** The interior, in helmet units, turned to face the site camera. Pass the
    loaded helmet (loadHelmet()); only its meshes' geometry is used. */
export function buildInterior(asset: Pick<HelmetAsset, "model">): Group {
  const root = new Group();
  root.name = "helmet-interior";
  /* Half a turn: the visor (+Z) now faces −Z, away from the camera. */
  root.rotation.y = Math.PI;

  const shellMat = shellInside();
  const shell = asset.model.clone(true);
  shell.traverse((o: Object3D) => {
    const mesh = o as Mesh;
    if (mesh.isMesh) mesh.material = shellMat;
  });
  shell.name = "interior-shell";
  root.add(shell);

  /* The faceplate: the chin bar and brow from inside, a flat panel in the
     visor plane with the opening cut out. Far larger than the shell (its
     edge at −0.6 showed as a hard line at the screen sides); the parts
     outside the shell are hidden behind its walls. */
  const plate = new Shape();
  loop(plate, [
    [-3, -3],
    [3, -3],
    [3, 3],
    [-3, 3],
  ]);
  plate.holes.push(loop(new Path(), superellipse(V.rx + RIM.width * 0.8, V.ry + RIM.width * 0.8, V.power), true));
  const faceplate = new Mesh(new ShapeGeometry(plate, 1), cel(INTERIOR_TONES.deep, DoubleSide));
  /* Just behind the rim's back bevel, so the rim always reads in front. */
  faceplate.position.z = VISOR_Z + RIM.bevel + 0.03;
  faceplate.name = "interior-faceplate";
  root.add(faceplate);

  /* The visor rim: a rounded ring, its inner edge exactly the opening. */
  const ring = new Shape();
  loop(ring, superellipse(V.rx + RIM.width, V.ry + RIM.width, V.power));
  ring.holes.push(loop(new Path(), superellipse(V.rx + RIM.bevel, V.ry + RIM.bevel, V.power), true));
  const rimGeo = new ExtrudeGeometry(ring, {
    depth: RIM.depth,
    bevelEnabled: true,
    bevelThickness: RIM.bevel,
    bevelSize: RIM.bevel,
    bevelSegments: 4,
    curveSegments: 1,
  });
  /* The ink hull needs shared, smooth normals or it splits at every edge. */
  rimGeo.deleteAttribute("uv");
  rimGeo.deleteAttribute("normal");
  const rimSmooth = mergeVertices(rimGeo, 1e-5);
  rimSmooth.computeVertexNormals();
  const rim = new Group();
  rim.name = "interior-rim";
  rim.position.z = VISOR_Z - RIM.depth;
  rim.add(new Mesh(rimSmooth, interiorOutline()), new Mesh(rimSmooth, cel(INTERIOR_TONES.lift)));
  /* The ink line on the opening's edge: a flat ring in the visor plane,
     just inside the rim's far lip (rx − INK_W → rx), where the eye sees
     the opening's true edge. The inverted hull inks the rim's outer edge;
     at the opening it falls behind the rim's own bevel from this side, so
     the line that frames the HUD is drawn explicitly. */
  const line = new Shape();
  loop(line, superellipse(V.rx, V.ry, V.power));
  line.holes.push(loop(new Path(), superellipse(V.rx - INK_W, V.ry - INK_W, V.power), true));
  const ink = new Mesh(
    new ShapeGeometry(line, 1),
    new MeshBasicMaterial({ color: new Color(EDGE), side: DoubleSide, toneMapped: false }),
  );
  ink.name = "interior-ink";
  ink.position.z = RIM.depth - 0.0005;
  rim.add(ink);
  root.add(rim);

  /* Padding: soft rounded pads, cel-shaded, between the eye and the visor. */
  const padMat = cel(INTERIOR_TONES.pad);
  const padLine = interiorOutline();
  const pads = new Group();
  pads.name = "interior-padding";
  const brow = new Mesh(new CapsuleGeometry(0.05, 0.5, 6, 16), padMat);
  brow.rotation.z = Math.PI / 2;
  brow.position.set(0, V.y + V.ry + 0.09, VISOR_Z - 0.08);
  brow.scale.set(1, 1, 0.8);
  brow.add(new Mesh(brow.geometry, padLine));
  pads.add(brow);
  for (const side of [-1, 1]) {
    const cheek = new Mesh(new SphereGeometry(0.12, 24, 16), padMat);
    cheek.scale.set(0.7, 1.15, 1.4);
    cheek.position.set(side * 0.36, V.y - V.ry - 0.05, VISOR_Z - 0.16);
    cheek.add(new Mesh(cheek.geometry, padLine));
    pads.add(cheek);
  }
  root.add(pads);

  return root;
}

/** Release the interior's own geometry and materials (the shell's
    geometry belongs to the loaded helmet and is left alone). */
export function disposeInterior(root: Group) {
  const shellGeos = new Set<unknown>();
  root.getObjectByName("interior-shell")?.traverse((o) => {
    if ((o as Mesh).isMesh) shellGeos.add((o as Mesh).geometry);
  });
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    if (!shellGeos.has(mesh.geometry)) mesh.geometry.dispose();
    (mesh.material as Material).dispose();
  });
}

/* ----------------------------------------------------------- placing */

export type Rect = { x: number; y: number; width: number; height: number };
export type Viewport = {
  /** CSS px of the canvas. */
  width: number;
  height: number;
  /** The site camera: Stage's defaults. */
  fov?: number;
  cameraZ?: number;
};

/** Where to put the interior so its opening frames `rect` (CSS px, from
    the anchor's getBoundingClientRect(), relative to the canvas), in
    HeadRig's world units: unit = worldH / viewport.height, world z 0 is
    the plane where that holds, y up.

    position: set on the interior group (its parent at the origin, no
    rotation). scale: per axis, helmet units → world (x and y fit the box,
    so the opening stretches to the box's aspect; z puts the camera at the
    eye's depth inside the shell). `unit` is world units per CSS px; `ink`
    is the site's line weight (INK, as a fraction of the viewport height)
    in helmet units, for interiorInk.value. */
export function placeInterior(rect: Rect, viewport: Viewport) {
  const fov = viewport.fov ?? 30;
  const camZ = viewport.cameraZ ?? 10;
  const worldH = 2 * camZ * Math.tan(((fov / 2) * Math.PI) / 180);
  const unit = worldH / viewport.height;
  const cx = (rect.x + rect.width / 2 - viewport.width / 2) * unit;
  const cy = -(rect.y + rect.height / 2 - viewport.height / 2) * unit;
  const sx = (rect.width * unit) / (2 * V.rx);
  const sy = (rect.height * unit) / (2 * V.ry);
  /* The group is turned half a turn, so helmet z maps to world −z:
     world z = position.z − sz · helmetZ. The visor plane goes to z 0. */
  const sz = Math.min(camZ / (VISOR_Z - EYE.z), DEPTH * (sx + sy) / 2);
  return {
    position: [cx, cy - V.y * sy, sz * VISOR_Z] as [number, number, number],
    scale: [sx, sy, sz] as [number, number, number],
    unit,
    /* ×2: the rim's rounded bevel swallows about half of an inverted hull. */
    ink: (2 * INK.ofFrameHeight * viewport.height * unit) / ((sx + sy) / 2),
  };
}
