"use client";

import { type CSSProperties, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Flip as FlipPlugin } from "gsap/Flip";
import Icon from "@/components/primitives/Icon";
import HelmetArt, { hasHelmetRender } from "@/components/ui/HelmetArt";
import { hiss } from "@/lib/shell/audio";
import { D, gsap, prefersReducedMotion, setupGsap } from "@/lib/shell/gsap";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { useModal } from "@/lib/shell/useModal";

/* Section 7 (§10): the Livery Wall. Every project gets its own helmet.

   - Not a uniform grid: the spans come from the server (see wallLayout).
   - Hover (fine pointer): the card's inner layer tilts up to 6°, a 1 px
     red line traces its edge, and the livery pixel-dissolves into the
     project's architecture diagram (its numbered steps when it has none).
     The diagram's markup goes in on the first hover, not with the page.
     Touch: the first tap shows the diagram, the second opens the drawer.
   - Select: a drawer (a bottom sheet on phones) with the explanation,
     stack, stats, links and the full diagram. It owns one history entry.
   - The helmet flies from the card to the drawer header on an arc.
   - Year filter: GSAP Flip glides what stays and fades what leaves. It
     shows only when the projects span two or more real years (a
     TODO(srini) placeholder year doesn't count): one year is a dead control.
   - phoneLimit: on a phone (≤ 600 px) only the first n cards show; the
     page's "See the full garage" link follows. Wider screens show all.

   Also used on /garage with every project, grouped. */

export type WallProject = {
  slug: string;
  title: string;
  group: string;
  teaser: string;
  overview: string;
  year: number | string;
  private: boolean;
  stack: string[];
  demo?: { href: string; label: string };
  repo?: { href: string; label: string };
  stats: { stars: number; language: string | null; pushed: string; pushedISO: string } | null;
  steps: { label: string; body: string }[];
  /** One inline SVG per diagram part (lib/diagram.ts). */
  diagrams: string[];
  /** The card's hover diagram (part 1, two columns), or "" for none. */
  chart: string;
  span: number;
  featured: boolean;
  offset: boolean;
};

const OVERLAY = "drawer";
const CELLS = { cols: 12, rows: 10 };

/* The hover tilt and dissolve are for a fine pointer that can hover. A
   touch screen that also reports mouse-type pointer events (an emulated
   phone, a stylus) ran the 120-cell dissolve for every card that slid
   under a resting pointer while scrolling: 50 frames over 20 ms on the
   reference phone profile. Touch keeps its tap-to-show behaviour. */
const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* Flip (the filter) and MotionPath (the drawer flight) are only needed
   once the wall is on screen, so they load as the grid nears the viewport
   instead of with home's first paint (~9 KB gzip, PROMPT.md §15). */
let wallFlip: typeof FlipPlugin | null = null;
let wallPlugins: Promise<void> | null = null;
const loadWallPlugins = () =>
  (wallPlugins ??= Promise.all([import("gsap/Flip"), import("gsap/MotionPathPlugin")]).then(([f, m]) => {
    setupGsap();
    gsap.registerPlugin(f.Flip, m.MotionPathPlugin);
    wallFlip = f.Flip;
  }));

/* The server's span pattern (lib/wall.ts) can end on a short row: 14 cards
   leave one 4-wide card beside an empty band. Walk the twelve-column rows
   the way auto-placement does (the featured card holds 6 columns of two
   rows) and close the last one: a lone card joins the row above and the
   row splits evenly; two or more cards widen to fill it. If no even split
   exists, the lone card is centred. Runs on the visible cards, so the year
   filter closes its rows too. */
