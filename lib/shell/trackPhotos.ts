"use client";

import { gsap, ScrollTrigger, setupGsap } from "./gsap";

/* The photo strip on the pinned track (v14): each of Srinivasan's photos
   is greyscale at rest and turns full colour as it nears the middle of the
   screen, while the picture slides a little inside its frame (parallax).

   The resting strip (no script, reduced motion) gets the same colour change
   from a CSS scroll timeline (app/home.css). The pinned strip moves by
   transform, which scroll timelines cannot see, so this reads the strip's
   x from GSAP (HomeMotion's scrub tween) on each tick while the track is on
   screen and writes one opacity and one transform per photo. Layout is
   measured only on ScrollTrigger refresh. Reduced motion: never runs, so
   no parallax; the CSS timeline still does the colour. */

/** Parallax travel either side of centre, as a share of the frame's width. */
const DRIFT = 0.05;

export function trackPhotos(): () => void {
  setupGsap();
  const track = document.querySelector<HTMLElement>("[data-track]");
  const strip = track?.querySelector<HTMLElement>(".track__strip");
  if (!track || !strip) return () => {};
  const photos = [...strip.querySelectorAll<HTMLElement>("[data-photo]")].map((el) => ({
    frame: el.querySelector<HTMLElement>(".tile__frame")!,
    layer: el.querySelector<HTMLElement>(".tile__photo")!,
    mono: el.querySelector<HTMLElement>(".tile__mono")!,
    centre: 0,
    width: 0,
    shown: "",
  }));
  if (!photos.length) return () => {};
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    let half = window.innerWidth / 2;
    /* Each photo's on-screen centre with the strip at x = 0: its rect now,
       less the strip's current shift. Horizontal only, so the page's
       vertical scroll never matters. */
    const measure = () => {
      half = window.innerWidth / 2;
      const x = Number(gsap.getProperty(strip, "x")) || 0;
      for (const p of photos) {
        const r = p.frame.getBoundingClientRect();
        p.width = r.width;
        p.centre = r.left + r.width / 2 - x;
      }
      for (const p of photos) p.shown = "";
    };
    const frame = () => {
      if (!track.classList.contains("is-live")) return;
      const x = Number(gsap.getProperty(strip, "x")) || 0;
      for (const p of photos) {
        /* -1 at the left edge of the screen, 0 in the middle, 1 at the right. */
        const d = gsap.utils.clamp(-1, 1, (p.centre + x - half) / half);
        /* Full colour across the middle third, greyscale from 70% out. */
        const grey = gsap.utils.clamp(0, 1, (Math.abs(d) - 0.3) / 0.4);
        const key = `${grey.toFixed(3)}|${d.toFixed(3)}`;
        if (key === p.shown) continue;
        p.shown = key;
        p.mono.style.opacity = grey.toFixed(3);
        p.layer.style.transform = `translate3d(${(-d * DRIFT * p.width).toFixed(1)}px, 0, 0)`;
      }
    };
    const run = (on: boolean) => (on ? gsap.ticker.add(frame) : gsap.ticker.remove(frame));
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    const st = ScrollTrigger.create({
      trigger: track,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => run(self.isActive),
      onRefresh: () => frame(),
    });
    if (st.isActive) run(true);
    frame();
    return () => {
      run(false);
      st.kill();
      ScrollTrigger.removeEventListener("refresh", measure);
      for (const p of photos) {
        p.mono.style.removeProperty("opacity");
        p.layer.style.removeProperty("transform");
      }
    };
  });
  return () => mm.revert();
}
