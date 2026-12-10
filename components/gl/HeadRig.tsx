"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  type Group,
  LinearFilter,
  type Material,
  MathUtils,
  type Mesh,
  MeshBasicMaterial,
  type PerspectiveCamera,
  SRGBColorSpace,
  Texture,
  Vector3,
  Vector4,
} from "three";
import { decode, type HeadFrames, loadHeadFrames } from "@/lib/hero/frames";
import { celHelmet, celOutline, INK, LINE, outlineUniform } from "@/lib/hero/celMaterial";
import { HEAD_PLANE, HELMET_FIT, HELMET_FRAME, SLEEVES } from "@/lib/hero/helmetFit";
import { assets } from "@/lib/shell/assets";
import { emitHotspots, headFrame, headPose, helmetPose, hotspotScreen, onHeadPose } from "@/lib/shell/head";
import { HOTSPOTS, VISOR_CENTRE } from "@/lib/hero/hotspots";
import { onRevealChange, REVEAL, reveal } from "@/lib/shell/reveal";
import { prefersReducedMotion } from "@/lib/shell/gsap";
import { getShell } from "@/lib/shell/store";
import { type HelmetAsset, loadHelmet } from "@/lib/hero/helmetModel";
import Helmet from "./Helmet";
import type { Rect } from "@/lib/hero/visorRig";
import { SWEEP, visorPose } from "@/lib/hero/visorTrack";

/* The head, the #78 helmet on its neck pivot, and the livery reveal.

   The head is the frame sequence from his clip (PROMPT.md §13) on one
   plane, with one texture whose image is swapped to the decoded bitmap for
   the current look-up progress. The plane hangs off the neck pivot
   (lib/hero/helmetFit.ts), so the 2° dip rotates it about the neck, and the
   helmet, parented to the same pivot, moves with it.

   Layout stays in CSS: every frame the rig reads a DOM anchor and places
   itself to fill that box (DOM-to-world sync, PROMPT.md §6). There are
   three: #head-anchor (hero), #head-slot (section 2, where the head
   travels to) and #helmet-anchor (the deep dive, helmet only). Scrolling
   an anchor moves the rig. In the hero the anchor hangs off the bottom of
   the screen, so the portrait stands on its edge; the rest of his
   shoulders, which the clip crops, is one more plane over the frames.

   In the deep dive the helmet has a real visor, and the visor dive runs
   (lib/hero/visorRig.ts places it, visorDive.ts draws it). That and the
   footer's interior are a second chunk (./dive), imported on the first
   scroll and compiled well before either comes up.

   The reveal is a shader mask, not a DOM overlay: the helmet's materials
   discard every fragment outside a circle around the cursor, with a soft
   24 px edge. The radius uniform grows 0 → 140 px in 200 ms and shrinks in
   150 ms; the centre is damped at 0.15 per frame (snapped under reduced
   motion). Outside the circle the bare head shows. The visor dive's key
   light opens the same mask: the livery shows wherever it has passed.
   While the mask is shut the painted helmet is not drawn at all. */

const FULL_RADIUS = 1e5;
/** How much of the hero's box is on screen: the rest hangs off the bottom
    (--fig-foot in app/globals.css). Holds where the hero is taller than
    the screen. */
const HERO_SHOWN = 0.922;

/* One uniform set for every helmet material: there is one canvas and one
   reveal circle, so this lives at module level and is written each frame. */
const uniforms = {
  uReveal: { value: new Vector3(0, 0, 0) },
  uEdge: { value: REVEAL.edge as number },
};
/** The visor dive's key light: one set for the helmet's paint and its
    visor, so it crosses both. Off the helmet altogether until then. */
const keyLight = { uBox: { value: new Vector4(0, 0, 1, 1) }, uSweep: { value: SWEEP.off as number } };

type Kit = typeof import("./dive");
let kitLoad: Promise<Kit> | null = null;
const loadKit = () =>
  (kitLoad ??= import("./dive").catch((e: unknown) => {
    kitLoad = null; // a later scroll tries again
    throw e;
  }));