function closeRows(list: WallProject[]): Map<string, { span: number; start?: number }> {
  const out = new Map(list.map((p) => [p.slug, { span: p.featured ? 6 : p.span } as { span: number; start?: number }]));
  const rows: WallProject[][] = [];
  const used: number[] = [];
  let r = 0;
  for (const p of list) {
    const span = out.get(p.slug)!.span;
    while ((used[r] ?? 0) + span > 12) r++;
    (rows[r] ??= []).push(p);
    used[r] = (used[r] ?? 0) + span;
    if (p.featured) used[r + 1] = (used[r + 1] ?? 0) + span;
  }
  const last = rows.length - 1;
  const tail = rows[last] ?? [];
  if (!tail.length || used[last] >= 12 || tail.some((p) => p.featured) || used[last] !== tail.reduce((s, p) => s + out.get(p.slug)!.span, 0)) return out;
  const above = rows[last - 1] ?? [];
  const even = (cards: WallProject[]) => cards.forEach((p) => (out.get(p.slug)!.span = 12 / cards.length));
  if (tail.length > 1 && 12 % tail.length === 0) even(tail);
  else if (tail.length === 1 && above.length && !above.some((p) => p.featured) && 12 % (above.length + 1) === 0) even([...above, ...tail]);
  else if (tail.length === 1) out.get(tail[0].slug)!.start = (12 - used[last]) / 2 + 1;
  return out;
}

