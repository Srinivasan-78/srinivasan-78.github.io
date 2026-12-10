"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import TrackGlyph from "@/components/rive/TrackGlyph";
import { D, gsap, prefersReducedMotion, setupGsap, SplitText } from "@/lib/shell/gsap";
import { HEAD_POSE, headPose, touchHeadPose } from "@/lib/shell/head";
import { setReveal } from "@/lib/shell/reveal";
import { getShell } from "@/lib/shell/store";
import Hero2D from "./Hero2D";

/* Home section 1 (PROMPT.md §10.1), intensity 9: who he is, #78, and the
   resume one click away (the nav's Resume button).

   The signature moment: as the gantry rush ends the head rises into frame
   (600 ms), dips 2° and plays the look-up frames from his clip into the
   camera (900 ms, starting 150 ms in), and as the eyes meet the camera SRINIVASAN slams in, characters
   masked up, last letters landing after the first. Then everything holds
   still: no cursor following, no idle motion.

   Staging: only one thing moves for attention at a time. The eyebrow, chip
   and Latest ship card fade in place after the name has landed.

   Composition: the bill (role, number, name) is set over the portrait, and
   the portrait stands on the bottom edge of the screen, its suit running
   off it. Nothing is set over the suit, which has lettering of its own.
   The portrait's size is --fig (app/globals.css), shared by both paths.

   Hero budget (§8): one button (Resume, in the nav) and three links (S78,
   the menu, Latest ship). The "Show helmet" toggle is a control. */

export type LatestShip = {
  slug: string;
  title: string;
  /** ISO date and its display form, both resolved at build time. */
  date: string;
  dateLabel: string;
  kind: "release" | "push";
};

export default function Hero({ ship }: { ship: LatestShip | null }) {
  const root = useRef<HTMLElement>(null);
  const [helmet, setHelmet] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setupGsap();
    const lockup = el.querySelector<HTMLElement>(".lockup");
    const quiet = el.querySelectorAll<HTMLElement>("[data-hero-quiet]");
    const head2d = el.querySelector<HTMLElement>(".hero2d__frame");
    const settle = () => {
      Object.assign(headPose, { rise: 1, look: 1, dip: 0 });
      touchHeadPose();
    };

    /* Already past the loader (a route change back to home), or reduced
       motion: the final pose, with no entrance. */
    if (getShell().loader === "done" || prefersReducedMotion() || !lockup) {
      settle();
      return;
    }

    const ctx = gsap.context(() => {
      const split = SplitText.create(lockup, { type: "chars", mask: "chars", aria: "none" });
      Object.assign(headPose, { rise: 0, look: 0, dip: 0 });
      gsap.set(split.chars, { yPercent: 110 });
      gsap.set(quiet, { opacity: 0 });
      if (head2d) gsap.set(head2d, { yPercent: 40, opacity: 0 });

      const lookAt = HEAD_POSE.lookDelayMs / 1000;
      const landed = lookAt + HEAD_POSE.lookMs / 1000;
      const tl = gsap.timeline({ paused: true, onComplete: () => split.revert() });
      tl.to(headPose, { rise: 1, duration: HEAD_POSE.riseMs / 1000, ease: "brand-out", onUpdate: touchHeadPose }, 0)
        /* Anticipation: a 2° dip about the neck, released as frame 1 shows. */
        .to(headPose, { dip: HEAD_POSE.dipDeg, duration: lookAt, ease: "brand-out", onUpdate: touchHeadPose }, 0)
        .to(headPose, { dip: 0, duration: D.ui, ease: "brand-out", onUpdate: touchHeadPose }, lookAt)
        /* Linear: the clip's frames carry their own easing. */
        .to(headPose, { look: 1, duration: HEAD_POSE.lookMs / 1000, ease: "none", onUpdate: touchHeadPose }, lookAt)
        /* The name lands as the eyes meet the camera. */
        .to(split.chars, { yPercent: 0, duration: D.cine, ease: "brand-out", stagger: 0.03 }, landed - 0.25)
        .to(quiet, { opacity: 1, duration: D.ui, ease: "brand-out", stagger: 0.06 }, landed + 0.45);
      if (head2d) tl.to(head2d, { yPercent: 0, opacity: 1, duration: HEAD_POSE.riseMs / 1000, ease: "brand-out", clearProps: "transform" }, 0);

      const play = () => tl.play();
      window.addEventListener("s78:revealed", play, { once: true });
      return () => window.removeEventListener("s78:revealed", play);
    }, el);

    return () => {
      ctx.revert();
      settle();
    };
  }, []);

  /* Keyboard path to the livery: focusing the toggle shows the whole
     helmet; activating it again hides it. */
  const showHelmet = (next: boolean) => {
    setHelmet(next);
    setReveal({ full: next });
  };

  return (
    <section className="hero" ref={root} data-theme="dark" aria-labelledby="hero-title">
      <div className="hero__sticky">
        <h1 className="sr-only" id="hero-title">
          Srinivasan Vijayaraghavan, Site Reliability &amp; AI Engineer
        </h1>
        <div className="hero__head-anchor" id="head-anchor" aria-hidden="true" />
        <Hero2D />
        <div className="hero__bill">
          <div className="hero__meta">
            <p className="eyebrow" data-hero-quiet>
              SRE &amp; AI Engineer · on track since 2021
            </p>
            <p className="hero__number" data-hero-quiet>
              <span className="sr-only">Driver number </span>78
            </p>
            <p className="chip" data-hero-quiet>
              <span className="chip__dot" aria-hidden="true" />
              Open to SRE &amp; AI roles
            </p>
          </div>
          <p className="lockup" aria-hidden="true">
            SRINIVASAN
          </p>
        </div>
        <button
          type="button"
          className="helmet-toggle"
          /* The label says what activating it does ("Show helmet" / "Hide
             helmet"), so no aria-pressed: a changing label plus a pressed
             state reads as "Hide helmet, pressed" (ARIA APG). */
          onFocus={() => showHelmet(true)}
          onBlur={() => showHelmet(false)}
          onClick={() => showHelmet(!helmet)}
        >
          {/* Says what activating it will do: focus already shows the
              helmet, so the first press hides it. */}
          {helmet ? "Hide helmet" : "Show helmet"}
        </button>
        {ship ? (
          <Link href={`/projects/${ship.slug}/`} className="ship" data-hero-quiet>
            <TrackGlyph className="ship__glyph" round={0} />
            <span className="eyebrow ship__eyebrow">Latest ship</span>
            <span className="ship__name">
              {/* The space is outside the date, so a narrow card breaks there. */}
              {ship.title}{" "}
              <span className="ship__date">
                {"· "}
                <span className="sr-only">{ship.kind === "release" ? "released " : "updated "}</span>
                <time dateTime={ship.date}>{ship.dateLabel}</time>
              </span>
            </span>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
