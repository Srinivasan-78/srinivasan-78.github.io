"use client";

import { useEffect } from "react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { D, gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { getShell } from "@/lib/shell/store";

/* Scroll motion for the server-rendered home sections. Every section
   reads fine with none of this: the resting markup is the no-JS and
   reduced-motion version, and this file only adds movement on top.

   - signature: drawn with DrawSVG as it scrolls through the viewport
   - carousel (3D path): the row travels with the page scroll and bends
     with scroll velocity; elsewhere it stays a native swipe row
   - track: a sticky strip that travels sideways 1:1 with the scroll, the
     background running graphite → off-white
   - split: ON / OFF slide in from opposite sides; head ↔ helmet crossfade
   - resume: the visor opens

   Pinned stages use CSS position: sticky, not ScrollTrigger pins, so the
   order these triggers are created in never matters. */

const VISOR_SLIT = "polygon(6% 47%, 94% 47%, 98% 53%, 2% 53%)";
const VISOR_OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

export default function HomeMotion() {
  useEffect(() => {
    setupGsap();
    gsap.registerPlugin(DrawSVGPlugin);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const undo: (() => void)[] = [];

      gsap.utils.toArray<SVGPathElement>("[data-draw] path").forEach((path) => {
        gsap.fromTo(
          path,
          { drawSVG: "0%" },
          { drawSVG: "100%", ease: "none", scrollTrigger: { trigger: path, start: "top 85%", end: "top 35%", scrub: true } },
        );
      });

      const carousel = document.querySelector<HTMLElement>("[data-carousel]");
      const row = carousel?.querySelector<HTMLElement>(".carousel__track");
      if (carousel && row && getShell().path === "3d") {
        carousel.classList.add("is-scrub");
        const state = { bend: 0 };
        const bendTo = gsap.quickTo(state, "bend", {
          duration: 0.4,
          ease: "brand-out",
          onUpdate: () => row.style.setProperty("--bend", state.bend.toFixed(2)),
        });
        const settle = () => bendTo(0);
        ScrollTrigger.addEventListener("scrollEnd", settle);
        gsap.to(row, {
          x: () => -Math.max(0, row.offsetWidth - carousel.clientWidth),
          ease: "none",
          scrollTrigger: {
            trigger: carousel,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => bendTo(gsap.utils.clamp(-6, 6, self.getVelocity() / -400)),
          },
        });
        undo.push(() => {
          ScrollTrigger.removeEventListener("scrollEnd", settle);
          carousel.classList.remove("is-scrub");
          row.style.removeProperty("--bend");
        });
      }

      const track = document.querySelector<HTMLElement>("[data-track]");
      const strip = track?.querySelector<HTMLElement>(".track__strip");
      if (track && strip) {
        track.classList.add("is-live");
        const travel = () => Math.max(0, strip.offsetWidth - window.innerWidth);
        const size = () => track.style.setProperty("--travel", `${travel()}px`);
        size();
        ScrollTrigger.addEventListener("refreshInit", size);
        gsap.to(strip, {
          x: () => -travel(),
          ease: "none",
          scrollTrigger: {
            trigger: track,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              /* The colour crosses quickly through the middle, where neither
                 text colour would have contrast, and the theme flips there. */
              track.style.setProperty("--p", gsap.utils.clamp(0, 1, (self.progress - 0.4) / 0.2).toFixed(3));
              const theme = self.progress > 0.5 ? "light" : "dark";
              if (track.dataset.theme === theme) return;
              track.classList.add("theme-switching");
              track.dataset.theme = theme;
              requestAnimationFrame(() => track.classList.remove("theme-switching"));
              window.dispatchEvent(new Event("s78:theme"));
            },
          },
        });
        undo.push(() => {
          ScrollTrigger.removeEventListener("refreshInit", size);
          track.classList.remove("is-live");
          track.dataset.theme = "dark";
          track.style.removeProperty("--travel");
          track.style.removeProperty("--p");
        });
      }

      const split = document.querySelector<HTMLElement>("[data-split]");
      if (split) {
        const enter = { opacity: 0, duration: D.cine, ease: "brand-out", scrollTrigger: { trigger: split, start: "top 65%", once: true } };
        gsap.from(split.querySelector(".split__half--on .split__title"), { xPercent: -30, ...enter });
        gsap.from(split.querySelector(".split__half--off .split__title"), { xPercent: 30, ...enter });
        gsap
          .timeline({ scrollTrigger: { trigger: split, start: "top 45%", end: "bottom 70%", scrub: true } })
          .fromTo(split.querySelector(".split__head"), { opacity: 1 }, { opacity: 0, ease: "none", duration: 1 }, 0)
          .fromTo(split.querySelector(".split__helmet"), { opacity: 0 }, { opacity: 1, ease: "none", duration: 1 }, 0)
          /* A brief blur at the midpoint, so it reads as one change and not a double exposure. */
          .fromTo(split.querySelector(".split__art"), { filter: "blur(0px)" }, { filter: "blur(2px)", ease: "none", duration: 0.5, yoyo: true, repeat: 1 }, 0);
      }

      gsap.utils.toArray<HTMLElement>("[data-visor-open]").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: VISOR_SLIT },
          { clipPath: VISOR_OPEN, duration: D.cine, ease: "brand-out", clearProps: "clipPath", scrollTrigger: { trigger: el, start: "top 80%", once: true } },
        );
      });

      return () => undo.forEach((fn) => fn());
    });

    /* The track and the sticky stages above have just changed the page's
       height, after earlier siblings measured their triggers. Measure again,
       now and whenever the content height changes (fonts, images, filters). */
    ScrollTrigger.refresh();
    let height = document.body.scrollHeight;
    let timer = 0;
    const watch = new ResizeObserver(() => {
      if (document.body.scrollHeight === height) return;
      height = document.body.scrollHeight;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    watch.observe(document.body);

    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      mm.revert();
    };
  }, []);
  return null;
}
