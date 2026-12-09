"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import Lenis from "lenis";
import EggTrigger from "@/components/egg/EggTrigger";
import PerfGuard from "@/components/primitives/PerfGuard";
import { SITE_URL } from "@/lib/nav";
import { D, gsap, prefersReducedMotion, ScrollTrigger, setupGsap } from "@/lib/shell/gsap";
import { dropOverlays, overlayDepth, popOverlay } from "@/lib/shell/overlay";
import { getLenis, lockScroll, setLenis, unlockScroll } from "@/lib/shell/scroll";
import { getShell, setShell, useShell } from "@/lib/shell/store";
import Menu, { type MenuImage } from "./Menu";
import Nav from "./Nav";
import Reveals from "./Reveals";
import { enterPage } from "@/lib/shell/enter";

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

const Stage = dynamic(() => import("@/components/gl/Stage"), { ssr: false });

const COVER_S = 0.16;
const UNCOVER_S = 0.2;
/* The panel's yPercent: above the viewport, covering it, below it. */
const VISOR_UP = -100;
const VISOR_FULL = 0;
const VISOR_DOWN = 100;

function navHeight() {
  return document.getElementById("nav")?.offsetHeight ?? 72;
}

export default function Shell({ children, menuImages }: { children: React.ReactNode; menuImages: MenuImage[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const path = useShell((s) => s.path);
  const menuOpen = useShell((s) => s.menuOpen);
  const [mounted, setMounted] = useState(false);
  const wipe = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /* 1: a forward transition is covering; -1: a back/forward one. */
  const transition = useRef<0 | 1 | -1>(0);
  const afterMenu = useRef<string | null>(null);
  const lastPath = useRef(pathname);
  const failsafe = useRef(0);
  const arrived = useRef<(() => void) | null>(null);

  /* --- Scroll: Lenis on GSAP's ticker, the progress bar, the loader lock --- */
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
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar.current) bar.current.style.transform = `scaleY(${p.toFixed(4)})`;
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
    if (arrived.current) {
      /* A view transition is waiting for this page: no visor. */
      getLenis()?.scrollTo(0, { immediate: true, force: true });
      const resolve = arrived.current;
      arrived.current = null;
      requestAnimationFrame(() => resolve());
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
      const morph = anchor?.dataset.vt;
      if (fromOverlay && morph && "startViewTransition" in document && !prefersReducedMotion()) {
        /* The one view transition on the site (§6): the drawer's helmet
           morphs into the project page's header. */
        const done = new Promise<void>((resolve) => (arrived.current = resolve));
        const vt = (document as Document & { startViewTransition: (cb: () => Promise<void>) => { finished: Promise<void> } }).startViewTransition(
          async () => {
            dropOverlays();
            router.replace(href);
            await Promise.race([done, new Promise<void>((r) => window.setTimeout(r, 1500))]);
          },
        );
        vt.finished.catch(() => undefined);
        return;
      }
      if (fromOverlay) dropOverlays();
      go(href, fromOverlay);
    };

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
    window.addEventListener("popstate", onPop, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("popstate", onPop, { capture: true });
    };
  }, [go, router, uncover]);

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
      <Menu open={menuOpen} onClose={closeMenu} images={menuImages} />
      {mounted && path === "3d" ? <Stage /> : null}
      <div className="progress" id="progress" data-nav-theme="dark" aria-hidden="true">
        <div className="progress__bar" ref={bar} />
      </div>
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
