"use client";

import { useEffect } from "react";
import { readTier } from "@/lib/usePerfTier";

/* The measured half of the 3D budget. BootScript guesses a tier from
   platform hints; this samples the frame rate the page actually gets and
   lowers the tier to "reduced" when two one-second windows in a row fall
   under 48 fps.

   It is a probe, not a monitor: it waits for the loader to finish (the
   worst and least representative frames of the visit), samples six
   windows, then stops for the life of the page. It only demotes, and it
   stores nothing (the storage keys are the §2 rule 3 list only), so the
   next visit measures again. Mounted once in the shell; renders nothing. */

const WINDOW_MS = 1000;
const WINDOWS = 6;
const SETTLE_MS = 1800;
const REDUCED_BELOW = 48;

export default function PerfGuard() {
  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let start = 0;
    let frames = 0;
    let windows = 0;
    let slow = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        start = 0;
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!start) {
        start = now;
        frames = 0;
      }
      frames += 1;
      if (now - start >= WINDOW_MS) {
        const fps = (frames * 1000) / (now - start);
        slow = fps < REDUCED_BELOW ? slow + 1 : 0;
        windows += 1;
        start = 0;
        if (slow >= 2) {
          document.documentElement.setAttribute("data-fx", "reduced");
          return;
        }
        if (windows >= WINDOWS) return;
      }
      raf = requestAnimationFrame(tick);
    };

    const begin = () => {
      if (readTier() === "reduced") return;
      timer = window.setTimeout(() => {
        raf = requestAnimationFrame(tick);
      }, SETTLE_MS);
    };

    if (document.documentElement.classList.contains("is-loading")) {
      window.addEventListener("s78:revealed", begin, { once: true });
    } else {
      begin();
    }

    return () => {
      window.removeEventListener("s78:revealed", begin);
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
