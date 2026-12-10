"use client";

import { lazy, startTransition, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Lenis from "lenis";
import EggTrigger from "@/components/egg/EggTrigger";
import PerfGuard from "@/components/primitives/PerfGuard";
import { SITE_URL } from "@/lib/nav";
import { D, gsap, prefersReducedMotion, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { dropOverlays, overlayDepth, popOverlay } from "@/lib/shell/overlay";
import { getLenis, lockScroll, setLenis, unlockScroll } from "@/lib/shell/scroll";
import { getShell, setShell, useShell } from "@/lib/shell/store";
import Menu from "./Menu";
import Nav from "./Nav";
import Reveals from "./Reveals";
import { enterPage } from "@/lib/shell/enter";
import { loadStage, startStage } from "@/components/gl/stageLoader";

/* The persistent app shell (PROMPT.md §6). It lives in the root layout, so
   the nav, the menu, the transition overlay, Lenis and the one WebGL canvas
   survive every route change and WebGL never re-initialises.

   Page transitions: an internal link click plays the visor wipe (a red
   visor-shaped panel drops over the page, ≤ 160 ms), pushes the route, and
   carries on down and away (200 ms) once the new page is in, while the
   page head rises into place (lib/shell/enter.ts): under 400 ms end to
   end. Back and forward replay it in reverse. Only transforms move, so the
   wipe stays on the compositor; transition.riv replaces the panel later
   behind the same go() / uncover() hooks. Modified clicks, new-tab targets, downloads, files, external
   links and /devshed/ (another repository's pages) are never intercepted.

   Overlays push one history entry, so the browser or OS back gesture closes
   them instead of leaving the page. */

/* The 3D stage is a separate chunk, never requested on the 2D path. On the
   3D path its download starts here, before hydration (components/gl/
   stageLoader.ts); it renders only after mount, so it is never prerendered. */
startStage();
const Stage = lazy(loadStage);

const COVER_S = 0.16;
const UNCOVER_S = 0.2;
/* The panel's yPercent: above the viewport, covering it, below it. */
const VISOR_UP = -100;
const VISOR_FULL = 0;
const VISOR_DOWN = 100;

function navHeight() {
  return document.getElementById("nav")?.offsetHeight ?? 72;
}

/* The helmet morph (§8): a same-document view transition, started by hand
   rather than with React's <ViewTransition>, so it runs only for the one
   navigation that has a helmet to carry and every other one keeps the
   visor. No View Transitions or reduced motion: the visor, as before. */
const HELMET_PAGE = /^\/projects\/([^/]+)\/$/;
type VTDocument = Document & { startViewTransition: (cb: () => Promise<void>) => { finished: Promise<void> } };
/* The browser holds the old frame while it captures it and the new route
   commits. Past this, the morph reads as an ignored click: a device that
   held one that long takes the visor from then on (memory only). */
const MORPH_HOLD_MS = 250;
let slowMorph = false;
/** The source helmet's lift on the click, before the capture. */
const LIFT_S = 0.1;
const canMorph = () => "startViewTransition" in document && !prefersReducedMotion() && !slowMorph;
/** The element now carrying the view-transition-name helmet-<slug>, if any
    (two at once would cancel the transition, so the name lives on one
    element per page: the drawer's thumb, or the project page's head). */
const named = (slug: string) =>
  [...document.querySelectorAll<HTMLElement>("[style]")].find((el) => el.style.getPropertyValue("view-transition-name") === `helmet-${slug}`);
/** Wholly on screen and inside every clipping ancestor (the drawer's
    scroller): a snapshot ignores clipping, so a helmet scrolled under the
    drawer's edge would pop into view on the first frame. */
function unclipped(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  let top = 0;
  let bottom = window.innerHeight;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (getComputedStyle(p).overflowY === "visible") continue;
    const c = p.getBoundingClientRect();
    top = Math.max(top, c.top);
    bottom = Math.min(bottom, c.bottom);
  }
  return r.height > 0 && r.top >= top - 1 && r.bottom <= bottom + 1;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const path = useShell((s) => s.path);
  const menuOpen = useShell((s) => s.menuOpen);
  const [mounted, setMounted] = useState(false);
  /* The 3D stage: at once on home; elsewhere (it only draws the footer's
     helmet interior there, and warms up for home) after the page has
     loaded and gone quiet, so it never slows a page that isn't home. */
  const [stageDue, setStageDue] = useState(pathname === "/");
  const loaded = useShell((s) => s.loader === "done");
  if (!stageDue && pathname === "/") setStageDue(true);
  useEffect(() => {
    if (stageDue || !loaded) return;
    let idle = 0;
    const timer = window.setTimeout(() => {
      const go = () => setStageDue(true);
      if (window.requestIdleCallback) idle = window.requestIdleCallback(go, { timeout: 4000 });
      else go();
    }, 2500);
    return () => {
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [stageDue, loaded]);
  const wipe = useRef<HTMLDivElement>(null);
  /* 1: a forward transition is covering; -1: a back/forward one. */
  const transition = useRef<0 | 1 | -1>(0);
  const afterMenu = useRef<string | null>(null);
  const lastPath = useRef(pathname);
  const failsafe = useRef(0);
  const arrived = useRef<(() => void) | null>(null);
  /* The last helmet morph's origin, so Back from that project page can
     carry the helmet home to its card. */
  const morphed = useRef<{ slug: string; from: string } | null>(null);

  /* --- Scroll: Lenis on GSAP's ticker, the nav backing, the loader lock ---
     (scroll progress is the CSS-only lap in LapProgress.tsx) */
  useEffect(() => {
    setMounted(true);
    setupGsap();
    let lenis: Lenis | null = null;
    let onTick: ((time: number) => void) | null = null;
    if (!prefersReducedMotion()) {
      lenis = new Lenis({ autoRaf: false, anchors: { offset: -navHeight() } });
      lenis.on("scroll", ScrollTrigger.update);
      onTick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    }

    /* A #fragment set aside by BootScript: go there once the page behind
       the lights is laid out (lights out), then hand the position to
       Lenis when the page is revealed, so its state agrees. */
    const w = window as Window & { __s78hash?: string };
    const pendingHash = w.__s78hash;
    const toHash = (syncLenis: boolean) => {
      if (!pendingHash) return;
      const el = document.getElementById(decodeURIComponent(pendingHash.slice(1)));
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight();
      window.scrollTo(0, top);
      if (syncLenis) getLenis()?.scrollTo(top, { immediate: true, force: true });
    };
    /* The address gets its fragment back at once (replaceState never
       scrolls); only the scroll waits for lights out. */
    if (pendingHash)
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + pendingHash);
    const onLightsOut = () => toHash(false);
    const onRevealed = () => {
      unlockScroll("loader");
      toHash(true);
      w.__s78hash = undefined;
    };
    if (getShell().loader !== "done") {
      lockScroll("loader");
      window.addEventListener("s78:lightsout", onLightsOut, { once: true });
      window.addEventListener("s78:revealed", onRevealed, { once: true });
    } else if (pendingHash) {
      toHash(true);
      w.__s78hash = undefined;
    }

    let queued = false;
    const paint = () => {
      queued = false;
      /* Past the top of the page the nav gets its backing, so page text
         never runs through the mark and the buttons. */
      document.getElementById("nav")?.toggleAttribute("data-scrolled", window.scrollY > 8);
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    /* One console.info per page load (§11, §20): the pit radio and, on its
       second line, the hint for the reaction test. No emoji, no styling. */
    console.info(
      `[pit radio] Box, box. Looking for an SRE & AI engineer? ${SITE_URL}/resume.pdf · build ${process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev"}
[pit radio] Bored? Type boxbox.`,
    );

    return () => {
      window.removeEventListener("s78:lightsout", onLightsOut);
      window.removeEventListener("s78:revealed", onRevealed);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (onTick) gsap.ticker.remove(onTick);
      setLenis(null);
      lenis?.destroy();
    };
  }, []);

  /* --- The visor wipe --- */
  const uncover = useCallback(() => {
    const el = wipe.current;
    const dir = transition.current;
    window.clearTimeout(failsafe.current);
    if (!el || !dir) return;
    transition.current = 0;
    const done = () => gsap.set(el, { visibility: "hidden", clearProps: "opacity,transform" });
    if (prefersReducedMotion()) {
      gsap.to(el, { opacity: 0, duration: D.press, ease: "none", onComplete: done });
      return;
    }
    gsap.to(el, {
      yPercent: dir === 1 ? VISOR_DOWN : VISOR_UP,
      duration: UNCOVER_S,
      ease: "brand-out",
      onComplete: done,
    });
  }, []);

  const go = useCallback(
    (href: string, replace = false) => {
      const navigate = () => (replace ? router.replace(href) : router.push(href));
      const el = wipe.current;
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname) {
        /* Same page: no transition, just move. */
        const target = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
        const lenis = getLenis();
        const top = target ? target.getBoundingClientRect().top + window.scrollY - navHeight() : 0;
        if (lenis) lenis.scrollTo(top);
        else window.scrollTo({ top });
        if (url.hash !== window.location.hash) window.history.replaceState(window.history.state, "", url.hash || url.pathname);
        return;
      }
      if (!el || transition.current) {
        navigate();
        return;
      }
      transition.current = 1;
      const push = () => {
        navigate();
        /* The page is prefetched, so this never normally fires. If the
           route does not arrive, lift the visor rather than strand it. */
        failsafe.current = window.setTimeout(uncover, 1500);
      };
      gsap.killTweensOf(el);
      if (prefersReducedMotion()) {
        gsap.fromTo(el, { visibility: "visible", yPercent: VISOR_FULL, opacity: 0 }, { opacity: 1, duration: D.press, ease: "none", onComplete: push });
        return;
      }
      gsap.fromTo(
        el,
        { visibility: "visible", opacity: 1, yPercent: VISOR_UP },
        { yPercent: VISOR_FULL, duration: COVER_S, ease: "brand-out", onComplete: push },
      );
    },
    [router, uncover],
  );

  /* --- The helmet morph: swap() changes the route while the old page is
     held as a snapshot; land() sets the new page up once it is in (the
     route effect below calls it in place of lifting the visor), and the
     browser then animates between the two. --- */
  const morph = useCallback((slug: string, swap: () => void, land: () => void) => {
    /* No frames run while the old one is held (rAF waits), so the new
       page is handed over as soon as it is in, once its helmet is decoded
       (the same file as the source, so cached; 150 ms at most). */
    const arrival = new Promise<void>((resolve) => {
      arrived.current = () => {
        land();
        const img = named(slug);
        const decoded = img instanceof HTMLImageElement ? img.decode().catch(() => undefined) : undefined;
        void Promise.race([decoded, new Promise<void>((r) => window.setTimeout(r, 150))]).then(() => resolve());
      };
    });
    const start = performance.now();
    const vt = (document as VTDocument).startViewTransition(async () => {
      swap();
      /* The page is prefetched; if it does not arrive, let go anyway. */
      await Promise.race([arrival, new Promise<void>((r) => window.setTimeout(r, 1500))]);
      arrived.current = null;
    });
    vt.ready.then(
      () => {
        if (performance.now() - start > MORPH_HOLD_MS) slowMorph = true;
      },
      () => (slowMorph = true),
    );
    return vt.finished.catch(() => undefined);
  }, []);

  /* The new route is in: sync Lenis, then lift the visor. */
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const dir = transition.current;
    if (dir === 1) {
      const hash = window.location.hash;
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      getLenis()?.scrollTo(target ?? 0, { immediate: true, force: true, offset: target ? -navHeight() : 0 });
    }
    getLenis()?.resize();
    ScrollTrigger.refresh();
    /* Focus follows the route (§16): the clicked link has left the
       document, so focus would fall back to <body>. The new page's <main>
       (tabIndex -1) takes it without scrolling, so the next Tab starts in
       the page and a screen reader reads from its top. */
    document.getElementById("main")?.focus({ preventScroll: true });
    if (arrived.current) {
      /* A helmet morph is waiting for this page: no visor. */
      const settle = arrived.current;
      arrived.current = null;
      settle();
      return;
    }
    /* The new page's head is under the visor: set it down now, and it
       rises as the visor lifts. Two frames, so the page has painted. */
    if (dir) enterPage();
    requestAnimationFrame(() => requestAnimationFrame(uncover));
  }, [pathname, uncover]);

  /* --- Links, prefetch, history --- */
  useEffect(() => {
    const internal = (a: HTMLAnchorElement | null): URL | null => {
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return null;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return null;
      /* Files (/resume.pdf) and another repository's pages get a normal navigation. */
      if (url.pathname.startsWith("/devshed") || /\.[a-z0-9]+$/i.test(url.pathname)) return null;
      return url;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = internal((e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null);
      if (!url) return;
      const href = url.pathname + url.search + url.hash;
      if (getShell().menuOpen) {
        /* Close the menu's history entry first, then travel. */
        e.preventDefault();
        afterMenu.current = href;
        window.history.back();
        return;
      }
      /* An in-page anchor: Lenis (or the browser) scrolls to it under the nav. */
      if (url.pathname === window.location.pathname && url.hash && !overlayDepth()) return;
      e.preventDefault();
      /* A link inside an open overlay (the drawer's "Open full page"): the
         new page takes over the overlay's history entry, so Back returns to
         this page, not to a closed drawer. */
      const fromOverlay = overlayDepth() > 0;
      const anchor = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      const slug = anchor?.dataset.vt ? HELMET_PAGE.exec(url.pathname)?.[1] : undefined;
      const source = slug && canMorph() ? named(slug) : undefined;
      if (slug && source && unclipped(source)) {
        /* The helmet morph (§8), in place of the visor: the helmet named
           helmet-<slug> (the drawer's thumb) travels into the project
           page's head art, which carries the same name; the rest of the
           page crossfades and the head's title rises (enterPage). */
        if (gsap.isTweening(source)) return; /* already lifting */
        morphed.current = { slug, from: window.location.pathname };
        /* The click answers in its own frame: the helmet lifts (≤ 100 ms),
           and the transition captures it lifted, so the flight carries on
           from there. */
        gsap.to(source, {
          y: -6,
          scale: 1.04,
          duration: LIFT_S,
          ease: "brand-out",
          onComplete: () =>
            void morph(
              slug,
              /* One render: the drawer's close rides the route change. */
              () =>
                startTransition(() => {
                  if (fromOverlay) dropOverlays();
                  if (fromOverlay) router.replace(href);
                  else router.push(href);
                }),
              () => {
                getLenis()?.scrollTo(0, { immediate: true, force: true });
                enterPage();
              },
            ),
        });
        return;
      }
      if (fromOverlay) dropOverlays();
      go(href, fromOverlay);
    };

    /* Where the page was before a popstate: the browser restores the
       entry's scroll before the event, onto the page still showing. */
    let y = window.scrollY;
    const onY = () => (y = window.scrollY);

    const seen = new Set<string>();
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const url = internal((e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null);
      if (!url || url.pathname === window.location.pathname || seen.has(url.pathname)) return;
      seen.add(url.pathname);
      router.prefetch(url.pathname);
    };

    /* Capture phase, so this runs before the App Router's own popstate
       listener. Popping the menu's or an overlay's entry returns to the
       same URL and route tree, so the router's restore (a full re-render
       of the route, which made closing the menu with Escape present its
       next frame ~400 ms late) is skipped. */
    const onPop = (e: PopStateEvent) => {
      if (getShell().menuOpen) {
        e.stopImmediatePropagation();
        setShell({ menuOpen: false });
        const href = afterMenu.current;
        afterMenu.current = null;
        if (href) go(href);
        return;
      }
      if (popOverlay()) {
        e.stopImmediatePropagation();
        return;
      }
      /* Back from a project page the helmet morphed into, to the page it
         came from: the helmet travels back to its card on the wall, which
         is scrolled into view and takes the name for the moment of the
         transition. The router's own popstate restore is skipped for a
         replace to the same address, so the swap happens inside the
         transition. No card (filtered out, say): the helmet fades. */
      const m = morphed.current;
      morphed.current = null;
      if (m && lastPath.current === `/projects/${m.slug}/` && window.location.pathname === m.from && !transition.current && canMorph() && named(m.slug)) {
        e.stopImmediatePropagation();
        /* The browser restores the home page's scroll onto the project page
           a task after this event: put the page back as it was in the
           frame the old state is captured (rAF runs before the capture),
           so the helmet leaves from where it is seen. */
        const at = y;
        requestAnimationFrame(() => {
          window.scrollTo(0, at);
          getLenis()?.scrollTo(at, { immediate: true, force: true });
        });
        let card: HTMLElement | undefined;
        void morph(
          m.slug,
          () => router.replace(window.location.pathname + window.location.search, { scroll: false }),
          () => {
            card = [...document.querySelectorAll<HTMLElement>(`.lcard[data-flip-id="${m.slug}"] .lcard__livery`)].find((el) => el.getClientRects().length > 0);
            if (!card) return;
            const r = card.getBoundingClientRect();
            const top = r.top + window.scrollY - (window.innerHeight - r.height) / 2;
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
            else window.scrollTo(0, top);
            card.style.setProperty("view-transition-name", `helmet-${m.slug}`);
          },
        ).then(() => card?.style.removeProperty("view-transition-name"));
        return;
      }
      /* Back or forward to another page: the visor is already down when
         the page swaps, and lifts the other way. */
      const el = wipe.current;
      if (el && window.location.pathname !== lastPath.current && !transition.current) {
        transition.current = -1;
        gsap.killTweensOf(el);
        gsap.set(el, { visibility: "visible", opacity: 1, yPercent: VISOR_FULL });
        failsafe.current = window.setTimeout(uncover, 1500);
      }
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("scroll", onY, { passive: true });
    window.addEventListener("popstate", onPop, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("scroll", onY);
      window.removeEventListener("popstate", onPop, { capture: true });
    };
  }, [go, morph, router, uncover]);

  /* --- Menu: one history entry, the page behind locked and inert --- */
  const toggleMenu = useCallback(() => {
    if (getShell().menuOpen) {
      window.history.back();
      return;
    }
    window.history.pushState({ s78: "menu" }, "");
    setShell({ menuOpen: true });
  }, []);
  const closeMenu = useCallback(() => {
    if (getShell().menuOpen) window.history.back();
  }, []);

  useEffect(() => {
    const app = document.getElementById("app");
    if (!menuOpen) return;
    lockScroll("menu");
    /* Inert after the menu's first frame: it restyles the whole page
       (736 elements, about 48 ms on the reference phone), which held the
       paint after the Menu tap past the 200 ms INP budget. The menu covers
       the page and takes focus at once, so nothing is reachable meanwhile. */
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        if (app) app.inert = true;
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      unlockScroll("menu");
      if (app && getShell().loader === "done") app.inert = false;
    };
  }, [menuOpen]);

  /* --- Nav theme: flips with the section under the nav --- */
  useEffect(() => {
    const targets = [document.getElementById("nav"), document.getElementById("progress")];
    const apply = (theme: string | undefined) => {
      const next = theme === "light" ? "light" : "dark";
      if (targets[0]?.dataset.navTheme === next) return;
      targets.forEach((t) => {
        if (!t) return;
        t.classList.add("theme-switching");
        t.dataset.navTheme = next;
      });
      requestAnimationFrame(() => targets.forEach((t) => t?.classList.remove("theme-switching")));
    };
    const sections = [...document.querySelectorAll<HTMLElement>("#app :is(main, section, footer)[data-theme]")];
    let active: HTMLElement | undefined = sections[0];
    apply(active?.dataset.theme);
    const line = () => navHeight() / 2;
    const triggers = sections.map((section) =>
      ScrollTrigger.create({
        trigger: section,
        start: () => `top ${line()}`,
        end: () => `bottom ${line()}`,
        onToggle: (self) => {
          if (!self.isActive) return;
          active = section;
          apply(section.dataset.theme);
        },
      }),
    );
    /* A section whose own theme changes while it is under the nav (the
       horizontal track) says so. */
    const onTheme = () => apply(active?.dataset.theme);
    window.addEventListener("s78:theme", onTheme);
    return () => {
      window.removeEventListener("s78:theme", onTheme);
      triggers.forEach((t) => t.kill());
    };
  }, [pathname]);

  /* --- One primary button per viewport (§7): while a section's own primary
     action is on screen, the nav's Resume pill steps down to the outline. --- */
  useEffect(() => {
    const nav = document.getElementById("nav");
    if (!nav || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      nav.toggleAttribute("data-demoted", seen.size > 0);
    });
    document.querySelectorAll("#app [data-primary]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      nav.removeAttribute("data-demoted");
    };
  }, [pathname]);

  return (
    <>
      <Nav onMenu={toggleMenu} />
      <Menu open={menuOpen} onClose={closeMenu} />
      {mounted && stageDue && path === "3d" ? (
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      ) : null}
      <div className="wipe" ref={wipe} aria-hidden="true">
        <span className="wipe__mark">S78</span>
      </div>
      <PerfGuard />
      <Reveals />
      <EggTrigger />
      <div id="app">{children}</div>
    </>
  );
}
