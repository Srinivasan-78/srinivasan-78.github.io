"use client";

import { type RefObject, useEffect } from "react";
import { D, gsap, prefersReducedMotion } from "@/lib/shell/gsap";
import { onRevealChange, REVEAL, reveal } from "@/lib/shell/reveal";
import { safeStorage, STORAGE } from "@/lib/shell/store";

/* The livery reveal on the 2D path (PROMPT.md §12), shared by the hero and
   the helmet deep dive so it is one effect with one set of numbers.

   Press and hold on `root` for 300 ms and the helmet shows in a 120 px
   circle under the finger: `circle` is the <circle> of an SVG <mask> inside
   `svg`, and this animates its radius and moves its centre. Lifting the
   finger hides it. A move of more than 10 px before the hold completes is
   a scroll, not a hold. The keyboard toggle (reveal.full) opens the mask
   fully. The hint is a visible chip ("Hold to reveal") until the first
   hold completes; then it fades and stays gone for the session
   (sessionStorage s78-hint). */
export function useHoldReveal(
  root: RefObject<HTMLElement | null>,
  svg: RefObject<SVGSVGElement | null>,
  circle: RefObject<SVGCircleElement | null>,
  hint: RefObject<HTMLElement | null>,
  view: { w: number; h: number },
) {
  useEffect(() => {
    const el = root.current;
    const svgEl = svg.current;
    const c = circle.current;
    const tip = hint.current;
    if (!el || !svgEl || !c) return;
    const rm = prefersReducedMotion();
    let timer = 0;
    let start: { x: number; y: number } | null = null;
    let shown = false;
    const store = safeStorage("session");
    if (tip && store?.getItem(STORAGE.hint)) tip.setAttribute("data-seen", "");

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
      if (tip && !tip.hasAttribute("data-seen")) {
        tip.setAttribute("data-seen", "");
        store?.setItem(STORAGE.hint, "1");
        gsap.to(tip, { autoAlpha: 0, duration: D.ui, ease: "brand-out", overwrite: true });
      }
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
        c.setAttribute("cx", String(view.w / 2));
        c.setAttribute("cy", String(view.h / 2));
        setRadius(view.h, REVEAL.growMs);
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
  }, [root, svg, circle, hint, view.w, view.h]);
}
