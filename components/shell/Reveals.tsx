"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { D, gsap, prefersReducedMotion, setupGsap, SplitText } from "@/lib/shell/gsap";

/* The highlighter reveal (PROMPT.md §7). Every `[data-reveal]` eyebrow or
   heading enters once, when it first comes into view: each line is covered
   by a solid tint bar that scales away to the right, staggered per line.

   The text is real text throughout. Lines are split only for the moment of
   the reveal and put back afterwards, so resizing never meets stale line
   breaks, and SplitText keeps the label for screen readers. Anything
   already on screen when the page arrives is left alone; reduced motion
   and no-JS show the text as written. */
export default function Reveals() {
  const pathname = usePathname();
  useEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    setupGsap();
    const live = new Set<{ revert: () => void }>();
    const play = (el: HTMLElement) => {
      el.dataset.rv = "live";
      const split = SplitText.create(el, { type: "lines", linesClass: "rv-line" });
      live.add(split);
      gsap.fromTo(
        split.lines,
        { "--rv": 1 },
        {
          "--rv": 0,
          duration: D.cine,
          ease: "brand-out",
          stagger: 0.08,
          onComplete: () => {
            split.revert();
            live.delete(split);
            el.dataset.rv = "done";
          },
        },
      );
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          play(entry.target as HTMLElement);
        }
      },
      { threshold: 0.2 },
    );
    const frame = requestAnimationFrame(() => {
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>("#app [data-reveal]:not([data-rv])").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh && rect.bottom > 0) {
          el.dataset.rv = "done";
          return;
        }
        el.dataset.rv = "wait";
        io.observe(el);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      live.forEach((s) => s.revert());
      document.querySelectorAll<HTMLElement>("#app [data-rv]").forEach((el) => delete el.dataset.rv);
    };
  }, [pathname]);
  return null;
}