/* The dark helmet's outline in the deep dive, in --line so it reads on the
   dark page. Module level for the same reason: one rig, and the frame
   loop toggles its visibility. */
const darkLine = celOutline({ colour: LINE, depth: 5 });
const silhouetteLine = { shell: darkLine, visor: darkLine };

/* The head plane's material: unlit, the frames carry their own shading. */
function bitmapTexture() {
  const t = new Texture();
  t.colorSpace = SRGBColorSpace;
  t.flipY = false; // the bitmaps are decoded flipped (lib/hero/frames.ts)
  t.generateMipmaps = false;
  t.minFilter = LinearFilter;
  return t;
}
const headTexture = bitmapTexture();
const headMaterial = new MeshBasicMaterial({ map: headTexture, transparent: true, depthWrite: false });
const sleeveTexture = bitmapTexture();
const sleeveMaterial = new MeshBasicMaterial({ map: sleeveTexture, transparent: true, depthWrite: false, visible: false });

/** A spring with no bounce: the helmet has weight, so it follows the
    scroll's turn rather than sticking to it. Returns the new value. */
function follow(s: { at: number; speed: number }, to: number, dt: number) {
  const w = 11;
  const d = s.at - to;
  const k = (s.speed + w * d) * dt;
  const e = Math.exp(-w * dt);
  s.speed = (s.speed - w * k) * e;
  s.at = to + (d + k) * e;
  return s.at;
}

const rectOf = (el: Element | null): Rect | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/* Scratch for projecting the hotspots, reused every frame. */
const spotP = new Vector3();
const spotN = new Vector3();
const spotEye = new Vector3();

/* The head frames load once per page, not once per rig. The stage remounts
   the rig when the perf tier changes (usePerfTier), and the AssetManager
   ignores a task id it has already seen, so a rig that waited for its own
   task's result never got the frames or the helmet after a remount: the
   head vanished for the rest of the visit. Each rig now reads these cached
   promises; the loader task only reports progress. */
let headLoad: Promise<HeadFrames> | null = null;
const loadHead = (holdOnly: boolean, onProgress?: (f: number) => void) =>
  (headLoad ??= loadHeadFrames("desktop", { flipY: true, holdOnly, onProgress }).catch((e: unknown) => {
    headLoad = null; // a retry fetches again
    throw e;
  }));

