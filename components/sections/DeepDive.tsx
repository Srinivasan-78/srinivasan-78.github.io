"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import Odometer from "@/components/ui/Odometer";
import { gsap, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { HELMET_34 } from "@/lib/hero/helmet34";
import { type DiveCamera, DIVE_LENGTH, diveCameraAt, onDiveCameraEdit } from "@/lib/hero/theatre";
import { FIGURES, setVisor, SPOTS_OUT, visorPose } from "@/lib/hero/visorTrack";
import { headFrame, helmetPose, hotspotScreen, onHotspots, touchHeadPose } from "@/lib/shell/head";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { getLenis } from "@/lib/shell/scroll";
import { useHoldReveal } from "@/lib/shell/useHoldReveal";
import { hiss } from "@/lib/shell/audio";
import "./hud.css";

/* Section 6 (§10): the helmet deep dive, the peak of the page.

   1. The #78 helmet turns to a three-quarter view as you scroll. Outside
      the reveal circle it is a dark silhouette; inside, the livery shows
      (the same persistent reveal as the hero). Seven hotspots, one per
      skill domain, sit above it.
   2. The visor dive: the helmet swings to face us as the key light paints
      its livery in, five red lights come on in the visor, go out, and the
      camera goes through the glass, past the eye port, and down onto the
      steering wheel, whose display boots with the four figures on it. All
      of it is scrubbed: the scroll is the clock, both ways.

   3D path: the canvas helmet follows #helmet-anchor (HeadRig, helmet
   mode); this component drives helmetPose and the visor's cues
   (lib/hero/visorTrack.ts), and moves the wheel, which the canvas draws
   itself round. 2D path: the cel three-quarter view from
   scripts/helmet-svg.ts, then the same beats in layers (DivePort).
   The camera moves come from the Theatre keyframes (lib/hero/theatre.ts).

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
};

/* 2D path: where each hotspot sits on the three-quarter view
   (public/img/helmets/s78-34*.svg), in % of its box, in SKILL_DOMAINS
   order; the places the 3D view shows them at rest, generated with the
   view by scripts/helmet-svg.ts. The 3D path projects its anchors
   (lib/hero/hotspots.ts) instead. */
const SPOTS = HELMET_34.spots;
const SPOTS_PHONE = HELMET_34.spotsPhone;
const OVERLAY = "hotspot";

type Pt = { x: number; y: number };
function inTriangle(p: Pt, a: Pt, b: Pt, c: Pt) {
  const s = (u: Pt, v: Pt, w: Pt) => (u.x - w.x) * (v.y - w.y) - (v.x - w.x) * (u.y - w.y);
  const d1 = s(p, a, b);
  const d2 = s(p, b, c);
  const d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

/* The dive's DOM layers, set from the visor's cues each scroll: transforms
   and opacity only. The wheel rises into the camera and its display boots
   behind a cover that lifts with the scan line. */
function diveLayers(el: HTMLElement) {
  const get = (s: string) => el.querySelector<HTMLElement>(s);
  const hud = get(".dive__hud");
  const wheel = get(".wheel");
  const cover = get(".wheel__cover");
  const scan = get(".wheel__scan");
  const all = [hud, wheel, cover, scan];
  return {
    show() {
      const { land, boot } = visorPose;
      const away = 1 - land;
      if (hud) hud.style.opacity = Math.min(1, land * 6).toFixed(3);
      if (wheel) wheel.style.transform = `translate3d(0, ${(away * 46).toFixed(2)}svh, 0) scale(${(1 - 0.54 * away).toFixed(4)})`;
      if (cover) cover.style.transform = `scaleY(${(1 - boot).toFixed(4)})`;
      if (scan) {
        scan.style.transform = `translate3d(0, ${(boot * 100).toFixed(2)}%, 0)`;
        scan.style.opacity = boot > 0 && boot < 1 ? "1" : "0";
      }
    },
    clear() {
      for (const l of all) l?.removeAttribute("style");
    },
  };
}

export default function DeepDive({ domains, stats }: Props) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const circle = useRef<SVGCircleElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const [js, setJs] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [hinted, setHinted] = useState(false);
  /* The chip under the pointer or keyboard focus (phones): its numbered dot lights up. */
  const [hot, setHot] = useState<string | null>(null);
  const live = useRef({ active: null as string | null, pinned: false, leave: null as Pt | null, timer: 0 });

  useHoldReveal(stage, svg, circle, hint, HELMET_34);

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
      let dived = false;
      /* The hotspots belong to the resting helmet: once the dive starts
         (the wind-up before the swing) they fade out, leave the tab order
         and close any open card, and the livery's circle goes with them;
         scrolling back brings them back. */
      let spotsOff = false;
      const toggleSpots = (next: boolean) => {
        if (next === spotsOff) return;
        spotsOff = next;
        helmetPose.reveal = !next;
        el.toggleAttribute("data-spots-off", next);
        el.querySelectorAll<HTMLElement>(".dive__spots, .dive__chips").forEach((list) => {
          list.inert = next;
        });
        if (!next) return;
        /* Close a hover card; a pinned one closes through its history entry.
           Going back restores the scroll position the card was opened at,
           which would pull the page up out of the dive: put it back where
           it was when the entry popped. */
        if (live.current.pinned) {
          const keep = () => {
            const y = window.scrollY;
            requestAnimationFrame(() => {
              if (Math.abs(window.scrollY - y) < 2) return;
              const lenis = getLenis();
              if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
              else window.scrollTo(0, y);
            });
          };
          window.addEventListener("popstate", keep, { once: true });
          dismissOverlay(OVERLAY);
          /* If no history entry popped, the listener must not catch a later Back. */
          window.setTimeout(() => window.removeEventListener("popstate", keep), 1000);
        } else {
          setActive(null);
        }
      };
      /* The display is up: its figures roll, once each time it is reached. */
      const dive = (next: boolean) => {
        if (next === dived) return;
        dived = next;
        el.toggleAttribute("data-dived", next);
        if (next) el.dataset.odo = "rolled";
        else delete el.dataset.odo;
      };
      const layers = diveLayers(el);
      const camera = (c: DiveCamera) => {
        helmetPose.yaw = c.yaw;
        helmetPose.zoom = c.zoom;
        helmetPose.lift = c.lift;
        setVisor(visorPose.at, c);
        touchHeadPose();
      };
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => show(self.progress),
        onRefresh: (self) => show(self.progress),
      });
      /* Scroll → sequence position, linear: the easing is in the camera's
         keyframes and the visor's cues. */
      function show(p: number) {
        visorPose.at = p;
        camera(diveCameraAt(p * DIVE_LENGTH));
        layers.show();
        if (p > SPOTS_OUT.off) toggleSpots(true);
        else if (p < SPOTS_OUT.on) toggleSpots(false);
        if (p > FIGURES.on) dive(true);
        else if (p < FIGURES.off) dive(false);
      }
      /* Development: live edits from the Theatre studio. */
      onDiveCameraEdit(camera);
      return () => {
        onDiveCameraEdit(null);
        st.kill();
        layers.clear();
        Object.assign(helmetPose, { yaw: 0, zoom: 1, lift: 0, reveal: true });
        setVisor(0, { pitch: 0, reach: 0 }, false);
        el.classList.remove("is-live");
        el.removeAttribute("data-dived");
        el.removeAttribute("data-spots-off");
        el.querySelectorAll<HTMLElement>(".dive__spots, .dive__chips").forEach((list) => {
          list.inert = false;
        });
        delete el.dataset.odo;
      };
    });
    return () => {
      mm.revert();
      forgetOverlay(OVERLAY);
    };
  }, []);

  /* --- The open card, beside its hotspot (1280 px and up) ---
     The card sits outside the helmet's box on the hotspot's side, its
     middle level with the hotspot, clamped inside the stage, and never over
     another hotspot's label: it moves past the labels on that side, then
     tries the other side, then slides up or down; failing all that, it
     takes the place that covers the least, and the hotspot tracker turns
     any label it still covers to the other side of its dot. The card is
     placed against the labels' natural sides, not the turned ones, so the
     two never chase each other. Positions are in the stage's
     space: the helmet's offset there plus the hotspot's point in the helmet
     box (projected from 3D, or the SPOTS % on the 2D path), and the label
     boxes come from the widths and sides the hotspot tracker caches, so
     nothing is read from layout while the helmet turns. */
  const cards = useRef<HTMLDivElement>(null);
  const layout = useRef({ wide: false, hl: 0, ht: 0, hw: 0, hh: 0, sw: 0, sh: 0, cw: 0, ch: 0, top: 0, gl: 16, gr: 16 });
  type Box = { l: number; r: number; t: number; b: number };
  const labels = useRef({ widths: [] as number[], natural: [] as boolean[], card: null as Box | null });
  const domainIds = useRef(domains.map((d) => d.id));
  const placeCard = useCallback((id: string | null = live.current.active) => {
    const el = cards.current;
    const L = layout.current;
    const i = domainIds.current.indexOf(id ?? "");
    if (!el || !L.wide || i < 0) {
      labels.current.card = null;
      return;
    }
    const at = (k: number) =>
      hotspotScreen.live ? hotspotScreen.points[k] : { x: (SPOTS[k][0] / 100) * L.hw, y: (SPOTS[k][1] / 100) * L.hh, facing: 1 };
    /* Every shown hotspot's box (dot and label), stage space, padded. */
    const pad = 16;
    const boxes: { l: number; r: number; t: number; b: number }[] = [];
    domainIds.current.forEach((_, k) => {
      const p = at(k);
      if (p.facing < 0.5) return;
      const w = labels.current.widths[k] ?? 0;
      const x = L.hl + p.x;
      const y = L.ht + p.y;
      const flip = labels.current.natural[k] ?? false;
      boxes.push({ l: (flip ? x - 24 - w : x - 24) - pad, r: (flip ? x + 24 : x + 24 + w) + pad, t: y - 24 - pad, b: y + 24 + pad });
    });
    const overlap = (x: number, y: number) =>
      boxes.reduce((sum, bx) => {
        const w = Math.min(x + L.cw, bx.r) - Math.max(x, bx.l);
        const h = Math.min(y + L.ch, bx.b) - Math.max(y, bx.t);
        return w > 0 && h > 0 ? sum + w * h : sum;
      }, 0);
    /* Inside the page gutters, so the card never passes the content edge. */
    const clampX = (x: number) => Math.min(Math.max(x, L.gl), L.sw - L.cw - L.gr);
    const clampY = (y: number) => Math.min(Math.max(y, L.top), L.sh - L.ch - 16);
    const pt = at(i);
    const gap = 24;
    const y0 = clampY(L.ht + pt.y - L.ch / 2);
    const rows = (y: number) => boxes.filter((bx) => bx.b > y && bx.t < y + L.ch);
    /* A side: just past the helmet, and past any label reaching out that way. */
    const sideX = (right: boolean, y: number) => {
      const near = rows(y);
      return right
        ? Math.max(L.hl + L.hw + gap, ...near.map((bx) => bx.r))
        : Math.min(L.hl - gap - L.cw, ...near.map((bx) => bx.l - L.cw));
    };
    const first = pt.x >= L.hw / 2;
    const tries: [number, number][] = [];
    for (const right of [first, !first]) {
      tries.push([sideX(right, y0), y0]);
      for (const bx of boxes) {
        for (const y of [clampY(bx.b), clampY(bx.t - L.ch)]) tries.push([sideX(right, y), y]);
      }
    }
    let best: [number, number] = [clampX(tries[0][0]), y0];
    let bestCost = Infinity;
    for (const [tx, ty] of tries) {
      const x = clampX(tx);
      /* Labels weigh most, then the helmet itself, then distance moved. */
      const onHelmet = Math.max(0, Math.min(x + L.cw, L.hl + L.hw) - Math.max(x, L.hl)) * L.ch;
      const cost = overlap(x, ty) * 4 + onHelmet + Math.abs(x - tx) + Math.abs(ty - y0) * 0.5;
      if (cost < bestCost) {
        bestCost = cost;
        best = [x, ty];
      }
    }
    el.style.translate = `${best[0].toFixed(1)}px ${best[1].toFixed(1)}px`;
    labels.current.card = { l: best[0], r: best[0] + L.cw, t: best[1], b: best[1] + L.ch };
  }, []);
  const measureCard = useCallback(() => {
    const el = cards.current;
    const helm = el?.parentElement?.querySelector<HTMLElement>(".dive__helmet");
    const stageEl = stage.current;
    if (!el || !helm || !stageEl) return;
    const L = layout.current;
    L.wide = window.matchMedia("(min-width: 1280px)").matches && el.dataset.float !== undefined;
    const pad = getComputedStyle(stageEl);
    Object.assign(L, {
      hl: helm.offsetLeft,
      ht: helm.offsetTop,
      hw: helm.offsetWidth,
      hh: helm.offsetHeight,
      sw: stageEl.clientWidth,
      sh: stageEl.clientHeight,
      cw: el.offsetWidth,
      ch: el.offsetHeight,
      top: parseFloat(pad.paddingTop) || 0,
      gl: parseFloat(pad.paddingLeft) || 16,
      gr: parseFloat(pad.paddingRight) || 16,
    });
    if (!L.wide) el.style.removeProperty("translate");
  }, []);
  useLayoutEffect(() => {
    if (!js) return;
    measureCard();
    placeCard(active);
  }, [js, active, measureCard, placeCard]);
  useEffect(() => {
    const onResize = () => {
      measureCard();
      placeCard();
    };
    window.addEventListener("resize", onResize, { passive: true });
    const off = onHotspots(() => {
      if (live.current.active) placeCard();
    });
    return () => {
      window.removeEventListener("resize", onResize);
      off();
    };
  }, [measureCard, placeCard]);

  /* --- Hotspots on the 3D helmet ---
     HeadRig projects the seven points each frame (lib/hero/hotspots.ts);
     here they become transforms. Label widths are measured on mount and
     resize only, never in the loop. A label sits on the side away from the
     visor's centre line, and flips when it would leave the viewport. */
  const spots = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = spots.current;
    if (!list) return;
    const items = Array.from(list.children) as HTMLLIElement[];
    const buttons = items.map((li) => li.querySelector<HTMLElement>(".spot"));
    const widths = items.map(() => 0);
    let viewW = window.innerWidth;
    const flips = items.map(() => false);
    const natural = items.map(() => false);
    labels.current = { widths, natural, card: null };
    const measure = () => {
      viewW = window.innerWidth;
      items.forEach((li, i) => {
        widths[i] = li.querySelector<HTMLElement>(".spot__label")?.offsetWidth ?? 0;
      });
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    const off = onHotspots(() => {
      if (!hotspotScreen.live) {
        if (list.dataset.tracked === undefined) return;
        delete list.dataset.tracked;
        items.forEach((li) => {
          li.style.transform = "";
          li.style.opacity = "";
          delete li.dataset.away;
        });
        buttons.forEach((b, i) => {
          b?.removeAttribute("data-flip");
          flips[i] = false;
        });
        return;
      }
      list.dataset.tracked = "";
      const { points, visorX } = hotspotScreen;
      const originX = headFrame.x;
      const sides = points.map((pt, i) => {
        let left = pt.x < visorX - 1;
        const reach = 24 + widths[i];
        if (!left && originX + pt.x + reach > viewW - 8) left = true;
        else if (left && originX + pt.x - reach < 8) left = false;
        return left;
      });
      /* Two labels on the same side and the same line: the lower one goes
         to the other side if that is free. */
      points.forEach((a, i) => {
        points.forEach((b, j) => {
          if (j <= i || sides[i] !== sides[j] || a.facing < 0.5 || b.facing < 0.5) return;
          if (Math.abs(a.y - b.y) > 34) return;
          const [ax, bx] = [a.x, b.x];
          const apart = sides[i] ? Math.max(ax, bx) - widths[ax > bx ? j : i] - 24 > Math.min(ax, bx) : Math.min(ax, bx) + widths[ax < bx ? i : j] + 24 < Math.max(ax, bx);
          if (!apart) {
            const k = a.y > b.y ? i : j;
            sides[k] = !sides[k];
          }
        });
      });
      /* An open card that could not avoid a label: that label turns to the
         other side of its dot if that side is clear of the card. */
      sides.forEach((side, i) => (natural[i] = side));
      const card = labels.current.card;
      if (card) {
        const L = layout.current;
        const hits = (pt: { x: number; y: number }, w: number, left: boolean) => {
          const x = L.hl + pt.x;
          const y = L.ht + pt.y;
          const l = left ? x - 24 - w : x - 24;
          const r = left ? x + 24 : x + 24 + w;
          return r > card.l && l < card.r && y + 24 > card.t && y - 24 < card.b;
        };
        points.forEach((pt, i) => {
          if (pt.facing >= 0.5 && hits(pt, widths[i], sides[i]) && !hits(pt, widths[i], !sides[i])) sides[i] = !sides[i];
        });
      }
      items.forEach((li, i) => {
        const pt = points[i];
        if (!pt) return;
        li.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0)`;
        li.style.opacity = pt.facing.toFixed(2);
        const hidden = pt.facing < 0.5;
        if (hidden) li.dataset.away = "";
        else delete li.dataset.away;
        if (flips[i] !== sides[i]) {
          flips[i] = sides[i];
          buttons[i]?.toggleAttribute("data-flip", sides[i]);
        }
      });
    });
    return () => {
      off();
      window.removeEventListener("resize", measure);
      delete list.dataset.tracked;
      items.forEach((li) => {
        li.style.removeProperty("transform");
        li.style.removeProperty("opacity");
        delete li.dataset.away;
      });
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
    onFocus: () => hiss(1, 0.012, 5000) /* tick */,
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") hiss(1, 0.012, 5000);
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
  const chipProps = (id: string) => {
    const base = spotProps(id);
    const cool = () => setHot((h) => (h === id ? null : h));
    return {
      ...base,
      onFocus: () => setHot(id),
      onBlur: cool,
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") setHot(id);
        base.onPointerEnter(e);
      },
      onPointerLeave: (e: React.PointerEvent) => {
        cool();
        base.onPointerLeave(e);
      },
    };
  };

  return (
    <section className="dive" data-theme="dark" ref={root} data-js={js || undefined} aria-labelledby="dive-title">
      <div className="dive__sticky">
        <div className="dive__stage" ref={stage}>
          <h2 className="sr-only" id="dive-title">
            Skills, by area
          </h2>
          <div className="dive__helmet" style={{ "--dive-ar": `${HELMET_34.w} / ${HELMET_34.h}` } as CSSProperties}>
            <div className="dive__anchor" id="helmet-anchor" aria-hidden="true" />
            <svg className="dive__svg" ref={svg} viewBox={`0 0 ${HELMET_34.w} ${HELMET_34.h}`} role="img" aria-label="The #78 helmet">
              <defs>
                <radialGradient id="dive-soft">
                  <stop offset="0.8" stopColor="#fff" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
                <mask id="dive-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={HELMET_34.w} height={HELMET_34.h}>
                  <circle ref={circle} cx={HELMET_34.w / 2} cy={HELMET_34.h / 2} r="0" fill="url(#dive-soft)" />
                </mask>
              </defs>
              {/* The cel three-quarter view (scripts/helmet-svg.ts): a dark
                  silhouette, and the livery inside the reveal circle. */}
              <image href={HELMET_34.dark} width={HELMET_34.w} height={HELMET_34.h} />
              <image href={HELMET_34.livery} width={HELMET_34.w} height={HELMET_34.h} mask="url(#dive-mask)" />
            </svg>
            <ul className="dive__spots" ref={spots} data-hinted={hinted || undefined}>
              {domains.map((domain, i) => (
                <li key={domain.id} data-hot={hot === domain.id || undefined} style={{ "--x": `${SPOTS[i][0]}%`, "--y": `${SPOTS[i][1]}%`, "--xp": `${SPOTS_PHONE[i][0]}%`, "--yp": `${SPOTS_PHONE[i][1]}%` } as CSSProperties}>
                  {/* The name holds the number too: on phones the number is
                      the only visible text (WCAG 2.5.3, label in name). */}
                  <button className="spot" aria-label={`${i + 1}. ${domain.label}`} {...spotProps(domain.id)}>
                    {/* Phones: the dot carries the number of its chip below. */}
                    <span className="spot__dot" aria-hidden="true">
                      <span className="spot__num">{i + 1}</span>
                    </span>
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
              targets never overlap on a small helmet (§12). Each chip carries
              its dot's number (decorative: the name stays the domain), and
              hovering or focusing one lights its dot. */}
          <ul className="dive__chips">
            {domains.map((domain, i) => (
              <li key={domain.id}>
                <button className="tab dive__chip" {...chipProps(domain.id)} data-text={domain.label} data-on={active === domain.id || undefined} data-hot={hot === domain.id || undefined}>
                  <span className="dive__chip-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  {domain.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="dive__cards" ref={cards} data-float={js || undefined}>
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
          {/* The onboard display (hud.css): a bezel round the four figures,
              a 15-light rev bar and three sector minis that light in turn
              as the dive runs on (CSS scroll timeline), and a DRS tag that
              opens once the bar is full. Decoration only: the figures are
              the content. The cover and the scan line are its boot. */}
          <div className="wheel">
            <div className="wheel__bar" aria-hidden="true">
              <span className="wheel__sectors">
                {[0, 1, 2].map((s) => (
                  <span key={s} className="wheel__sector" style={{ "--s": s } as CSSProperties}>
                    S{s + 1}
                  </span>
                ))}
              </span>
              <span className="wheel__revs">
                {Array.from({ length: 15 }, (_, i) => (
                  <span key={i} className="wheel__led" style={{ "--i": i } as CSSProperties} />
                ))}
              </span>
              <span className="wheel__drs">DRS</span>
            </div>
            <dl className="hud">
              {stats.map((stat, i) => (
                <div key={stat.label} className="hud__stat" style={{ "--n": i } as CSSProperties}>
                  <dt className="label">
                    <span className="hud__ch" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {stat.label}
                  </dt>
                  <dd className="hud__value">
                    <Odometer value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="wheel__boot" aria-hidden="true">
              <span className="wheel__cover" />
              <span className="wheel__scan" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
