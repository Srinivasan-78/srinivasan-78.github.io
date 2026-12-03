"use client";

import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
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
   frame, and this component unmounts. */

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

  return (
    <div className="stage" aria-hidden="true">
      <Canvas
        frameloop="demand"
        dpr={tier === "reduced" ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: 30, position: [0, 0, 10], near: 0.1, far: 50 }}
      >
        <ContextGuard />
        <ambientLight intensity={0.55} />
        <directionalLight position={[2.5, 3, 5]} intensity={2.4} />
        <directionalLight position={[-3.5, 2, -4]} intensity={1.6} color="#c9d6f2" />
        <HeadRig />
      </Canvas>
    </div>
  );
}
