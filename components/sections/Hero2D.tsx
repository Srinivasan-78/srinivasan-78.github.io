"use client";

import { useEffect, useRef } from "react";
import { type HeadFrames, loadHeadFrames } from "@/lib/hero/frames";
import { HEAD_FRAMES } from "@/lib/hero/headFrames";

const HELMET_2D_FILE = "/img/helmets/s78-front.svg";
const HELMET_2D_GHOST = "/img/helmets/s78-ghost.svg";
import { assets } from "@/lib/shell/assets";
import { prefersReducedMotion } from "@/lib/shell/gsap";
import { headPose, onHeadPose } from "@/lib/shell/head";
import { getShell, useShell } from "@/lib/shell/store";
import { useHoldReveal } from "@/lib/shell/useHoldReveal";

/* The hero head on the 2D path (PROMPT.md §12): phones, lite mode, no WebGL,
   and visitors without JavaScript. No WebGL context is created here.

   The head is the 24-frame phone set from his clip (§13), drawn on one 2D
   canvas as the look-up plays, then held on the hold frame. Underneath, the
   hold frame is a plain <picture>: that is what shows without JavaScript,
   and it is hidden once the canvas has drawn.

   Livery reveal: press and hold on the head for 300 ms and the helmet shows
   in a 120 px circle under the finger (an SVG mask); lifting hides it. There
   are no swipe gestures, so nothing fights scrolling. A "Hold to reveal"
   chip shows until the first hold (sessionStorage s78-hint).

   The helmet is the cel-shaded front view from scripts/helmet-svg.ts, its
   outline traced from the hold frame, so it fits the head exactly. */

const VIEW = { w: HEAD_FRAMES.phone.width, h: HEAD_FRAMES.phone.height };
const HOLD = HEAD_FRAMES.phone.look[HEAD_FRAMES.phone.look.length - 1];

export default function Hero2D() {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const circle = useRef<SVGCircleElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const path = useShell((s) => s.path);

  useHoldReveal(root, svg, circle, hint, VIEW);

  useEffect(() => {
    if (path !== "2d") return;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let frames: HeadFrames | null = null;
    let shown: ImageBitmap | null = null;
    let dead = false;
    const draw = () => {
      if (!frames) return;
      const bmp = frames.at(headPose.look);
      if (bmp === shown) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      shown = bmp;
      frame.current?.classList.add("is-live");
      if (bmp === frames.hold) {
        /* On the hold frame the helmet fits the head: the ghost fades in. */
        frame.current?.classList.add("is-held");
        frames.release();
      }
    };
    const holdOnly = window.location.pathname !== "/" || getShell().loader === "done" || prefersReducedMotion();
    const load = (onProgress?: (f: number) => void) =>
      loadHeadFrames("phone", { holdOnly, onProgress }).then((f) => {
        if (dead) return f.release();
        frames = f;
        draw();
      });
    if (getShell().loader === "done") void load();
    else assets.register({ id: "frames", label: "Loading head", run: load });
    const off = onHeadPose(draw);
    return () => {
      dead = true;
      off();
    };
  }, [path]);

  return (
    <div className="hero2d" ref={root} id="hero-2d">
      <div className="hero2d__frame" ref={frame} role="img" aria-label="Srinivasan in his #78 race overalls">
        <picture className="hero2d__still">
          <source type="image/avif" srcSet={`${HOLD}.avif`} />
          <img src={`${HOLD}.webp`} width={VIEW.w} height={VIEW.h} alt="" decoding="async" />
        </picture>
        <canvas ref={canvas} className="hero2d__canvas" width={VIEW.w} height={VIEW.h} />
        <svg ref={svg} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
          <defs>
            <radialGradient id="hero2d-soft">
              <stop offset="0.8" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="hero2d-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW.w} height={VIEW.h}>
              <circle ref={circle} cx={VIEW.w / 2} cy={VIEW.h / 2} r="0" fill="url(#hero2d-soft)" />
            </mask>
          </defs>
          {/* The cel #78 helmet traced from the hold frame (scripts/helmet-svg.ts). */}
          {/* An <image>, not inline markup: the traced SVG is 15 KB of path data
              the home script budget does not need to carry. */}
          {/* The ghost: the shell's outline, faint, outside the reveal. */}
          <image className="hero2d__ghost" href={HELMET_2D_GHOST} width={VIEW.w} height={VIEW.h} />
          <image className="hero2d__helmet" href={HELMET_2D_FILE} width={VIEW.w} height={VIEW.h} mask="url(#hero2d-mask)" />
        </svg>
      </div>
      {/* The hold has no other visible cue on a phone: a chip under the
          head until the first hold. Fades in with the hero's quiet items. */}
      <p className="hero2d__hint" ref={hint} data-hero-quiet aria-hidden="true">
        Hold to reveal
      </p>
    </div>
  );
}
