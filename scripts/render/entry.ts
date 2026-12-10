/* The browser side of scripts/render-helmets.ts: the #78 helmet with the
   site's cel look, on the site's stage, in one WebGL canvas. Bundled by
   esbuild into .cache/render/bundle.js; never shipped.

   Everything that decides how the helmet looks is imported from lib/hero,
   so the renders match the hero: the material and its ink outline
   (celMaterial), the model and its livery (helmetModel), the fit over the
   head (helmetFit). The stage mirrors components/gl/Stage.tsx: a 30° camera
   at z 10, the same three lights, and the renderer defaults
   @react-three/fiber applies there (ACES filmic tone mapping, sRGB output).
   The placement mirrors components/gl/HeadRig.tsx with the anchor box
   filling the canvas. The reveal mask is a hero interaction, not part of
   the look, so it is left out: the helmet is drawn whole. */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  Group,
  type Material,
  MathUtils,
  type Mesh,
  type Object3D,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { celDive, celHelmet, celOutline, INK, outlineUniform } from "@/lib/hero/celMaterial";
import { HEAD_PLANE, HELMET_FIT, HELMET_FRAME } from "@/lib/hero/helmetFit";
import { loadHelmet } from "@/lib/hero/helmetModel";
import type { Art } from "@/lib/hero/liveryKit";
import { paintLivery } from "@/lib/hero/liveryPaint";
import { HOME_LIVERY } from "@/lib/hero/liveryHome";
import { projectLivery } from "@/lib/hero/liveryTexture";

export type Shot = {
  width: number;
  height: number;
  pixelRatio: number;
  /** "head": the box frames the head plane, as in the hero (the helmet sits
      where it sits over the hold frame). "helmet": the box frames the shell,
      as in the deep dive. */
  mode: "head" | "helmet";
  /** Turn about the vertical axis, radians (the deep dive's yaw). */
  yaw?: number;
  /** Nod, radians: positive shows the crown. */
  pitch?: number;
  /** The deep dive's zoom on the helmet box. */
  zoom?: number;
  /** Paint the helmet in this project's livery (lib/hero/liveryArt.ts)
      instead of the home one. */
  project?: { slug: string };
  /** "dive": the deep dive's dark silhouette (celDive), as HeadRig draws
      it outside the reveal circle, for checking that look. "parts": the
      shell green, the visor blue and the highlights white, for tracing
      (scripts/helmet-svg.ts). */
  look?: "cel" | "dive" | "parts";
  /** "parts" only: where the visor's strip starts (1 is no strip). */
  strip?: number;
  /** A solid background instead of transparent (the page tone). */
  background?: string;
};

declare global {
  interface Window {
    renderHelmet: (shot: Shot) => Promise<string>;
  }
}

function dress(model: Object3D, material: Material) {
  const copy = model.clone(true);
  copy.traverse((o) => {
    if ((o as Mesh).isMesh) (o as Mesh).material = material;
  });
  return copy;
}

/** Pixels per degree: a still is painted finer than a live helmet. */
const DETAIL = 4096 / 360;

const parts = (strip: number): Art => ({
  paint: { visor: ["#0000ff", "#0000ff"], flip: "#000000", trim: "#00ff00", strip },
  draw: (b) => b.base("#00ff00"),
});

window.renderHelmet = async (shot) => {
  const { model } = await loadHelmet();
  const livery =
    shot.look === "parts"
      ? await paintLivery(parts(shot.strip ?? 1), 1)
      : shot.project
        ? (await projectLivery(shot.project.slug, DETAIL)).livery
        : await paintLivery(HOME_LIVERY, DETAIL);
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  if (shot.background) gl.setClearColor(shot.background, 1);
  else gl.setClearColor(0x000000, 0);
  gl.setPixelRatio(shot.pixelRatio);
  gl.setSize(shot.width, shot.height, false);

  const camera = new PerspectiveCamera(30, shot.width / shot.height, 0.1, 50);
  camera.position.set(0, 0, 10);

  const scene = new Scene();
  scene.add(new AmbientLight(0xffffff, 0.55));
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 3, 5);
  const rim = new DirectionalLight("#e6e2de", 1.6);
  rim.position.set(-3.5, 2, -4);
  scene.add(key, rim);

  /* rig > neck (the pivot) > helmet, as in HeadRig. One painted material
     for both meshes; the visor is drawn in it. */
  const rig = new Group();
  const helmet = new Group();
  helmet.position.set(...HELMET_FIT.position);
  helmet.rotation.set(...HELMET_FIT.rotation);
  helmet.scale.set(...HELMET_FIT.scale);
  const paint = celHelmet(livery);
  if (shot.look === "dive") {
    /* The deep dive's resting look, drawn as HeadRig draws it outside the
       reveal circle. */
    const dive = celDive();
    const parts = model.clone(true);
    parts.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) mesh.material = /visor/i.test(mesh.name) ? dive.visor : dive.shell;
    });
    helmet.add(dress(model, dive.line), parts);
  } else helmet.add(dress(model, celOutline()), dress(model, paint));
  rig.add(helmet);
  scene.add(rig);

  /* HeadRig's placement with the anchor box = the whole canvas. */
  const worldH = 2 * camera.position.z * Math.tan(MathUtils.degToRad(camera.fov) / 2);
  const helmetMode = shot.mode === "helmet";
  const scale = helmetMode ? (worldH / HELMET_FRAME.height) * (shot.zoom ?? 1) : worldH / HEAD_PLANE.height;
  const centre = helmetMode ? HELMET_FRAME.centreY : HEAD_PLANE.centre.y;
  rig.scale.setScalar(scale);
  rig.position.set(0, -centre * scale, 0);
  rig.rotation.y = helmetMode ? (shot.yaw ?? 0) : 0;
  if (shot.pitch) {
    /* Nods about the middle of the box. */
    const tilt = new Group();
    tilt.rotation.x = shot.pitch;
    scene.remove(rig);
    tilt.add(rig);
    scene.add(tilt);
  }
  outlineUniform.value = INK.ofFrameHeight * HEAD_PLANE.height * scale;

  gl.render(scene, camera);
  const url = canvas.toDataURL("image/png");
  livery.wall.dispose();
  livery.cap.dispose();
  paint.dispose();
  gl.dispose();
  canvas.remove();
  return url;
};

/* The site's two families, under the names next/font gives them on <html>:
   the liveries' lettering is set in them (lib/hero/liveryKit.ts). The
   server in each script serves app/fonts as /fonts. */
async function fonts() {
  const root = document.documentElement.style;
  for (const [name, file, weight] of [
    ["titillium", "TitilliumWeb-Black-latin.woff2", "900"],
    ["mona", "MonaSans-VF.woff2", "200 900"],
  ]) {
    document.fonts.add(await new FontFace(`s78-${name}`, `url(/fonts/${file})`, { weight }).load());
    root.setProperty(`--font-${name}`, `"s78-${name}"`);
  }
}
void fonts().then(() => {
  document.documentElement.dataset.ready = "1";
});
