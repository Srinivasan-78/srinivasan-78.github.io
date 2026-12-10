"use client";

import type Lenis from "lenis";

/* The one scroll system (PROMPT.md §4): Lenis smooths, GSAP's ticker drives
   it, ScrollTrigger reads it. Under reduced motion Lenis is never created
   and the page scrolls natively. Overlays (loader, menu, later the drawer)
   lock the page through lockScroll, which counts holders so two overlays
   never unlock each other. */

let lenis: Lenis | null = null;
const holders = new Set<string>();

export function setLenis(instance: Lenis | null) {
  lenis = instance;
  if (lenis && holders.size) lenis.stop();
}

export function getLenis() {
  return lenis;
}

export function lockScroll(holder: string) {
  holders.add(holder);
  lenis?.stop();
  document.documentElement.classList.add("scroll-locked");
}

export function unlockScroll(holder: string) {
  holders.delete(holder);
  if (holders.size) return;
  lenis?.start();
  document.documentElement.classList.remove("scroll-locked");
}
