import {
  ACESFilmicToneMapping,
  AmbientLight,
  type BufferGeometry,
  DirectionalLight,
  Group,
  type Material,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { celHelmet, celOutline, INK, outlineUniform, toonRamp } from "@/lib/hero/celMaterial";
import { HEAD_PLANE, HELMET_FIT } from "@/lib/hero/helmetFit";
import { loadHelmet } from "@/lib/hero/helmetModel";
import { projectLivery } from "@/lib/hero/liveryTexture";
import { BLEED, POSE, RIG_SCALE, RIG_Y } from "./pose";

/* The three.js half of the helmet viewer: one WebGL context for every
   helmet on the page, off the DOM. Each live helmet has its own small 2D
   canvas over its still (./viewer), and every frame is drawn here, then
   copied there in the same task. So one helmet can turn back to rest
   while the next one starts, and no context ever moves or multiplies.

   The scene mirrors scripts/render/entry.ts (the stills), so the swap
   between a still and its first live frame cannot be seen.

   Geometry and the toon ramp are copies: three keeps a listener on each
   resource per renderer, and the home Stage shares the originals. */

/** A project's whole-shell paint (lib/hero/liveryTexture.ts). */
async function paintFor(slug: string) {
  const own = await projectLivery(slug);
  const material = celHelmet(own.livery, own.paint);
  return {
    material,
    dispose() {
      material.dispose();
      own.dispose();
    },
  };
}

const KEEP = 2; /* liveries kept painted */

export type Engine = {
  prepare: (slug: string) => Promise<void>;
  /** Draws the helmet into `out`, which is already sized in device pixels. */
  draw: (slug: string, yaw: number, pitch: number, out: CanvasRenderingContext2D) => void;
  dispose: () => void;
};

export async function createEngine(onLost: () => void): Promise<Engine> {
  const asset = await loadHelmet();
  const canvas = document.createElement("canvas");
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  gl.setClearColor(0x000000, 0);
  gl.setPixelRatio(1);

  const camera = new PerspectiveCamera(POSE.fov, POSE.aspect, 0.1, 50);
  camera.position.set(0, 0, POSE.z);
  /* The first two set the aspect. */
  camera.setViewOffset(POSE.aspect, 1, -BLEED * POSE.aspect, -BLEED, (1 + 2 * BLEED) * POSE.aspect, 1 + 2 * BLEED);
  const scene = new Scene();
  scene.add(new AmbientLight(0xffffff, 0.55));
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 3, 5);
  const rim = new DirectionalLight("#e6e2de", 1.6);
  rim.position.set(-3.5, 2, -4);
  scene.add(key, rim);

  /* tilt > rig (turns) > helmet, about the helmet's own centre. */
  const tilt = new Group();
  const rig = new Group();
  const helmet = new Group();
  helmet.position.set(...HELMET_FIT.position);
  helmet.rotation.set(...HELMET_FIT.rotation);
  helmet.scale.set(...HELMET_FIT.scale);
  rig.scale.setScalar(RIG_SCALE);
  rig.position.y = RIG_Y;
  rig.add(helmet);
  tilt.add(rig);
  scene.add(tilt);

  const line = celOutline();
  const ramp = toonRamp().clone();
  ramp.needsUpdate = true;
  const geometries: BufferGeometry[] = [];
  const painted: Mesh[] = [];
  asset.model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.clone();
    geometries.push(geometry);
    const hull = new Mesh(geometry, line);
    const shell = new Mesh(geometry, line as Material);
    /* GLB meshes carry no transform of their own (helmetModel bakes it in). */
    painted.push(shell);
    helmet.add(hull, shell);
  });
  const ink = INK.ofFrameHeight * HEAD_PLANE.height * RIG_SCALE;

  type Paint = Awaited<ReturnType<typeof paintFor>>;
  const paints = new Map<string, Paint>();
  const pending = new Map<string, Promise<void>>();
  let dead = false;

  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  const wear = (slug: string) => {
    const paint = paints.get(slug);
    if (!paint) return false;
    for (const m of painted) m.material = paint.material;
    return true;
  };

  return {
    prepare(slug) {
      const ready = paints.get(slug);
      if (ready) {
        paints.delete(slug);
        paints.set(slug, ready);
        return Promise.resolve();
      }
      let job = pending.get(slug);
      if (!job) {
        job = paintFor(slug)
          .then(async (paint) => {
            if (dead) return paint.dispose();
            if (paint.material.gradientMap) paint.material.gradientMap = ramp;
            paints.set(slug, paint);
            for (const [old, p] of paints) {
              if (paints.size <= KEEP) break;
              if (old === slug) continue;
              paints.delete(old);
              p.dispose();
            }
            wear(slug);
            await gl.compileAsync(scene, camera);
          })
          .finally(() => pending.delete(slug));
        pending.set(slug, job);
      }
      return job;
    },
    draw(slug, yaw, pitch, out) {
      if (dead || !wear(slug)) return;
      const { width, height } = out.canvas;
      /* Grows to the largest helmet on the page; smaller ones use a corner. */
      if (canvas.width < width || canvas.height < height) gl.setSize(Math.max(canvas.width, width), Math.max(canvas.height, height), false);
      gl.setViewport(0, 0, width, height);
      gl.setScissor(0, 0, width, height);
      gl.setScissorTest(true);
      rig.rotation.y = yaw;
      tilt.rotation.x = pitch;
      /* One uniform shared with the home Stage: hand it back as it was. */
      const was = outlineUniform.value;
      outlineUniform.value = ink;
      gl.render(scene, camera);
      outlineUniform.value = was;
      out.globalCompositeOperation = "copy";
      out.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    },
    dispose() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", lost);
      for (const p of paints.values()) p.dispose();
      paints.clear();
      for (const g of geometries) g.dispose();
      line.dispose();
      ramp.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