export default function HeadRig() {
  const { gl, scene, camera, invalidate } = useThree();
  const rig = useRef<Group>(null);
  const neck = useRef<Group>(null);
  const helmetGroup = useRef<Group>(null);
  const sleeves = useRef<Mesh>(null);

  const mask = useRef({ x: 0, y: 0, r: 0, seeded: false });
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  /* Every helmet material goes through here once: alpha 0 outside the
     circle and ahead of the key light. The paint never discards, so it
     still writes depth there and the ink hull drawn after it stays hidden. */
  const masked = useMemo(
    () =>
      <T extends Material>(material: T, kind: "paint" | "ink"): T => {
        material.transparent = true;
        /* Chain any hook the material already has (the ink outline's). */
        const before = material.onBeforeCompile.bind(material);
        const cacheKey = material.customProgramCacheKey.bind(material);
        material.customProgramCacheKey = () => `${cacheKey()}-s78mask-${kind}`;
        material.onBeforeCompile = (shader, renderer) => {
          before(shader, renderer);
          shader.uniforms.uReveal = uniforms.uReveal;
          shader.uniforms.uEdge = uniforms.uEdge;
          shader.uniforms.uBox = keyLight.uBox;
          shader.uniforms.uSweep = keyLight.uSweep;
          const tail =
            kind === "paint"
              ? `float s78k = smoothstep(-0.085, -0.02, s78x) * (1.0 - smoothstep(0.0, 0.006, s78x));
              gl_FragColor.rgb += 0.32 * s78k;
              gl_FragColor.a *= s78m;`
              : `gl_FragColor.a *= s78m;
              if (gl_FragColor.a <= 0.003) discard;`;
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform vec3 uReveal;\nuniform float uEdge;\nuniform vec4 uBox;\nuniform float uSweep;")
            .replace(
              "#include <dithering_fragment>",
              `#include <dithering_fragment>
              float s78d = distance(gl_FragCoord.xy, uReveal.xy);
              float s78m = 1.0 - smoothstep(uReveal.z - uEdge, uReveal.z, s78d);
              /* The key light's edge, as the visor has it (visorDive.ts keyAt). */
              float s78x = (gl_FragCoord.x - uBox.x) / uBox.z + 0.22 * ((gl_FragCoord.y - uBox.y) / uBox.w - 0.5) - uSweep;
              s78m = max(s78m, 1.0 - smoothstep(-0.012, 0.0, s78x));
              ${tail}`,
            );
        };
        return material;
      },
    [],
  );

  const [helmet, setHelmet] = useState<HelmetAsset | null>(null);
  /* One painted material for both meshes (the visor is drawn in it). */
  const helmetMaterials = useMemo(() => {
    if (!helmet) return null;
    const paint = masked(celHelmet(helmet.livery), "paint");
    return { shell: paint, visor: paint };
  }, [masked, helmet]);
  /* The second chunk, and the visor dive out of it: the glass on the
     helmet and the quad over the page. The dive only where there is one:
     the stage outlives the route, and the other pages have just the
     footer's interior. */
  const [kit, setKit] = useState<Kit | null>(null);
  const [diving, setDiving] = useState(false);
  useEffect(() => {
    let live = true;
    const later = () => window.addEventListener("scroll", load, { once: true, passive: true });
    /* Into the scene when the browser is next idle: the dive's noise
       texture is a frame's work. */
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 60));
    const load = () => void loadKit().then((k) => idle(() => live && setKit(k)), later);
    if (window.scrollY > 0) load();
    else later();
    return () => {
      live = false;
      window.removeEventListener("scroll", load);
    };
  }, []);
  const visor = useMemo(() => {
    if (!kit || !diving) return null;
    const uniforms = kit.visorUniforms(keyLight);
    return { uniforms, ...kit.buildVisor(uniforms) };
  }, [kit, diving]);
  useEffect(
    () => () => {
      if (kit && visor) kit.disposeVisor(visor);
    },
    [kit, visor],
  );
  /* The same helmet with the lights off: what the deep dive shows outside
     the circle, until the key light comes over. */
  const silhouette = useMemo(() => {
    if (!helmet || !kit || !visor) return null;
    const dark = kit.unlit(celHelmet(helmet.livery), visor.uniforms);
    return { shell: dark, visor: dark };
  }, [helmet, kit, visor]);
  const silhouetteRef = useRef<Group>(null);
  const paintRef = useRef<Group>(null);
  const plane = useRef<HeadFrames | null>(null);
  const turn = useRef({ yaw: { at: 0, speed: 0 }, pitch: { at: 0, speed: 0 } });
  /* The footer's helmet interior (lib/hero/interior.ts): placed over
     #visor-anchor while the footer is on screen. */
  const interiorRef = useRef<Group>(null);
  const interiorLive = useRef(false);
  const shown = useRef<ImageBitmap | null>(null);
  /* The ink outline: one material on every helmet part, masked like them. */
  const inkMaterials = useMemo(() => {
    const ink = masked(celOutline(), "ink");
    return { shell: ink, visor: ink };
  }, [masked]);
  useEffect(
    () => () => {
      document.documentElement.classList.remove("interior-live");
      /* The rig is gone (lite tier, lost context): the deep dive goes back
         to the 2D spots instead of keeping frozen projected ones. */
      hotspotScreen.live = false;
      emitHotspots();
    },
    [],
  );
  /* Each on its own: disposing one that is still in use recompiles it. */
  useEffect(() => () => helmetMaterials?.shell.dispose(), [helmetMaterials]);
  useEffect(() => () => silhouette?.shell.dispose(), [silhouette]);
  useEffect(() => () => inkMaterials.shell.dispose(), [inkMaterials]);

  /* Readies everything in the scene, shown or not: what is first met
     mid-scroll stalls the page for a quarter of a second, whether it is a
     shader to compile or a livery to upload. Compile first, off the main
     thread where the browser can; then, on home, draw it all once, one
     pixel of it, which uploads the textures and has the driver build its
     programs. Hidden objects are shown only for the length of each call. */
  const warm = useCallback(
    async (when?: Promise<void>) => {
      const all = <R,>(run: () => R): R => {
        const hidden: { visible: boolean }[] = [];
        scene.traverse((o) => {
          if (o.visible) return;
          hidden.push(o);
          o.visible = true;
        });
        try {
          return run();
        } finally {
          for (const o of hidden) o.visible = false;
        }
      };
      /* Without the extension the synchronous compile is the same work. */
      await all(() => (gl.extensions.has("KHR_parallel_shader_compile") ? gl.compileAsync(scene, camera) : gl.compile(scene, camera)));
      if (!document.getElementById("head-anchor")) return;
      await when;
      gl.setScissorTest(true);
      gl.setScissor(0, 0, 1, 1);
      all(() => gl.render(scene, camera));
      gl.setScissorTest(false);
      invalidate();
    },
    [gl, scene, camera, invalidate],
  );

  useEffect(() => {
    /* The whole look-up only when the entrance will play: on home, before
       the lights go out, with motion allowed. Otherwise the hold frame. */
    const holdOnly = window.location.pathname !== "/" || getShell().loader === "done" || prefersReducedMotion();
    let live = true;
    assets.register({ id: "head", label: "Loading head", run: (onProgress) => loadHead(holdOnly, onProgress) });
    loadHead(holdOnly).then(
      (f) => {
        if (!live) return;
        plane.current = f;
        invalidate();
      },
      () => {},
    );
    decode(SLEEVES.src, true).then(
      (bmp) => {
        sleeveTexture.image = bmp;
        sleeveTexture.needsUpdate = true;
        sleeveMaterial.visible = true;
        invalidate();
      },
      () => {},
    );
    const model = loadHelmet();
    assets.register({ id: "helmet", label: "Loading helmet", run: (onProgress) => loadHelmet(onProgress) });
    model.then(
      (asset) => {
        if (live) setHelmet(asset);
      },
      () => {},
    );
    assets.register({
      id: "shaders",
      label: "Compiling shaders",
      run: async () => {
        /* Compile with the helmet in the scene, so its first frame never stalls. */
        await model.catch(() => null);
        /* Two frames: React commits the loaded helmet, then the interior. */
        await new Promise((r) => requestAnimationFrame(r));
        await new Promise((r) => requestAnimationFrame(r));
        await warm();
      },
    });
    return () => {
      live = false;
    };
  }, [warm, invalidate]);

  /* The second chunk, as soon as it is in the scene: its draw waits for a
     pause in the scrolling that fetched it. */
  useEffect(() => {
    if (!kit || !helmet) return;
    let timer = 0;
    let paused = () => {};
    const pause = new Promise<void>((done) => (paused = done));
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paused, 180);
    };
    wait();
    window.addEventListener("scroll", wait, { passive: true });
    invalidate();
    const frame = requestAnimationFrame(() => void warm(pause));
    void pause.then(() => window.removeEventListener("scroll", wait));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", wait);
    };
  }, [kit, helmet, visor, warm, invalidate]);

  /* Render on demand: wake for pose, pointer and scroll changes. */
  useEffect(() => {
    const wake = () => invalidate();
    const offPose = onHeadPose(wake);
    const offReveal = onRevealChange(wake);
    window.addEventListener("scroll", wake, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      offPose();
      offReveal();
      window.removeEventListener("scroll", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [invalidate]);

  useFrame((state, delta) => {
    const group = rig.current;
    if (!group || !neck.current) return;
    const { width, height } = state.size;

    /* Which DOM box the rig follows. The helmet anchor (deep dive) wins
       when it is on screen. Otherwise the head blends from the hero's box
       into the slot in section 2 as that slot scrolls up into view. */
    const box = (id: string) => {
      const el = document.getElementById(id);
      return el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
    };
    /* The interior first: it is independent of the head's visibility. Off
       under reduced motion, where the flat CSS visor frame stays. */
    if (kit && !diving && document.getElementById("helmet-anchor")) setDiving(true);
    const inner = interiorRef.current;
    if (inner && kit) {
      const va = reducedMotion || document.hidden ? null : box("visor-anchor");
      const on = !!va && va.bottom > 0 && va.top < height && va.width > 0;
      inner.visible = on;
      if (va && on) {
        const place = kit.placeInterior({ x: va.left, y: va.top, width: va.width, height: va.height }, { width, height });
        inner.position.set(...place.position);
        inner.scale.set(...place.scale);
        kit.interiorInk.value = place.ink;
      }
      if (on !== interiorLive.current) {
        interiorLive.current = on;
        document.documentElement.classList.toggle("interior-live", on);
      }
    }

    let mode: "head" | "helmet" = "head";
    let x = 0, y = 0, w = 0, h = 0, found = false;
    const helm = box("helmet-anchor");
    /* The pinned stage counts too: its foot is on screen after the helmet
       has gone, and the cockpit is drawn on it. */
    const pinned = helm && visorPose.live ? document.querySelector(".dive.is-live .dive__sticky") : null;
    const stage = rectOf(pinned);
    const inView = (top: number, bottom: number) => bottom > 0 && top < height;
    if (visor) visor.quad.visible = false;
    if (helm && (inView(helm.top, helm.bottom) || (stage && inView(stage.y, stage.y + stage.h)))) {
      mode = "helmet";
      ({ left: x, top: y, width: w, height: h } = helm);
      found = true;
    } else {
      const hero = box("head-anchor");
      const slot = box("head-slot");
      const seen = (r: DOMRect) => Math.max(0, Math.min(r.bottom, height) - Math.max(r.top, 0));
      let b: DOMRect | null = null;
      if (hero && slot && reducedMotion) {
        /* No scrubbed travel: the head sits in whichever box shows more. */
        b = seen(slot) > seen(hero) ? slot : hero;
      } else if (hero && slot) {
        /* One continuous journey (§10): the head holds its hero position on
           screen, as if pinned (the hero box is read at its scroll-0 place,
           so the head never rides up off the screen with the hero), then
           glides into section 2's slot as the slot rises from just below
           the fold to mid-screen, on the brand in-out curve. It stays drawn
           the whole way and passes behind the big name and the marquee:
           type over the portrait, deliberately. */
        const heroTop = Math.min(hero.top + window.scrollY, height - hero.height * HERO_SHOWN);
        const p = MathUtils.clamp((height * 1.25 - (slot.top + slot.height / 2)) / (height * 0.75), 0, 1);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        x = MathUtils.lerp(hero.left, slot.left, e);
        y = MathUtils.lerp(heroTop, slot.top, e);
        w = MathUtils.lerp(hero.width, slot.width, e);
        h = MathUtils.lerp(hero.height, slot.height, e);
        found = true;
      } else if (hero) {
        b = hero;
      }
      if (b) {
        ({ left: x, top: y, width: w, height: h } = b);
        found = true;
      }
    }
    const visible = found && (mode === "helmet" || inView(y, y + h)) && !document.hidden;
    group.visible = visible;
    /* The fit matches the hold frame only, so the reveal arms once the head
       is on it: hovering during the look-up does nothing. */
    reveal.enabled = visible && (mode === "head" ? headPose.look >= 1 : helmetPose.reveal);
    Object.assign(headFrame, { x, y, w, h, visible, mode });
    if (!visible) return;

    const cam = state.camera as typeof state.camera & { fov: number };
    const worldH = 2 * cam.position.z * Math.tan(MathUtils.degToRad(cam.fov) / 2);
    const unit = worldH / height;
    const helmetMode = mode === "helmet";
    headMaterial.visible = !helmetMode && plane.current !== null;
    const frames = plane.current;
    if (frames) {
      const bmp = frames.at(headPose.look);
      if (bmp !== shown.current) {
        headTexture.image = bmp;
        headTexture.needsUpdate = true;
        shown.current = bmp;
        if (bmp === frames.hold) frames.release();
      }
    }
    sleeves.current!.visible = !helmetMode;
    const hg = helmetGroup.current!;
    const dpr = state.gl.getPixelRatio();
    neck.current.rotation.x = helmetMode ? 0 : MathUtils.degToRad(headPose.dip);
    const t = turn.current;
    let settled = true;
    if (helmetMode) {
      /* The helmet's box frames the shell; the visor dive takes it on. */
      const dt = Math.min(delta, 0.05);
      if (reducedMotion || !visorPose.live) {
        Object.assign(t.yaw, { at: helmetPose.yaw, speed: 0 });
        Object.assign(t.pitch, { at: visorPose.pitch, speed: 0 });
      } else {
        follow(t.yaw, helmetPose.yaw, dt);
        follow(t.pitch, visorPose.pitch, dt);
        settled = Math.abs(t.yaw.at - helmetPose.yaw) + Math.abs(t.pitch.at - visorPose.pitch) < 4e-4 && Math.abs(t.yaw.speed) < 2e-3;
      }
      if (kit && visor) {
        kit.driveVisor({
          rig: group,
          helmet: hg,
          visor,
          uniforms: visor.uniforms,
          camera: state.camera as PerspectiveCamera,
          size: { width, height },
          dpr,
          box: { x, y, w, h },
          stage,
          panel: rectOf(pinned?.querySelector(".wheel") ?? null),
          camPose: { ...helmetPose, reach: visorPose.reach, yaw: t.yaw.at, pitch: t.pitch.at },
          pose: visorPose,
        });
      } else {
        /* Still on its way: the helmet stands in its box. */
        const scale = (h * unit) / HELMET_FRAME.height;
        group.scale.setScalar(scale);
        group.position.set((x + w / 2 - width / 2) * unit, -(y + h / 2 - height / 2) * unit - HELMET_FRAME.centreY * scale, 0);
        group.rotation.set(0, t.yaw.at, 0);
      }
      /* The drawing's line weight at rest; it grows with the helmet. */
      outlineUniform.value = ((INK.ofFrameHeight * HEAD_PLANE.height * h * unit) / HELMET_FRAME.height) * 0.8;
    } else {
      /* The head's box frames crown to mid-chest. */
      const scale = (h * unit) / HEAD_PLANE.height;
      const below = (height - y + 48) * unit * (1 - headPose.rise);
      group.scale.setScalar(scale);
      /* The ink line: the drawing's line weight, in world (view) units. */
      outlineUniform.value = INK.ofFrameHeight * HEAD_PLANE.height * scale;
      group.position.set((x + w / 2 - width / 2) * unit, -(y + h / 2 - height / 2) * unit - HEAD_PLANE.centre.y * scale - below, 0);
      group.rotation.set(0, 0, 0);
      keyLight.uSweep.value = SWEEP.off;
      hg.visible = true;
      if (visor) visor.glass.visible = false;
    }

    /* The hotspots: helmet space → world → CSS px, relative to the anchor
       box, so the DOM buttons follow the turn without reading layout. */
    if (helmetMode) {
      hg.updateWorldMatrix(true, false);
      const toPx = (v: Vector3) => {
        v.project(cam);
        v.set(((v.x + 1) / 2) * width - x, ((1 - v.y) / 2) * height - y, 0);
        return v;
      };
      HOTSPOTS.forEach((spot, i) => {
        spotP.set(...spot.p).applyMatrix4(hg.matrixWorld);
        spotN.set(...spot.n).transformDirection(hg.matrixWorld);
        spotEye.copy(cam.position).sub(spotP).normalize();
        /* Fades out between edge-on and 0.25 away from facing. */
        const facing = MathUtils.clamp((spotN.dot(spotEye) + 0.05) / 0.3, 0, 1);
        toPx(spotP);
        Object.assign(hotspotScreen.points[i], {
          x: spotP.x,
          y: spotP.y,
          facing,
        });
      });
      hotspotScreen.visorX = toPx(spotP.set(...VISOR_CENTRE).applyMatrix4(hg.matrixWorld)).x;
      hotspotScreen.live = true;
      emitHotspots();
    }

    /* The reveal circle, in drawing-buffer pixels (origin bottom-left). */
    const m = mask.current;
    /* On the head the circle scales with it and leans towards the visor
       (REVEAL.radiusOfHead, visorPull); the deep dive keeps 140 px. */
    const R = helmetMode ? REVEAL.radius3d : Math.max(REVEAL.radius3d, h * REVEAL.radiusOfHead);
    const target = !reveal.enabled ? 0 : reveal.full ? FULL_RADIUS : reveal.over ? R : 0;
    if (!m.seeded || reducedMotion || m.r === 0) {
      m.x = reveal.x;
      m.y = reveal.y;
      m.seeded = true;
    } else {
      const k = 1 - Math.pow(1 - REVEAL.damping, delta * 60);
      m.x += (reveal.x - m.x) * k;
      m.y += (reveal.y - m.y) * k;
    }
    if (target === FULL_RADIUS || m.r > R) {
      m.r = target === FULL_RADIUS ? FULL_RADIUS : R;
    }
    if (target !== FULL_RADIUS) {
      const step = (R / ((target > m.r ? REVEAL.growMs : REVEAL.shrinkMs) / 1000)) * delta;
      m.r = reducedMotion ? target : target > m.r ? Math.min(target, m.r + step) : Math.max(target, m.r - step);
    }
    const cy = helmetMode ? m.y : m.y + (y + h * REVEAL.visorY - m.y) * REVEAL.visorPull;
    uniforms.uReveal.value.set(m.x * dpr, (height - cy) * dpr, m.r * dpr);
    uniforms.uEdge.value = REVEAL.edge * dpr;

    /* Only what can be seen is drawn: the paint where the mask is open,
       the dark helmet until the key light has crossed it. */
    const sweep = helmetMode ? keyLight.uSweep.value : SWEEP.off;
    if (paintRef.current) paintRef.current.visible = m.r > 0 || sweep > SWEEP.off;
    if (silhouetteRef.current) silhouetteRef.current.visible = helmetMode && sweep < SWEEP.past;

    const settling = Math.abs(reveal.x - m.x) > 0.25 || Math.abs(reveal.y - m.y) > 0.25;
    if (!settled || (m.r > 0 && settling) || (target !== FULL_RADIUS && m.r !== target)) state.invalidate();
  });

  return (
    <>
      {helmet && kit ? <kit.HelmetInterior ref={interiorRef} asset={helmet} /> : null}
      {visor ? <primitive object={visor.quad} visible={false} /> : null}
      <group ref={rig} visible={false}>
      {/* Origin: the neck pivot. */}
      <group ref={neck}>
        {/* Draw order: the head, his sleeves, the paint (which writes depth
            even where it is masked out), then the ink. */}
        <mesh position={[HEAD_PLANE.centre.x, HEAD_PLANE.centre.y, 0]} material={headMaterial} renderOrder={-2}>
          <planeGeometry args={[HEAD_PLANE.width, HEAD_PLANE.height]} />
        </mesh>
        <mesh ref={sleeves} position={[SLEEVES.centre.x, SLEEVES.centre.y, 0]} material={sleeveMaterial} renderOrder={-1}>
          <planeGeometry args={[SLEEVES.width, SLEEVES.height]} />
        </mesh>
        <group ref={helmetGroup} position={HELMET_FIT.position} rotation={HELMET_FIT.rotation} scale={HELMET_FIT.scale}>
          <group ref={silhouetteRef} visible={false}>
            {helmet ? <Helmet model={helmet.model} materials={silhouetteLine} /> : null}
            {helmet && silhouette ? <Helmet model={helmet.model} materials={silhouette} /> : null}
          </group>
          <group ref={paintRef} visible={false}>
            {helmet ? <Helmet model={helmet.model} materials={inkMaterials} renderOrder={1} /> : null}
            {helmet && helmetMaterials ? <Helmet model={helmet.model} materials={helmetMaterials} /> : null}
          </group>
          {helmet && visor ? <primitive object={visor.glass} visible={false} /> : null}
        </group>
      </group>
      </group>
    </>
  );
}
