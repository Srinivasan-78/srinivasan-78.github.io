"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import Odometer from "@/components/ui/Odometer";
import { gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { helmetPose, touchHeadPose } from "@/lib/shell/head";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { useHoldReveal } from "@/lib/shell/useHoldReveal";

/* Section 6 (§10): the helmet deep dive, the peak of the page.

   1. The #78 helmet turns to a three-quarter view as you scroll. Outside
      the reveal circle it is a dark silhouette; inside, the livery shows
      (the same persistent reveal as the hero). Seven hotspots, one per
      skill domain, sit above it.
   2. The visor dive: the view goes through the visor into a HUD whose four
      stats roll into place.

   3D path: the canvas helmet follows #helmet-anchor (HeadRig, helmet
   mode); this component drives helmetPose. 2D path: the SVG helmet below,
   with press-and-hold. Both paths use the 2D visor zoom for now (a visor
   shape scaling up over 900 ms); the Theatre camera dolly through the real
   visor mesh needs the fitted helmet and is a Part B task.

   Without JavaScript the hotspot cards are native <details>, the HUD is a
   plain block under the helmet, and nothing is sticky. */

export type DiveDomain = {
  id: string;
  label: string;
  description: string;
  skills: { name: string; project?: { slug: string; title: string } }[];
};

type Props = {
  domains: DiveDomain[];
  stats: { label: string; value: number }[];
  /** The brand livery, drawn in code (lib/livery.ts), for the 2D helmet. */
  helmet: { svg: string; shell: string; visor: string; view: { w: number; h: number } };
};

/* Where each hotspot sits on the helmet, in % of its box, in SKILL_DOMAINS
   order. PLACEHOLDER positions for the placeholder helmet; Part B places
   them on the fitted model. */
const SPOTS: [number, number][] = [
  [50, 9],
  [21, 30],
  [79, 27],
  [15, 60],
  [60, 49],
  [85, 62],
  [46, 89],
];
const OVERLAY = "hotspot";
const YAW = 0.62; // the three-quarter turn, radians

type Pt = { x: number; y: number };
function inTriangle(p: Pt, a: Pt, b: Pt, c: Pt) {
  const s = (u: Pt, v: Pt, w: Pt) => (u.x - w.x) * (v.y - w.y) - (v.x - w.x) * (u.y - w.y);
  const d1 = s(p, a, b);
  const d2 = s(p, b, c);
  const d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

export default function DeepDive({ domains, stats, helmet }: Props) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const circle = useRef<SVGCircleElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const [js, setJs] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [hinted, setHinted] = useState(false);
  const live = useRef({ active: null as string | null, pinned: false, leave: null as Pt | null, timer: 0 });

  useHoldReveal(stage, svg, circle, hint, helmet.view);

  useEffect(() => {
    live.current.active = active;
    live.current.pinned = pinned;
  }, [active, pinned]);

  /* --- Scroll: the turn, then the dive --- */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setJs(true);
    setupGsap();
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      el.classList.add("is-live");
      el.dataset.odo = "ready";
      let dived = false;
      const dive = (next: boolean) => {
        if (next === dived) return;
        dived = next;
        helmetPose.reveal = !next;
        el.toggleAttribute("data-dived", next);
        if (next) {
          /* Close a hover card; a pinned one closes through its history entry. */
          if (live.current.pinned) dismissOverlay(OVERLAY);
          else setActive(null);
        }
        gsap.killTweensOf([el, helmetPose]);
        if (next) {
          gsap
            .timeline({ onUpdate: touchHeadPose })
            /* Anticipation: a small pull back before the move in (§7). */
            .to(helmetPose, { zoom: 0.97, duration: 0.12, ease: "brand-out" })
            .to(helmetPose, { zoom: 2.6, duration: 0.9, ease: "brand-in-out" });
          gsap.to(el, {
            "--dive": 1,
            duration: 0.9,
            delay: 0.12,
            ease: "brand-in-out",
            onComplete: () => {
              el.dataset.odo = "rolled";
            },
          });
        } else {
          gsap.to(helmetPose, { zoom: 1, duration: 0.6, ease: "brand-out", onUpdate: touchHeadPose });
          gsap.to(el, { "--dive": 0, duration: 0.6, ease: "brand-out" });
        }
      };
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          /* First half: the turn. Then the dive, with a little hysteresis. */
          helmetPose.yaw = gsap.utils.clamp(0, 1, self.progress / 0.45) * YAW;
          touchHeadPose();
          if (self.progress > 0.52) dive(true);
          else if (self.progress < 0.46) dive(false);
        },
      });
      return () => {
        st.kill();
        gsap.killTweensOf([el, helmetPose]);
        Object.assign(helmetPose, { yaw: 0, zoom: 1, reveal: true });
        el.classList.remove("is-live");
        el.removeAttribute("data-dived");
        delete el.dataset.odo;
        el.style.removeProperty("--dive");
      };
    });
    return () => {
      mm.revert();
      forgetOverlay(OVERLAY);
    };
  }, []);

  /* --- Hotspot cards --- */
  const closeHover = useCallback(() => {
    window.clearTimeout(live.current.timer);
    live.current.timer = 0;
    if (!live.current.pinned) setActive(null);
  }, []);

  const pin = useCallback((id: string) => {
    const state = live.current;
    if (state.pinned && state.active === id) {
      dismissOverlay(OVERLAY);
      return;
    }
    setActive(id);
    if (!state.pinned) {
      setPinned(true);
      openOverlay(OVERLAY, () => {
        setPinned(false);
        setActive(null);
      });
    }
  }, []);

  /* The safe triangle (§10): from where the pointer left the hotspot to the
     open card's two nearest corners. Inside it the card stays open and
     neighbouring hotspots do not steal it; outside, it closes after 300 ms. */
  const safe = useCallback((p: Pt) => {
    const state = live.current;
    const card = root.current?.querySelector<HTMLElement>(".skill-card[open]");
    if (!card || !state.leave) return false;
    const r = card.getBoundingClientRect();
    if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) return true;
    const nearX = Math.abs(state.leave.x - r.left) < Math.abs(state.leave.x - r.right) ? r.left : r.right;
    return inTriangle(p, state.leave, { x: nearX, y: r.top }, { x: nearX, y: r.bottom });
  }, []);

  useEffect(() => {
    if (!active || pinned) return;
    const state = live.current;
    const onMove = (e: PointerEvent) => {
      const overSpot = (e.target as Element | null)?.closest?.(`[data-spot="${state.active}"]`);
      if (overSpot || safe({ x: e.clientX, y: e.clientY })) {
        window.clearTimeout(state.timer);
        state.timer = 0;
      } else if (!state.timer) {
        state.timer = window.setTimeout(closeHover, 300);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeHover();
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(state.timer);
      state.timer = 0;
    };
  }, [active, pinned, safe, closeHover]);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismissOverlay(OVERLAY);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pinned]);

  const spotProps = (id: string) => ({
    type: "button" as const,
    "data-spot": id,
    "aria-expanded": active === id,
    "aria-controls": `skill-${id}`,
    onClick: () => pin(id),
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || live.current.pinned) return;
      setHinted(true);
      if (live.current.active && live.current.active !== id && safe({ x: e.clientX, y: e.clientY })) return;
      window.clearTimeout(live.current.timer);
      live.current.timer = 0;
      setActive(id);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") live.current.leave = { x: e.clientX, y: e.clientY };
    },
  });

  return (
    <section className="dive" data-theme="dark" ref={root} data-js={js || undefined} aria-labelledby="dive-title">
      <div className="dive__sticky">
        <div className="dive__stage" ref={stage}>
          <h2 className="sr-only" id="dive-title">
            Skills, by area
          </h2>
          <div className="dive__helmet">
            <div className="dive__anchor" id="helmet-anchor" aria-hidden="true" />
            <svg
              className="dive__svg"
              ref={svg}
              viewBox={`0 0 ${helmet.view.w} ${helmet.view.h}`}
              role="img"
              aria-label="The #78 helmet"
              data-placeholder="helmet-svg"
            >
              <defs>
                <radialGradient id="dive-soft">
                  <stop offset="0.8" stopColor="#fff" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <mask id="dive-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={helmet.view.w} height={helmet.view.h}>
                  <circle ref={circle} cx={helmet.view.w / 2} cy={helmet.view.h / 2} r="0" fill="url(#dive-soft)" />
                </mask>
              </defs>
              <path className="dive__sil" d={helmet.shell} />
              <path className="dive__sil-visor" d={helmet.visor} />
              <g mask="url(#dive-mask)" dangerouslySetInnerHTML={{ __html: helmet.svg }} />
            </svg>
            <ul className="dive__spots" data-hinted={hinted || undefined}>
              {domains.map((domain, i) => (
                <li key={domain.id} style={{ "--x": `${SPOTS[i][0]}%`, "--y": `${SPOTS[i][1]}%` } as CSSProperties}>
                  <button className="spot" aria-label={domain.label} {...spotProps(domain.id)}>
                    <span className="spot__dot" aria-hidden="true" />
                    <span className="spot__label">{domain.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <p className="hero2d__hint dive__hint" ref={hint}>
            Hold to see the helmet.
          </p>
          {/* Below 768 px the same seven also sit here as chips, so 48 px
              targets never overlap on a small helmet (§12). */}
          <ul className="dive__chips">
            {domains.map((domain) => (
              <li key={domain.id}>
                <button className="tab" {...spotProps(domain.id)} data-text={domain.label} data-on={active === domain.id || undefined}>
                  {domain.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="dive__cards">
            {domains.map((domain) => (
              <details key={domain.id} className="skill-card" id={`skill-${domain.id}`} open={js ? active === domain.id : undefined}>
                <summary className="skill-card__summary">{domain.label}</summary>
                <div className="skill-card__body">
                  <h3 className="skill-card__title">{domain.label}</h3>
                  <p className="skill-card__desc">{domain.description}</p>
                  <ul className="skill-card__list">
                    {domain.skills.map((skill) => (
                      <li key={skill.name}>
                        <span>{skill.name}</span>
                        {skill.project ? (
                          <Link href={`/projects/${skill.project.slug}/`} className="skill-card__proof">
                            Proof: {skill.project.title}
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {pinned && active === domain.id ? (
                    <button type="button" className="icon-btn skill-card__close" aria-label="Close" onClick={() => dismissOverlay(OVERLAY)}>
                      <Icon name="x" size={20} />
                    </button>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </div>
        <div className="dive__hud">
          <h3 className="sr-only">By the numbers</h3>
          <dl className="hud">
            {stats.map((stat, i) => (
              <div key={stat.label} className="hud__stat" style={{ "--n": i } as CSSProperties}>
                <dt className="label">{stat.label}</dt>
                <dd className="hud__value">
                  <Odometer value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
