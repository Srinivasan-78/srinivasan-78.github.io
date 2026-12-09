"use client";

import { D, gsap, prefersReducedMotion, setupGsap, SplitText } from "./gsap";

/* The page head's entrance after a route change (PROMPT.md §6, §7): as the
   visor lifts, the head's title lines and its lead rise into place out of
   line masks, 60 ms apart, on brand-out, and the whole entrance ends by
   600 ms (the cinematic tier). Shell calls this while the new page is
   still under the visor.

   Only on a client-side route change: the first load has the start lights
   instead, so the largest paint of a page is never held back. The text is
   real text throughout; lines are split for the moment of the entrance
   and put back after it. Reduced motion: an opacity fade, nothing moves. */

const HEADS = [
  ".page-head__title",
  ".page-head__lede",
  ".project-head__title",
  ".project-head__teaser",
  ".lost__title",
  ".lost > .lede",
].join(", ");
const STAGGER = 0.06;

export function enterPage() {
  if (typeof window === "undefined") return;
  setupGsap();
  const vh = window.innerHeight;
  const els = [...document.querySelectorAll<HTMLElement>(`#app main :is(${HEADS})`)].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top < vh && r.bottom > 0;
  });
  if (!els.length) return;
  if (prefersReducedMotion()) {
    gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: D.ui, ease: "brand-out", clearProps: "opacity" });
    return;
  }
  const splits = els.map((el) => SplitText.create(el, { type: "lines", mask: "lines", linesClass: "enter-line" }));
  const lines = splits.flatMap((s) => s.lines);
  /* A long lead has many lines: the stagger tightens so the last line still
     lands by 600 ms, and each line keeps at least the 300 ms UI tier. */
  const each = lines.length > 1 ? Math.min(STAGGER, (D.cine - D.uiOpen) / (lines.length - 1)) : 0;
  gsap.fromTo(
    lines,
    { yPercent: 110 },
    {
      yPercent: 0,
      duration: D.cine - each * (lines.length - 1),
      ease: "brand-out",
      stagger: each,
      onComplete: () => splits.forEach((s) => s.revert()),
    },
  );
}
