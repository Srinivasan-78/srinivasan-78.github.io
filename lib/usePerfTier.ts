"use client";

import { useEffect, useState } from "react";

/* How much 3D this machine can afford (PROMPT.md §16b), as React state.

   Two tiers:
     full     everything the 3D path has
     reduced  lower DPR, no carousel bending, no postprocessing

   The tier is decided twice. Before paint, components/BootScript.tsx reads
   what the platform admits to (≤ 4 cores and a screen under 768 px) and
   writes html[data-fx]. After paint, components/primitives/PerfGuard.tsx
   measures the real frame rate and can lower it. It only ever goes down:
   an effect that switches on and off is worse than one that is absent.

   Turning 3D off entirely is not a tier. That is lite mode, the red flag
   or a lost WebGL context, and all three switch to the 2D path. */

export type FxTier = "full" | "reduced";

export function readTier(): FxTier {
  if (typeof document === "undefined") return "full";
  return document.documentElement.dataset.fx === "reduced" ? "reduced" : "full";
}

export default function usePerfTier(): FxTier {
  /* A constant first, so the first client render matches the server's
     markup; corrected in the effect on the same tick. */
  const [tier, setTier] = useState<FxTier>("full");

  useEffect(() => {
    setTier(readTier());
    const mo = new MutationObserver(() => setTier(readTier()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-fx"] });
    return () => mo.disconnect();
  }, []);

  return tier;
}
