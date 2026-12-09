"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  type Group,
  LinearFilter,
  type Material,
  MathUtils,
  MeshBasicMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import { type HeadFrames, loadHeadFrames } from "@/lib/hero/frames";
import { celDive, celHelmet, celOutline, INK, outlineUniform } from "@/lib/hero/celMaterial";
import { HEAD_PLANE, HELMET_FIT, HELMET_FRAME } from "@/lib/hero/helmetFit";
import { assets } from "@/lib/shell/assets";
import { emitHotspots, headFrame, headPose, helmetPose, hotspotScreen, onHeadPose } from "@/lib/shell/head";
import { HOTSPOTS, VISOR_CENTRE } from "@/lib/hero/hotspots";
import { onRevealChange, REVEAL, reveal } from "@/lib/shell/reveal";
import { prefersReducedMotion } from "@/lib/shell/gsap";
import { getShell } from "@/lib/shell/store";
import { type HelmetAsset, loadHelmet } from "@/lib/hero/helmetModel";
import Helmet from "./Helmet";
import HelmetInterior from "./HelmetInterior";
import { interiorInk, placeInterior } from "@/lib/hero/interior";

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
   an anchor moves the rig.

   The reveal is a shader mask, not a DOM overlay: the helmet's materials
   discard every fragment outside a circle around the cursor, with a soft
   24 px edge. The radius uniform grows 0 → 140 px in 200 ms and shrinks in
   150 ms; the centre is damped at 0.15 per frame (snapped under reduced
   motion). Outside the circle the bare head shows. */

const FULL_RADIUS = 1e5;

/* One uniform set for every helmet material: there is one canvas and one
   reveal circle, so this lives at module level and is written each frame. */
const uniforms = {
  uReveal: { value: new Vector3(0, 0, 0) },
  uEdge: { value: REVEAL.edge as number },
  /* The ghost: the ink outline's opacity outside the circle (0 in the deep
     dive, where the silhouette already shows the shape). */
  uGhost: { value: 0 },
};

/* The helmet's dark silhouette for the deep dive, where the livery shows
   only inside the circle (celDive: graphite cel body, the painted visor's
   shape, a rim band and outline in --line, so it reads on the dark page).
   Module level for the same reason: one rig, and the frame loop toggles
   its visibility. */
const dive = celDive();
const silhouette = { shell: dive.shell, visor: dive.visor };
const silhouetteLine = { shell: dive.line, visor: dive.line };

