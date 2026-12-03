"use client";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

/* GSAP is registered once, here. The two brand eases mirror the CSS
   tokens --ease-out and --ease-in-out (PROMPT.md §7, tell 6):
   brand-out     for things entering or leaving
   brand-in-out  for things already on screen moving from A to B */

let registered = false;

export function setupGsap() {
  if (registered || typeof window === "undefined") return gsap;
  registered = true;
  gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText);
  CustomEase.create("brand-out", "0.16,1,0.3,1");
  CustomEase.create("brand-in-out", "0.645,0.045,0.355,1");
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