export default function LiveryWall({
  projects,
  filter = true,
  phoneLimit,
}: {
  projects: WallProject[];
  filter?: boolean;
  phoneLimit?: number;
}) {
  const grid = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const flip = useRef<ReturnType<typeof FlipPlugin.getState> | null>(null);
  const flight = useRef<DOMRect | null>(null);
  const tapped = useRef<string | null>(null);
  const [year, setYear] = useState<number | "all">("all");
  const [slug, setSlug] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [dir, setDir] = useState(0);

  const years = [...new Set(projects.flatMap((p) => (typeof p.year === "number" ? [p.year] : [])))].sort((a, b) => b - a);
  const visible = projects.filter((p) => year === "all" || p.year === year);
  const layout = closeRows(visible);
  /* Tablet (768–1023 px) is a 6-column grid: a featured card takes a row,
     the others pair up. If the run of cards after the last featured one is
     odd, the last card would sit alone beside an empty half row: it becomes
     a centred coda instead. */
  const lastFeatured = visible.map((p) => Boolean(p.featured)).lastIndexOf(true);
  const tabletCoda = (visible.length - 1 - lastFeatured) % 2 === 1 ? visible[visible.length - 1]?.slug : undefined;
  const index = visible.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? visible[index] : null;

  useEffect(() => {
    setupGsap();
    const el = grid.current;
    const near = el
      ? new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            near?.disconnect();
            void loadWallPlugins();
          },
          { rootMargin: "150% 0px" },
        )
      : null;
    if (el) near?.observe(el);
    return () => {
      near?.disconnect();
      forgetOverlay(OVERLAY);
    };
  }, []);

  /* --- Filter: Flip --- */
  const pick = (next: number | "all") => {
    if (next === year) return;
    if (!wallFlip) {
      void loadWallPlugins().then(() => pick(next));
      return;
    }
    if (grid.current && !prefersReducedMotion()) flip.current = wallFlip.getState(grid.current.querySelectorAll(".lcard"));
    setYear(next);
  };
  useLayoutEffect(() => {
    const state = flip.current;
    flip.current = null;
    if (!state || !wallFlip) return;
    wallFlip.from(state, {
      duration: D.uiOpen,
      ease: "brand-in-out",
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: D.ui, ease: "brand-out" }),
      onLeave: (els) => gsap.to(els, { opacity: 0, duration: D.ui, ease: "brand-out" }),
    });
  }, [year]);

  /* --- Hover: tilt and the pixel dissolve --- */
  const face = useCallback((card: HTMLElement, next: "livery" | "diagram", chart?: string) => {
    if (card.dataset.face === next) return;
    const slot = card.querySelector<HTMLElement>(".lcard__chart");
    if (next === "diagram" && chart && slot && !slot.childElementCount) slot.innerHTML = chart;
    const host = card.querySelector<HTMLElement>(".lcard__pixels");
    if (!host) return;
    if (prefersReducedMotion()) {
      card.dataset.face = next;
      return;
    }
    if (!host.childElementCount) {
      host.append(...Array.from({ length: CELLS.cols * CELLS.rows }, () => document.createElement("i")));
    }
    const cells = host.children;
    gsap.killTweensOf(cells);
    gsap
      .timeline()
      .to(cells, { opacity: 1, duration: 0.01, stagger: { amount: 0.14, from: "random" } })
      .add(() => {
        card.dataset.face = next;
      })
      .to(cells, { opacity: 0, duration: 0.01, stagger: { amount: 0.14, from: "random" } });
  }, []);

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion() || !canHover()) return;
    const inner = e.currentTarget.querySelector<HTMLElement>(".lcard__inner");
    if (!inner) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(inner, { rotationY: nx * 12, rotationX: -ny * 12, duration: D.uiOpen, ease: "brand-out", overwrite: "auto" });
  };
  const onLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const inner = e.currentTarget.querySelector<HTMLElement>(".lcard__inner");
    if (inner) gsap.to(inner, { rotationY: 0, rotationX: 0, duration: D.uiOpen, ease: "brand-out", overwrite: "auto" });
    face(e.currentTarget.closest<HTMLElement>(".lcard")!, "livery");
  };

  /* --- Drawer --- */
  const open = (next: string, from: HTMLElement) => {
    if (!wallFlip) {
      void loadWallPlugins().then(() => open(next, from));
      return;
    }
    /* Measured now (the flight starts from where the card is), but the
       drawer itself renders in a transition: rendering it inside the click
       held the next paint for 240–310 ms (INP budget 200). */
    flight.current = from.querySelector(".lcard__livery")?.getBoundingClientRect() ?? null;
    openOverlay(OVERLAY, () => setShown(false));
    hiss(3, 0.03, 3200); /* wheel gun */
    startTransition(() => {
      setDir(0);
      setSlug(next);
      setShown(true);
    });
  };
  const close = useCallback(() => dismissOverlay(OVERLAY), []);
  const step = (delta: 1 | -1) => {
    const next = visible[(index + delta + visible.length) % visible.length];
    if (!next) return;
    setDir(delta);
    setSlug(next.slug);
  };

  useModal(shown && !!project, panel, close, OVERLAY);

  /* The open project's page, warmed as the drawer shows it: its link sits
     below the sheet's fold on phones, out of <Link>'s viewport prefetch,
     and the helmet morph (Shell.tsx) holds a frame while the route loads. */
  const router = useRouter();
  useEffect(() => {
    if (shown && slug) router.prefetch(`/projects/${slug}/`);
  }, [router, shown, slug]);

  /* Closing: the exit transition runs, then the drawer unmounts. */
  useEffect(() => {
    if (shown || !slug) return;
    const timer = window.setTimeout(() => setSlug(null), D.ui * 1000 + 20);
    return () => window.clearTimeout(timer);
  }, [shown, slug]);

  /* The helmet travels from the card to the drawer header on an arc, with
     a lift at the peak (§7). Reduced motion: an instant swap. */
  useLayoutEffect(() => {
    const from = flight.current;
    flight.current = null;
    const thumb = panel.current?.querySelector<HTMLElement>(".drawer__thumb");
    if (!from || !thumb || !slug || prefersReducedMotion()) return;
    /* The sheet (or side drawer) is still sliding in from its starting
       style: aim at where the header will rest, not where it is now. */
    const sheet = panel.current;
    const m = sheet ? new DOMMatrixReadOnly(getComputedStyle(sheet).transform === "none" ? undefined : getComputedStyle(sheet).transform) : null;
    const raw = thumb.getBoundingClientRect();
    const to = { left: raw.left - (m?.m41 ?? 0), top: raw.top - (m?.m42 ?? 0), width: raw.width, height: raw.height };
    const ghost = thumb.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("style");
    /* Out of its <picture>, the copy would fetch the WebP: keep the file
       the thumb already shows. */
    if (ghost instanceof HTMLImageElement && thumb instanceof HTMLImageElement && thumb.currentSrc) ghost.src = thumb.currentSrc;
    ghost.className = "drawer__ghost";
    /* Sized once at the target and scaled down to the card's size, so the
       flight animates transforms only (no width/height layout per frame).
       Centred on the card; the transform origin is the centre. */
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    Object.assign(ghost.style, {
      left: `${from.left + from.width / 2 - to.width / 2}px`,
      top: `${from.top + from.height / 2 - to.height / 2}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    });
    gsap.set(ghost, { scaleX: sx, scaleY: sy, transformOrigin: "50% 50%" });
    document.body.append(ghost);
    thumb.style.visibility = "hidden";
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    gsap
      .timeline({
        defaults: { ease: "brand-in-out" },
        /* Swap only once the thumb can paint, or it pops in a few frames
           after the copy has gone. */
        onComplete: () => {
          const ready = thumb instanceof HTMLImageElement ? thumb.decode().catch(() => undefined) : Promise.resolve();
          void ready.then(() => {
            thumb.style.visibility = "";
            ghost.remove();
          });
        },
      })
      .to(ghost, { motionPath: { path: [{ x: dx * 0.5, y: dy * 0.5 - 64 }, { x: dx, y: dy }], curviness: 1.2 }, duration: D.uiOpen }, 0)
      .to(ghost, { scaleX: ((sx + 1) / 2) * 1.15, scaleY: ((sy + 1) / 2) * 1.15, duration: D.uiOpen / 2, ease: "brand-out" }, 0)
      .to(ghost, { scaleX: 1, scaleY: 1, duration: D.uiOpen / 2, ease: "brand-in-out" }, D.uiOpen / 2);
    return () => {
      ghost.remove();
      thumb.style.visibility = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when a drawer opens, not on every project swap
  }, [shown]);

  /* Previous / Next: the next project slides in from the direction of travel. */
  useLayoutEffect(() => {
    const content = panel.current?.querySelector<HTMLElement>(".drawer__content");
    if (!content || !dir || prefersReducedMotion()) return;
    gsap.fromTo(content, { x: dir * 32, opacity: 0 }, { x: 0, opacity: 1, duration: D.ui, ease: "brand-out", clearProps: "transform,opacity" });
    panel.current?.querySelector<HTMLElement>(".drawer__scroll")?.scrollTo({ top: 0 });
  }, [slug, dir]);

  /* --- Phone sheet: swipe down to dismiss (§12). The sheet tracks the
     finger 1:1; it closes past 40% of its height or on a flick faster than
     0.5 px/ms, and otherwise snaps back. The drag starts only from the
     handle, or from the content when it is scrolled to the top. --- */
  const drag = useRef<{ y: number; t: number; last: number; v: number; on: boolean } | null>(null);
  const onDragStart = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || !window.matchMedia("(max-width: 767px)").matches) return;
    const scroller = panel.current?.querySelector<HTMLElement>(".drawer__scroll");
    const fromHandle = !!(e.target as Element).closest(".drawer__handle");
    if (!fromHandle && (!scroller || scroller.scrollTop > 0)) return;
    drag.current = { y: e.clientY, t: e.timeStamp, last: e.clientY, v: 0, on: fromHandle };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = panel.current;
    if (!d || !el) return;
    const dy = e.clientY - d.y;
    if (!d.on) {
      if (dy < 8) return; // not a downward drag yet: let the content scroll
      d.on = true;
    }
    d.v = (e.clientY - d.last) / Math.max(1, e.timeStamp - d.t);
    d.last = e.clientY;
    d.t = e.timeStamp;
    el.style.transition = "none";
    el.style.transform = `translateY(${Math.max(0, dy)}px)`;
  };
  const onDragEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = panel.current;
    drag.current = null;
    if (!d?.on || !el) return;
    const dy = Math.max(0, e.clientY - d.y);
    el.style.transition = "";
    el.style.transform = "";
    if (dy > el.offsetHeight * 0.4 || d.v > 0.5) {
      el.dataset.flung = "";
      close();
    }
  };

  /* A downward pull on content scrolled to the top must reach the drag,
     not the browser: without this the page claims the pan, fires
     pointercancel and the sheet never moves (mobile-native §9). */
  useEffect(() => {
    const scroller = panel.current?.querySelector<HTMLElement>(".drawer__scroll");
    if (!shown || !scroller) return;
    let startY = 0;
    const onStart = (e: TouchEvent) => {
      startY = e.touches[0]?.clientY ?? 0;
    };
    const onMove = (e: TouchEvent) => {
      const dy = (e.touches[0]?.clientY ?? 0) - startY;
      if (scroller.scrollTop <= 0 && dy > 0 && e.cancelable) e.preventDefault();
    };
    scroller.addEventListener("touchstart", onStart, { passive: true });
    scroller.addEventListener("touchmove", onMove, { passive: false });
    return () => {
      scroller.removeEventListener("touchstart", onStart);
      scroller.removeEventListener("touchmove", onMove);
    };
  }, [shown, slug]);

  return (
    <>
      {filter && years.length >= 2 ? (
        <div className="wall__filter" role="group" aria-label="Filter projects by year">
          {(["all", ...years] as const).map((y) => (
            <button key={y} type="button" className="tab" data-text={y === "all" ? "All" : y} data-on={year === y || undefined} aria-pressed={year === y} onClick={() => pick(y)}>
              {y === "all" ? "All" : y}
            </button>
          ))}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <p className="wall__empty">
          No projects from {year}.{" "}
          <button type="button" className="link" onClick={() => pick("all")}>
            Clear filters
          </button>
        </p>
      ) : null}

      <ul className="wall__grid" ref={grid}>
        {projects.map((p, i) => (
          <li
            key={p.slug}
            className="lcard"
            data-flip-id={p.slug}
            data-featured={p.featured || undefined}
            data-offset={p.offset || undefined}
            data-more={(phoneLimit !== undefined && visible.indexOf(p) >= phoneLimit) || undefined}
            data-coda={p.slug === tabletCoda || undefined}
            data-face="livery"
            style={{ "--span": layout.get(p.slug)?.span ?? p.span, "--start": layout.get(p.slug)?.start, display: year === "all" || p.year === year ? undefined : "none" } as CSSProperties}
          >
            <button
              type="button"
              className="lcard__btn"
              aria-haspopup="dialog"
              onPointerEnter={(e) => e.pointerType === "mouse" && canHover() && face(e.currentTarget.closest<HTMLElement>(".lcard")!, "diagram", p.chart)}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onPointerDown={(e) => {
                /* Touch: the first tap shows the diagram, the second opens. */
                if (e.pointerType === "mouse") tapped.current = p.slug;
              }}
              onClick={(e) => {
                const card = e.currentTarget.closest<HTMLElement>(".lcard")!;
                const keyboard = e.detail === 0;
                if (!keyboard && tapped.current !== p.slug) {
                  grid.current?.querySelectorAll<HTMLElement>('.lcard[data-face="diagram"]').forEach((c) => face(c, "livery"));
                  tapped.current = p.slug;
                  face(card, "diagram", p.chart);
                  return;
                }
                open(p.slug, card);
              }}
            >
              <span className="lcard__inner">
                <span className={hasHelmetRender(p.slug) ? "lcard__art lcard__art--render" : "lcard__art"}>
                  {/* The first row loads at once; the title is the card's text. */}
                  <HelmetArt slug={p.slug} className="lcard__livery" lazy={i >= 2} />
                  <span className="lcard__diagram" aria-hidden="true" />
                  <span className="lcard__pixels" aria-hidden="true" />
                </span>
                {/* The diagram (or, without one, the steps) sits over the
                    art, not inside its mask, so the helmet's curve never
                    cuts a line of text. */}
                {p.chart ? (
                  <span className="lcard__chart" aria-hidden="true" />
                ) : (
                  <span className="lcard__steps" aria-hidden="true">
                    {p.steps.slice(0, 6).map((s, i) => (
                      <span key={s.label}>
                        <b>{String(i + 1).padStart(2, "0")}</b>
                        <span>{s.label}</span>
                      </span>
                    ))}
                  </span>
                )}
                {/* The hover trace: a 1 px red line drawn round the card. */}
                <svg className="lcard__trace" aria-hidden="true">
                  <rect pathLength="1" />
                </svg>
              </span>
              <span className="lcard__meta">
                <span className="lcard__title" title={p.title}>
                  {p.title}
                </span>
                <span className="lcard__year">{p.year}</span>
                {p.private ? <span className="badge">Private repository</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {project
        ? createPortal(
            <div className="sheet-scrim" data-theme="dark" data-open={shown} onClick={(e) => e.target === e.currentTarget && close()}>
              {/* A div, not an aside: role=dialog is not allowed on aside,
                  and its bar is a plain div so the page keeps one banner. */}
              <div
                className="drawer"
                ref={panel}
                role="dialog"
                aria-modal="true"
                aria-labelledby="drawer-title"
                data-open={shown}
                onPointerDown={onDragStart}
                onPointerMove={onDragMove}
                onPointerUp={onDragEnd}
                onPointerCancel={onDragEnd}
              >
                <div className="drawer__handle" aria-hidden="true" />
                <div className="drawer__bar">
                  <button type="button" className="icon-btn" aria-label="Previous project" onClick={() => step(-1)}>
                    <Icon name="arrowLeft" size={20} />
                  </button>
                  <button type="button" className="icon-btn" aria-label="Next project" onClick={() => step(1)}>
                    <Icon name="arrowRight" size={20} />
                  </button>
                  <button type="button" className="icon-btn drawer__close" aria-label="Close" data-autofocus onClick={close}>
                    <Icon name="x" size={20} />
                  </button>
                </div>
                <div className="drawer__scroll">
                  <div className="drawer__content">
                    <HelmetArt
                      slug={project.slug}
                      className="drawer__thumb"
                      alt={`${project.title}: helmet livery`}
                      lazy={false}
                      style={{ viewTransitionName: `helmet-${project.slug}` }}
                    />
                    <h3 className="drawer__title" id="drawer-title">
                      {project.title}
                    </h3>
                    <p className="meta">
                      {project.group} · {project.year}
                    </p>
                    <p className="drawer__teaser">{project.teaser}</p>
                    {project.private ? (
                      <p className="badge">Private repository</p>
                    ) : project.stats ? (
                      <ul className="drawer__stats">
                        <li className="tag">
                          <Icon name="star" size={16} /> {project.stats.stars} <span className="sr-only">stars</span>
                        </li>
                        {project.stats.language ? <li className="tag">{project.stats.language}</li> : null}
                        <li className="tag">
                          Updated <time dateTime={project.stats.pushedISO}>{project.stats.pushed}</time>
                        </li>
                      </ul>
                    ) : null}
                    <p className="drawer__body">{project.overview}</p>
                    <ul className="tags">
                      {project.stack.map((s) => (
                        <li key={s} className="tag">
                          {s}
                        </li>
                      ))}
                    </ul>
                    <ul className="drawer__links">
                      <li>
                        <Link href={`/projects/${project.slug}/`} className="link" data-vt={`helmet-${project.slug}`}>
                          Open full page
                        </Link>
                      </li>
                      {project.demo ? (
                        <li>
                          <a href={project.demo.href} className="link">
                            {project.demo.label}
                          </a>
                        </li>
                      ) : null}
                      {project.repo ? (
                        <li>
                          <a href={project.repo.href} className="link" target="_blank" rel="noopener noreferrer">
                            {project.repo.label} <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </li>
                      ) : null}
                    </ul>
                    <h4 className="drawer__h">How it is built</h4>
                    {project.diagrams.map((d, i) => (
                      /* Wider than a phone: the wrapper scrolls, so the keyboard can reach it. */
                      <div key={i} className="diagram" tabIndex={0} role="group" aria-label={`${project.title}: diagram ${i + 1}`} dangerouslySetInnerHTML={{ __html: d }} />
                    ))}
                    <ol className="steps">
                      {project.steps.map((s) => (
                        <li key={s.label}>
                          <strong>{s.label}</strong>
                          <span>{s.body}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
