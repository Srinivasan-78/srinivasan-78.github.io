"use client";

import { useEffect, useRef } from "react";
import { createRoot, extend, useThree } from "@react-three/fiber";
import { AmbientLight, CylinderGeometry, DirectionalLight, Group, Mesh, SphereGeometry } from "three";
import { expectedTasks } from "@/components/loader/LoaderController";
import { assets } from "@/lib/shell/assets";
import { headFrame } from "@/lib/shell/head";
import { reveal, setReveal } from "@/lib/shell/reveal";
import { getShell, setShell } from "@/lib/shell/store";
import usePerfTier from "@/lib/usePerfTier";
import HeadRig from "./HeadRig";

/* The one WebGL canvas (PROMPT.md §6, §15): fixed, full viewport, behind the
   page, mounted by the shell on the 3D path only. It renders on demand:
   a frame is drawn when the pose, the pointer, the scroll position or the
   size changes, and never while the head is offscreen or the tab is hidden.
   If the context is lost the shell switches to the 2D path in the same
   frame, and this component unmounts.

   The canvas is set up with fiber's createRoot, not its <Canvas>: <Canvas>
   registers the whole three.js namespace, which keeps every geometry,
   loader and helper in the bundle. Here only the classes the scene uses
   as JSX are registered, so the rest is dropped (§15 home budget). The
   canvas takes no pointer events, so fiber's event layer is left out too.
   A new JSX element in the scene (a <boxGeometry>, say) must be added to
   this list. */
extend({ AmbientLight, CylinderGeometry, DirectionalLight, Group, Mesh, SphereGeometry });

function ContextGuard() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setShell({ path: "2d" });
      if (getShell().loader !== "done") assets.expect(expectedTasks("2d"));
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [gl]);
  return null;
}

export default function Stage() {
  const tier = usePerfTier();
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    /* A fresh <canvas> per mount: a fiber root cannot be reused after it
       is unmounted, and effects run twice in development. */
    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    el.append(canvas);
    const root = createRoot(canvas);
    let dead = false;
    let drawn = false;
    const configure = () =>
      root
        .configure({
          frameloop: "demand",
          dpr: tier === "reduced" ? [1, 1.5] : [1, 2],
          gl: { antialias: true, alpha: true, powerPreference: "high-performance" },
          camera: { fov: 30, position: [0, 0, 10], near: 0.1, far: 50 },
          size: { width: el.clientWidth, height: el.clientHeight, top: 0, left: 0 },
        })
        .then(() => {
          if (dead || drawn) return;
          drawn = true;
          root.render(
            <>
              <ContextGuard />
              <ambientLight intensity={0.55} />
              <directionalLight position={[2.5, 3, 5]} intensity={2.4} />
              <directionalLight position={[-3.5, 2, -4]} intensity={1.6} color="#c9d6f2" />
              <HeadRig />
            </>,
          );
        })
        .catch(() => {
          /* No renderer: the same outcome as a lost context. */
          if (dead) return;
          setShell({ path: "2d" });
          if (getShell().loader !== "done") assets.expect(expectedTasks("2d"));
        });
    void configure();
    const watch = new ResizeObserver(() => {
      if (!dead && el.clientWidth && el.clientHeight) void configure();
    });
    watch.observe(el);
    return () => {
      dead = true;
      watch.disconnect();
      root.unmount();
      canvas.remove();
    };
  }, [tier]);

  /* The reveal circle follows a fine pointer while it is over the head.
     The canvas itself takes no pointer events (it sits behind the page), so
     the test is against the head's DOM anchor. */
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const shell = getShell();
      if (!headFrame.visible || shell.loader !== "done" || shell.menuOpen) {
        if (reveal.over) setReveal({ over: false });
        return;
      }
      /* An ellipse inside the box the rig is following this frame. */
      const f = headFrame;
      const nx = (e.clientX - (f.x + f.w / 2)) / (f.w * (f.mode === "helmet" ? 0.5 : 0.42));
      const ny = (e.clientY - (f.y + f.h / 2)) / (f.h * 0.5);
      const over = nx * nx + ny * ny <= 1;
      if (over || reveal.over) setReveal({ x: e.clientX, y: e.clientY, over });
    };
    const onLeave = () => {
      if (reveal.over) setReveal({ over: false });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <div className="stage" aria-hidden="true" ref={stage} />;
}
