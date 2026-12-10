"use client";

import { useEffect } from "react";
import { assets } from "@/lib/shell/assets";
import { beep, launchRev, primeAudio } from "@/lib/shell/audio";
import { D, gsap, prefersReducedMotion, setupGsap } from "@/lib/shell/gsap";
import { getShell, safeStorage, setShell, STORAGE } from "@/lib/shell/store";

/* Drives the start lights from real progress (PROMPT.md §9).
   - Light n switches on at n × 20%. Lights never come on faster than one
     per 150 ms: on a cached repeat visit that is the whole ~1 s sequence;
     on a first visit real loading is slower than that anyway.
   - At 100% all five go dark in the same frame, then the 600 ms ease-in
     "rush through the gantry" (a whitelisted cinematic exception).
   - Red flag after 10 s, or at once on 2g / Save-Data, at most once per
     session; the choice is remembered in sessionStorage (s78-lite).
   Events: "s78:lightsout" when the rush starts, "s78:revealed" when the
   hero is uncovered (the head's look-up starts then). */

const CADENCE_MS = 150;
const RED_FLAG_MS = 10_000;

/* The critical assets per route and render path. Only home shows the hero
   head on first paint, so only home waits for it: the 3D stage chunk
   (components/gl/stageLoader.ts), head, helmet and shader compile, or the 2D path's phone frames (components/sections/
   Hero2D.tsx). Every other route (subpages, the 404) counts the fonts
   alone. The persistent canvas still loads the head there, after the
   lights; AssetManager.register ignores ids that are not expected, so its
   tasks cannot hold the gantry. */
const HOME_TASKS = { "3d": ["fonts", "stage", "head", "helmet", "shaders"], "2d": ["fonts", "frames"] } as const;

export function isHomeRoute(pathname = window.location.pathname) {
  return pathname === "/" || pathname === "/index.html";
}

export function expectedTasks(path: "3d" | "2d") {
  return isHomeRoute() ? [...HOME_TASKS[path]] : ["fonts"];
}

export default function LoaderController() {
  useEffect(() => {
    /* The app is running: the inline slow-connection failsafe stands down
       (components/BootScript.tsx). */
    (window as Window & { __s78live?: boolean }).__s78live = true;
    setupGsap();
    const shell = getShell();
    const root = document.getElementById("loader");
    const app = document.getElementById("app");
    if (!root || shell.loader === "done") return;
    const pods = [...root.querySelectorAll<SVGGElement>(".gantry__pod-group")];
    const detail = document.getElementById("loader-detail");
    const flag = document.getElementById("redflag");
    const gantry = root.querySelector<SVGSVGElement>(".gantry");
    const lines = root.querySelector<SVGSVGElement>(".speedlines");
    if (app) app.inert = true;

    primeAudio();
    assets.expect(expectedTasks(shell.path));
    assets.register({
      id: "fonts",
      label: "Loading fonts",
      run: () => document.fonts.ready,
    });

    let lit = 0;
    let target = 0;
    let lastLight = 0;
    let finished = false;
    let raf = 0;
    let lastDetail = 0;
    let latest = { p: 0, label: "" };
    let flagShown = false;

    const store = safeStorage("session");
    const flagDecided = store?.getItem(STORAGE.lite) != null;

    const showFlag = (preferLite: boolean) => {
      if (flagShown || flagDecided || !flag || finished) return;
      flagShown = true;
      flag.hidden = false;
      const btn = flag.querySelector<HTMLButtonElement>(`[data-redflag="${preferLite ? "lite" : "wait"}"]`);
      btn?.focus();
    };
    const hideFlag = () => {
      if (flag) flag.hidden = true;
    };
    const onFlagClick = (e: Event) => {
      const choice = (e.target as HTMLElement).closest<HTMLElement>("[data-redflag]")?.dataset.redflag;
      if (!choice) return;
      store?.setItem(STORAGE.lite, choice === "lite" ? "1" : "0");
      hideFlag();
      if (choice === "lite") {
        setShell({ lite: true, path: "2d" });
        assets.expect(expectedTasks("2d"));
      }
    };
    flag?.addEventListener("click", onFlagClick);

    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType ?? ""))) showFlag(true);
    const flagTimer = window.setTimeout(() => {
      if (assets.progress < 1) showFlag(false);
    }, RED_FLAG_MS);

    const lightsOut = () => {
      finished = true;
      window.clearTimeout(flagTimer);
      hideFlag();
      pods.forEach((p) => p.classList.remove("is-on")); // all five, one frame
      setShell({ loader: "lightsout" });
      window.dispatchEvent(new Event("s78:lightsout"));
      const reveal = () => {
        if (app) app.inert = false;
        setShell({ loader: "done" });
        window.dispatchEvent(new Event("s78:revealed"));
      };
      if (prefersReducedMotion()) {
        gsap.to(root, { autoAlpha: 0, duration: D.press, ease: "none", onComplete: reveal });
        return;
      }
      launchRev();
      const main = document.getElementById("main");
      const tl = gsap.timeline({ onComplete: reveal });
      // Anticipation: the gantry pulls back ~2% before the rush.
      tl.to(gantry, { scale: 0.98, duration: 0.12, ease: "brand-out" })
        .addLabel("rush")
        .to(gantry, { scale: 6, yPercent: -120, filter: "blur(14px)", duration: D.cine, ease: "power2.in" }, "rush")
        .to(lines, { opacity: 1, scale: 1.6, duration: D.cine * 0.7, ease: "power2.in" }, "rush")
        .to(lines, { opacity: 0, duration: D.cine * 0.3, ease: "none" }, `rush+=${D.cine * 0.7}`)
        .to(root, { backgroundColor: "rgba(15,15,16,0)", duration: D.cine * 0.5, ease: "power2.in" }, `rush+=${D.cine * 0.5}`)
        .set(root, { autoAlpha: 0 });
      if (main) tl.fromTo(main, { scale: 1.08 }, { scale: 1, duration: D.cine, ease: "brand-out", clearProps: "scale" }, "rush");
    };

    const tick = (now: number) => {
      if (lit < target && now - lastLight >= CADENCE_MS) {
        pods[lit]?.classList.add("is-on");
        lit += 1;
        lastLight = now;
        beep();
      }
      if (now - lastDetail >= 100 && detail) {
        lastDetail = now;
        const pct = Math.floor(latest.p * 100);
        detail.textContent = `${latest.label || "Loading"}… ${pct}%`;
      }
      if (lit === 5 && latest.p >= 1 && now - lastLight >= CADENCE_MS) {
        lightsOut();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const unsub = assets.subscribe((p, label) => {
      latest = { p, label };
      target = Math.min(5, Math.floor(p * 5 + 1e-6));
    });
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(flagTimer);
      flag?.removeEventListener("click", onFlagClick);
      unsub();
    };
  }, []);

  return null;
}