/* The head plane's material: unlit, the frames carry their own shading. */
const headTexture = new Texture();
headTexture.colorSpace = SRGBColorSpace;
headTexture.flipY = false; // the bitmaps are decoded flipped (lib/hero/frames.ts)
headTexture.generateMipmaps = false;
headTexture.minFilter = LinearFilter;
const headMaterial = new MeshBasicMaterial({ map: headTexture, transparent: true, depthWrite: false });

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

  const mask = useRef({ x: 0, y: 0, r: 0, seeded: false });
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  /* Every helmet material goes through here once. The paint never
     discards: outside the circle it draws nothing (alpha 0) but still
     writes depth, so the ink hull drawn after it (renderOrder) shows only
     its rim there. The ink keeps that rim as the ghost, in off-white at
     uGhost: its own colour is the page's graphite and would not read. */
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
          shader.uniforms.uGhost = uniforms.uGhost;
          const tail =
            kind === "paint"
              ? "gl_FragColor.a *= s78m;"
              : `gl_FragColor.rgb = mix(vec3(0.96, 0.96, 0.957), gl_FragColor.rgb, s78m);
              gl_FragColor.a *= max(s78m, uGhost);
              if (gl_FragColor.a <= 0.003) discard;`;
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform vec3 uReveal;\nuniform float uEdge;\nuniform float uGhost;")
            .replace(
              "#include <dithering_fragment>",
              `#include <dithering_fragment>
              float s78d = distance(gl_FragCoord.xy, uReveal.xy);
              float s78m = 1.0 - smoothstep(uReveal.z - uEdge, uReveal.z, s78d);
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
  const silhouetteRef = useRef<Group>(null);
  const plane = useRef<HeadFrames | null>(null);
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
  useEffect(
    () => () => [helmetMaterials?.shell, inkMaterials.shell].forEach((m) => m?.dispose()),
    [helmetMaterials, inkMaterials],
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
        /* three.js compiles visible objects only, so the deep dive's
           silhouette and the footer interior (hidden until scrolled to)
           used to compile mid-scroll: a 333 ms stall the first time the
           deep dive appeared. Show everything for the compile, then put
           every visibility back as it was. */
        const hidden: { visible: boolean }[] = [];
        scene.traverse((o) => {
          if (!o.visible) {
            hidden.push(o);
            o.visible = true;
          }
        });
        try {
          /* compileAsync polls KHR_parallel_shader_compile; without the
             extension the synchronous compile is the same work. */
          if (gl.extensions.has("KHR_parallel_shader_compile")) await gl.compileAsync(scene, camera);
          else gl.compile(scene, camera);
        } finally {
          for (const o of hidden) o.visible = false;
        }
        invalidate();
      },
    });
    return () => {
      live = false;
    };
  }, [gl, scene, camera, invalidate]);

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
    const inner = interiorRef.current;
    if (inner) {
      const va = reducedMotion || document.hidden ? null : box("visor-anchor");
      const on = !!va && va.bottom > 0 && va.top < height && va.width > 0;
      inner.visible = on;
      if (va && on) {
        const place = placeInterior({ x: va.left, y: va.top, width: va.width, height: va.height }, { width, height });
        inner.position.set(...place.position);
        inner.scale.set(...place.scale);
        interiorInk.value = place.ink;
      }
      if (on !== interiorLive.current) {
        interiorLive.current = on;
        document.documentElement.classList.toggle("interior-live", on);
      }
    }

    let mode: "head" | "helmet" = "head";
    let x = 0, y = 0, w = 0, h = 0, found = false;
    const helm = box("helmet-anchor");
    if (helm && helm.bottom > 0 && helm.top < height) {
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
        const heroTop = hero.top + window.scrollY;
        const p = MathUtils.clamp((height * 1.25 - (slot.top + slot.height / 2)) / (height * 0.75), 0, 1);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        x = MathUtils.lerp(hero.left, slot.left, e);
        y = MathUtils.lerp(Math.min(heroTop, height - hero.height), slot.top, e);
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
    const visible = found && y + h > 0 && y < height && !document.hidden;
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
    if (silhouetteRef.current) silhouetteRef.current.visible = helmetMode;
    /* Head: the box frames crown to mid-chest. Helmet: it frames the shell. */
    const scale = helmetMode ? ((h * unit) / HELMET_FRAME.height) * helmetPose.zoom : (h * unit) / HEAD_PLANE.height;
    const centre = helmetMode ? HELMET_FRAME.centreY : HEAD_PLANE.centre.y;
    const below = helmetMode ? 0 : (height - y + 48) * unit * (1 - headPose.rise);
    group.scale.setScalar(scale);
    /* The ink line: the drawing's line weight, in world (view) units. */
    outlineUniform.value = INK.ofFrameHeight * HEAD_PLANE.height * scale;
    const lift = helmetMode ? helmetPose.lift * h * unit : 0;
    group.position.set((x + w / 2 - width / 2) * unit, -(y + h / 2 - height / 2) * unit - centre * scale - below + lift, 0);
    group.rotation.y = helmetMode ? helmetPose.yaw : 0;
    neck.current.rotation.x = MathUtils.degToRad(headPose.dip);

    /* The hotspots: helmet space → world → CSS px, relative to the anchor
       box, so the DOM buttons follow the turn without reading layout. */
    const hg = helmetGroup.current;
    if (helmetMode && hg) {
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
    const dpr = state.gl.getPixelRatio();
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

    /* The ghost fades in once the head is on its hold frame (the reveal
       arms then) over the UI tier, and out for the deep dive. Opacity
       only, so it keeps the fade under reduced motion. */
    const ghostTarget = !helmetMode && reveal.enabled ? REVEAL.ghost : 0;
    const g = uniforms.uGhost;
    const gStep = (REVEAL.ghost / 0.3) * delta;
    g.value = ghostTarget > g.value ? Math.min(ghostTarget, g.value + gStep) : Math.max(ghostTarget, g.value - gStep);

    const settling = Math.abs(reveal.x - m.x) > 0.25 || Math.abs(reveal.y - m.y) > 0.25;
    if ((m.r > 0 && settling) || (target !== FULL_RADIUS && m.r !== target) || g.value !== ghostTarget) state.invalidate();
  });

  return (
    <>
      {helmet ? <HelmetInterior ref={interiorRef} asset={helmet} /> : null}
      <group ref={rig} visible={false}>
      {/* Origin: the neck pivot. */}
      <group ref={neck}>
        {/* Draw order: the head, the paint (which writes depth even where
            it is masked out), then the ink, so outside the circle only the
            ink's rim shows: the ghost. */}
        <mesh position={[HEAD_PLANE.centre.x, HEAD_PLANE.centre.y, 0]} material={headMaterial} renderOrder={-1}>
          <planeGeometry args={[HEAD_PLANE.width, HEAD_PLANE.height]} />
        </mesh>
        <group ref={helmetGroup} position={HELMET_FIT.position} rotation={HELMET_FIT.rotation} scale={HELMET_FIT.scale}>
          <group ref={silhouetteRef} visible={false}>
            {helmet ? <Helmet model={helmet.model} materials={silhouetteLine} /> : null}
            {helmet ? <Helmet model={helmet.model} materials={silhouette} /> : null}
          </group>
          {helmet ? <Helmet model={helmet.model} materials={inkMaterials} renderOrder={1} /> : null}
          {helmet && helmetMaterials ? <Helmet model={helmet.model} materials={helmetMaterials} /> : null}
        </group>
      </group>
      </group>
    </>
  );
}
