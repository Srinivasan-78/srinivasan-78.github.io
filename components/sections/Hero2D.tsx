"use client";

import { useEffect, useRef } from "react";
import { D, gsap, prefersReducedMotion } from "@/lib/shell/gsap";
import { onRevealChange, REVEAL, reveal } from "@/lib/shell/reveal";
import { safeStorage, STORAGE } from "@/lib/shell/store";

/* The hero head on the 2D path (PROMPT.md §12): phones, lite mode, no WebGL,
   and visitors without JavaScript. No WebGL context is created here.

   Part A draws the placeholder bust and the #78 helmet as flat SVG. The
   final version plays 24 frames rendered from the scan and uses the SVG
   helmet from scripts/helmet-svg.ts; both arrive with the Phase 2 scripts
   and Part B's scan, and replace the two <g> groups below.

   Livery reveal: press and hold on the head for 300 ms and the helmet shows
   in a 120 px circle under the finger (an SVG mask); lifting hides it.
   There are no swipe gestures, so nothing fights scrolling. The hint shows
   once, on the first touch (sessionStorage s78-hint). */

const VIEW = { w: 400, h: 500 };

export default function Hero2D() {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const circle = useRef<SVGCircleElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = root.current;
    const svgEl = svg.current;
    const c = circle.current;
    if (!el || !svgEl || !c) return;
    const rm = prefersReducedMotion();
    let timer = 0;
    let start: { x: number; y: number } | null = null;
    let shown = false;

    const place = (x: number, y: number) => {
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return 1;
      const p = new DOMPoint(x, y).matrixTransform(ctm.inverse());
      c.setAttribute("cx", String(p.x));
      c.setAttribute("cy", String(p.y));
      return 1 / ctm.a; // user units per CSS px
    };
    const setRadius = (r: number, ms: number) => {
      gsap.to(c, { attr: { r }, duration: rm ? 0 : ms / 1000, ease: "brand-out", overwrite: "auto" });
    };
    const show = (x: number, y: number) => {
      shown = true;
      setRadius(REVEAL.radius2d * place(x, y), REVEAL.growMs);
    };
    const hide = () => {
      window.clearTimeout(timer);
      start = null;
      if (!shown) return;
      shown = false;
      if (!reveal.full) setRadius(0, REVEAL.shrinkMs);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        const store = safeStorage("session");
        if (hint.current && !store?.getItem(STORAGE.hint)) {
          store?.setItem(STORAGE.hint, "1");
          gsap
            .timeline()
            .fromTo(hint.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: D.ui, ease: "brand-out" })
            .to(hint.current, { autoAlpha: 0, duration: D.ui, ease: "brand-out" }, "+=2.4");
        }
      }
      start = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => start && show(start.x, start.y), REVEAL.holdMs);
    };
    const onMove = (e: PointerEvent) => {
      if (shown) {
        place(e.clientX, e.clientY);
      } else if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
        hide(); // a scroll or a drag, not a hold
      }
    };
    const onContext = (e: Event) => e.preventDefault(); // no image menu on a long press

    const offFull = onRevealChange(() => {
      if (reveal.full) {
        c.setAttribute("cx", String(VIEW.w / 2));
        c.setAttribute("cy", String(VIEW.h / 2));
        setRadius(VIEW.h, REVEAL.growMs);
      } else if (!shown) {
        setRadius(0, REVEAL.shrinkMs);
      }
    });

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", hide);
    el.addEventListener("pointercancel", hide);
    el.addEventListener("pointerleave", hide);
    el.addEventListener("contextmenu", onContext);
    return () => {
      window.clearTimeout(timer);
      offFull();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", hide);
      el.removeEventListener("pointercancel", hide);
      el.removeEventListener("pointerleave", hide);
      el.removeEventListener("contextmenu", onContext);
    };
  }, []);

  return (
    <div className="hero2d" ref={root} id="hero-2d">
      <svg ref={svg} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} role="img" aria-label="Placeholder bust, standing in for Srinivasan's head scan">
        <defs>
          <radialGradient id="hero2d-soft">
            <stop offset="0.8" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="hero2d-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW.w} height={VIEW.h}>
            <circle ref={circle} cx={VIEW.w / 2} cy={VIEW.h / 2} r="0" fill="url(#hero2d-soft)" />
          </mask>
        </defs>
        <g className="hero2d__bust">
          <path d="M40 500c0-70 50-112 118-124h84c68 12 118 54 118 124Z" />
          <rect x="166" y="318" width="68" height="84" rx="24" />
          <ellipse cx="200" cy="210" rx="92" ry="124" />
        </g>
        <g className="hero2d__helmet" mask="url(#hero2d-mask)">
          <path className="hero2d__shell" d="M82 214c0-84 52-142 118-142s118 58 118 142c0 62-22 112-52 132H134c-30-20-52-70-52-132Z" />
          <path className="hero2d__visor" d="M100 196c0-12 10-22 22-22h156c12 0 22 10 22 22v24c0 20-16 36-36 36H136c-20 0-36-16-36-36Z" />
          <rect className="hero2d__stripe" x="190" y="72" width="20" height="102" />
          <rect className="hero2d__stripe" x="190" y="256" width="20" height="90" />
        </g>
      </svg>
      <p className="hero2d__hint" ref={hint}>
        Hold to see the helmet.
      </p>
    </div>
  );
}
