"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { type Group, type Material, MathUtils, MeshStandardMaterial, Vector3 } from "three";
import { assets } from "@/lib/shell/assets";
import { headFrame, headPose, helmetPose, onHeadPose } from "@/lib/shell/head";
import { onRevealChange, REVEAL, reveal } from "@/lib/shell/reveal";
import PlaceholderBust, { BUST } from "./PlaceholderBust";
import PlaceholderHelmet from "./PlaceholderHelmet";

/* The head, the #78 helmet on its neck pivot, and the livery reveal.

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
/* The helmet alone, in the bust's units: what the deep-dive box frames. */
const HELMET_FRAME = { height: 1.36, centreY: 0.78 } as const;

/* One uniform set for every helmet material: there is one canvas and one
   reveal circle, so this lives at module level and is written each frame. */
const uniforms = { uReveal: { value: new Vector3(0, 0, 0) }, uEdge: { value: REVEAL.edge as number } };

/* The body, and the helmet's dark silhouette for the deep dive, where the
   livery shows only inside the circle. Module level for the same reason:
   one rig, and the frame loop toggles their visibility. */
const plain = {
  skin: new MeshStandardMaterial({ color: "#98a1b0", roughness: 0.85 }),
  shell: new MeshStandardMaterial({ color: "#171b22", roughness: 0.6, metalness: 0.2 }),
  visor: new MeshStandardMaterial({ color: "#07090c", roughness: 0.2, metalness: 0.6 }),
};
const silhouette = { shell: plain.shell, visor: plain.visor, stripe: plain.shell };

export default function HeadRig() {
  const { gl, scene, camera, invalidate } = useThree();
  const rig = useRef<Group>(null);
  const neck = useRef<Group>(null);
  
  const mask = useRef({ x: 0, y: 0, r: 0, seeded: false });
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  /* Every helmet material goes through here once. */
  const masked = useMemo(
    () =>
      <T extends Material>(material: T): T => {
        material.transparent = true;
        material.onBeforeCompile = (shader) => {
          shader.uniforms.uReveal = uniforms.uReveal;
          shader.uniforms.uEdge = uniforms.uEdge;
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform vec3 uReveal;\nuniform float uEdge;")
            .replace(
              "#include <dithering_fragment>",
              `#include <dithering_fragment>
              float s78d = distance(gl_FragCoord.xy, uReveal.xy);
              float s78m = 1.0 - smoothstep(uReveal.z - uEdge, uReveal.z, s78d);
              if (s78m <= 0.003) discard;
              gl_FragColor.a *= s78m;`,
            );
        };
        return material;
      },
    [],
  );

  const helmetMaterials = useMemo(
    () => ({
      shell: masked(new MeshStandardMaterial({ color: "#f2f4f7", roughness: 0.32, metalness: 0.1 })),
      visor: masked(new MeshStandardMaterial({ color: "#07090c", roughness: 0.12, metalness: 0.7 })),
      stripe: masked(new MeshStandardMaterial({ color: "#1f6fff", roughness: 0.4, metalness: 0.1 })),
    }),
    [masked],
  );
  const silhouetteRef = useRef<Group>(null);
  useEffect(() => () => Object.values(helmetMaterials).forEach((m) => m.dispose()), [helmetMaterials]);

  useEffect(() => {
    assets.register({ id: "head", label: "Loading head", run: () => Promise.resolve() });
    assets.register({
      id: "shaders",
      label: "Compiling shaders",
      run: async () => {
        /* compileAsync polls KHR_parallel_shader_compile; without the
           extension the synchronous compile is the same work. */
        if (gl.extensions.has("KHR_parallel_shader_compile")) await gl.compileAsync(scene, camera);
        else gl.compile(scene, camera);
        invalidate();
      },
    });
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
      if (hero && slot) {
        const p = MathUtils.clamp((height * 1.25 - (slot.top + slot.height / 2)) / (height * 0.75), 0, 1);
        const e = p * p * (3 - 2 * p);
        x = MathUtils.lerp(hero.left, slot.left, e);
        y = MathUtils.lerp(hero.top, slot.top, e);
        w = MathUtils.lerp(hero.width, slot.width, e);
        h = MathUtils.lerp(hero.height, slot.height, e);
        found = true;
      } else if (hero) {
        ({ left: x, top: y, width: w, height: h } = hero);
        found = true;
      }
    }
    const visible = found && y + h > 0 && y < height && !document.hidden;
    group.visible = visible;
    reveal.enabled = visible && (mode === "head" || helmetPose.reveal);
    Object.assign(headFrame, { x, y, w, h, visible, mode });
    if (!visible) return;

    const cam = state.camera as typeof state.camera & { fov: number };
    const worldH = 2 * cam.position.z * Math.tan(MathUtils.degToRad(cam.fov) / 2);
    const unit = worldH / height;
    const helmetMode = mode === "helmet";
    plain.skin.visible = !helmetMode;
    if (silhouetteRef.current) silhouetteRef.current.visible = helmetMode;
    /* Head: the box frames crown to mid-chest. Helmet: it frames the shell. */
    const scale = helmetMode ? ((h * unit) / HELMET_FRAME.height) * helmetPose.zoom : (h * unit) / BUST.height;
    const centre = helmetMode ? HELMET_FRAME.centreY : BUST.centreY;
    const below = helmetMode ? 0 : (height - y + 48) * unit * (1 - headPose.rise);
    group.scale.setScalar(scale);
    group.position.set((x + w / 2 - width / 2) * unit, -(y + h / 2 - height / 2) * unit - centre * scale - below, 0);
    group.rotation.y = helmetMode ? helmetPose.yaw : 0;
    neck.current.rotation.x = MathUtils.degToRad(headPose.pitch);

    /* The reveal circle, in drawing-buffer pixels (origin bottom-left). */
    const m = mask.current;
    const dpr = state.gl.getPixelRatio();
    const target = !reveal.enabled ? 0 : reveal.full ? FULL_RADIUS : reveal.over ? REVEAL.radius3d : 0;
    if (!m.seeded || reducedMotion || m.r === 0) {
      m.x = reveal.x;
      m.y = reveal.y;
      m.seeded = true;
    } else {
      const k = 1 - Math.pow(1 - REVEAL.damping, delta * 60);
      m.x += (reveal.x - m.x) * k;
      m.y += (reveal.y - m.y) * k;
    }
    if (target === FULL_RADIUS || m.r > REVEAL.radius3d) {
      m.r = target === FULL_RADIUS ? FULL_RADIUS : REVEAL.radius3d;
    }
    if (target !== FULL_RADIUS) {
      const step = (REVEAL.radius3d / ((target > m.r ? REVEAL.growMs : REVEAL.shrinkMs) / 1000)) * delta;
      m.r = reducedMotion ? target : target > m.r ? Math.min(target, m.r + step) : Math.max(target, m.r - step);
    }
    uniforms.uReveal.value.set(m.x * dpr, (height - m.y) * dpr, m.r * dpr);
    uniforms.uEdge.value = REVEAL.edge * dpr;

    const settling = Math.abs(reveal.x - m.x) > 0.25 || Math.abs(reveal.y - m.y) > 0.25;
    if ((m.r > 0 && settling) || (target !== FULL_RADIUS && m.r !== target)) state.invalidate();
  });

  return (
    <group ref={rig} visible={false}>
      <PlaceholderBust neckRef={neck} skin={plain.skin}>
        <group ref={silhouetteRef} visible={false}>
          <PlaceholderHelmet materials={silhouette} />
        </group>
        <PlaceholderHelmet materials={helmetMaterials} />
      </PlaceholderBust>
    </group>
  );
}
