"use client";

import type { HelmetInfo } from "./info";

/* The only part of the 3D helmet viewer in a page's first load: it waits
   for the first hover (mouse), touch or keyboard focus on a helmet, then
   imports the viewer, which imports three.js only if it may draw.

     host  the element that is hovered, dragged or focused
     art   [data-h3d-art] inside it: the box the still fills (positioned)
     plate [data-h3d-plate] inside it: the box the callouts stay inside */
export type HelmetMode = {
  /** wall and stage: hover, drag, touch, keys and callouts. tile: a mouse
      only, and no drag (its strip scrolls sideways). head: a mouse only,
      over the picture's own box (the title lies over it), no callouts. */
  kind: "wall" | "stage" | "tile" | "head";
  /** A CSS selector for the hosts inside the root; the root itself if absent. */
  hosts?: string;
  info: (host: HTMLElement) => HelmetInfo | null;
};

export function watchHelmets(root: HTMLElement, mode: HelmetMode): () => void {
  const { kind } = mode;
  let dead = false;
  const wake = (e: Event) => {
    const target = e.target as Element | null;
    const host = mode.hosts ? target?.closest<HTMLElement>(mode.hosts) : root;
    if (!host || !root.contains(host)) return;
    if (e.type === "focusin") {
      if (!host.matches(":focus-visible")) return;
    } else {
      const mouse = (e as PointerEvent).pointerType === "mouse";
      /* A touch screen that also reports mouse events is still touch. */
      if (e.type === "pointerdown" ? mouse : !mouse || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    }
    if (kind === "head") {
      const r = host.querySelector("[data-h3d-art] img")?.getBoundingClientRect();
      const { clientX: x, clientY: y } = e as PointerEvent;
      if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    }
    const info = mode.info(host);
    if (!info) return;
    const keyed = e.type === "focusin";
    /* A finger that lifts before the viewer arrives was a tap. */
    let up = false;
    if (e.type === "pointerdown") for (const t of ["pointerup", "pointercancel"]) window.addEventListener(t, () => (up = true), { once: true });
    void import("./viewer").then((v) => {
      if (dead || up || !host.isConnected) return;
      /* It may have been a passing hover while the viewer loaded. */
      if (e.type !== "pointerdown" && kind !== "head" && !host.matches(keyed ? ":focus-visible" : ":hover")) return;
      v.begin(host, info, kind, e as PointerEvent);
    });
  };
  const events = kind === "head" ? (["pointermove"] as const) : kind === "tile" ? (["pointerover"] as const) : (["pointerover", "pointerdown", "focusin"] as const);
  for (const t of events) root.addEventListener(t, wake, { passive: true });
  return () => {
    dead = true;
    for (const t of events) root.removeEventListener(t, wake);
  };
}
