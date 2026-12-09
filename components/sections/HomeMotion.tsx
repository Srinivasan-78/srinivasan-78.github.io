"use client";

import { useEffect } from "react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { D, gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { getShell } from "@/lib/shell/store";
import { warmImages } from "@/lib/shell/warm";

/* Scroll motion for the server-rendered home sections. Every section
   reads fine with none of this: the resting markup is the no-JS and
   reduced-motion version, and this file only adds movement on top.

   - signature: drawn with DrawSVG as it scrolls through the viewport
   - carousel (3D path): the row travels with the page scroll and bends
     with scroll velocity; elsewhere it stays a native swipe row
   - every section: images decoded ahead of arrival (lib/shell/warm.ts)
   - track: a sticky strip that travels sideways, 1.6 px per px scrolled
   - split: ON / OFF slide in from opposite sides; head ↔ helmet crossfade
   - resume: the visor opens

   Pinned stages use CSS position: sticky, not ScrollTrigger pins, so the
   order these triggers are created in never matters. */

const TRACK_SPEED = 1.6;
/* The tile height TRACK_SPEED was tuned at (24rem). Taller tiles on larger
   screens travel proportionally faster, so the pinned scroll stays the
   same number of tiles long. */
const TRACK_TILE = 384;
const VISOR_SLIT = "polygon(6% 47%, 94% 47%, 98% 53%, 2% 53%)";
const VISOR_OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

export default function HomeMotion() {
  useEffect(() => {
    setupGsap();
    gsap.registerPlugin(DrawSVGPlugin);
    const mm = gsap.matchMedia();
    /* With or without motion: decode each section's images before it arrives. */
    const unwarm = warmImages(document.querySelectorAll("main section"));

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
        /* The bend is written to each card's own transform. Driving every
           card from one inherited CSS variable on the row restyled the whole
           row on every scroll frame (motion-craft §1, step 4). */
        const cards = [...row.querySelectorAll<HTMLElement>(".carousel__item")];
        const state = { bend: 0 };
        let shown = "";
        const bendTo = gsap.quickTo(state, "bend", {
          duration: 0.4,
          ease: "brand-out",
          onUpdate: () => {
            const t = `perspective(1200px) rotateY(${state.bend.toFixed(2)}deg)`;
            if (t === shown) return;
            shown = t;
            for (const c of cards) c.style.transform = t;
          },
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
          for (const c of cards) c.style.removeProperty("transform");
        });
      }

      const track = document.querySelector<HTMLElement>("[data-track]");
      const strip = track?.querySelector<HTMLElement>(".track__strip");
      if (track && strip) {
        track.classList.add("is-live");
        const travel = () => Math.max(0, strip.offsetWidth - window.innerWidth);
        const band = track.parentElement;
        /* The strip moves TRACK_SPEED px sideways per px scrolled. At 1:1 this
           one section took about 6,300 px of the page; the reference pace for
           a photo strip is closer to half that.
           --track-band is the graphite above the centred strip (the sticky
           stage is its offset parent); the statement above and the split
           below trim their padding by it (app/home.css). */
        const size = () => {
          const tile = strip.querySelector<HTMLElement>(".tile__frame")?.offsetHeight ?? TRACK_TILE;
          const speed = TRACK_SPEED * Math.max(1, tile / TRACK_TILE);
          track.style.setProperty("--travel", `${Math.round(travel() / speed)}px`);
          band?.style.setProperty("--track-band", `${Math.max(0, strip.offsetTop)}px`);
        };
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
          },
        });
        undo.push(() => {
          ScrollTrigger.removeEventListener("refreshInit", size);
          track.classList.remove("is-live");
          track.style.removeProperty("--travel");
          band?.style.removeProperty("--track-band");
        });
      }

      const split = document.querySelector<HTMLElement>("[data-split]");
      if (split) {
        const enter = { opacity: 0, duration: D.cine, ease: "brand-out", scrollTrigger: { trigger: split, start: "top 65%", once: true } };
        gsap.from(split.querySelector(".split__half--on .split__title"), { xPercent: -30, ...enter });
        gsap.from(split.querySelector(".split__half--off .split__title"), { xPercent: 30, ...enter });
        /* Head → helmet: one timed crossfade, played when the art reaches
           the middle of the screen and reversed on the way back up, so no
           half-faded double exposure ever rests on screen. */
        const art = split.querySelector(".split__art");
        gsap
          .timeline({ scrollTrigger: { trigger: art, start: "center 55%", toggleActions: "play none none reverse" } })
          /* The helmet render includes the suit, so only it fades: the head
             stays at full opacity underneath and nothing dips mid-fade. */
          .fromTo(split.querySelector(".split__helmet"), { opacity: 0 }, { opacity: 1, ease: "brand-in-out", duration: D.cine }, 0)
          /* A brief blur at the midpoint, so it reads as one change and not a double exposure. */
          .fromTo(art, { filter: "blur(0px)" }, { filter: "blur(2px)", ease: "brand-in-out", duration: D.cine / 2, yoyo: true, repeat: 1 }, 0);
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
      unwarm();
    };
  }, []);
  return null;
}
