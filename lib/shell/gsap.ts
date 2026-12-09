"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

/* GSAP is registered once, here. The two brand eases mirror the CSS
   tokens --ease-out and --ease-in-out (PROMPT.md §7, tell 6):
   brand-out     for things entering or leaving
   brand-in-out  for things already on screen moving from A to B

   Both are plain cubic-béziers, so they are solved here exactly, the way
   the browser solves the CSS tokens, instead of through CustomEase, which
   would add ~5 KB gzip (it brings GSAP's SVG path utilities) to home. */

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const x = (t: number) => ((ax * t + bx) * t + cx) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const y = (t: number) => ((ay * t + by) * t + cy) * t;
  return (p: number) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let t = p;
    for (let i = 0; i < 8; i++) {
      const err = x(t) - p;
      if (Math.abs(err) < 1e-7) return y(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = p;
    while (hi - lo > 1e-7) {
      if (x(t) < p) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return y(t);
  };
}

let registered = false;

export function setupGsap() {
  if (registered || typeof window === "undefined") return gsap;
  registered = true;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.registerEase("brand-out", cubicBezier(0.16, 1, 0.3, 1));
  gsap.registerEase("brand-in-out", cubicBezier(0.645, 0.045, 0.355, 1));
  gsap.defaults({ ease: "brand-out", duration: 0.3 });
  return gsap;
}

export { gsap, ScrollTrigger, SplitText };

/** Durations in seconds, from the two tiers in §7. */
export const D = {
  press: 0.15,
  ui: 0.2,
  uiOpen: 0.3,
  cine: 0.6,
  cineLong: 0.9,
} as const;

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
