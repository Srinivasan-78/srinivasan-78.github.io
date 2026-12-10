"use client";

import { useEffect } from "react";

/* Mounted by Track only when the strip holds photographs. The pinned
   strip's colour and parallax (lib/shell/trackPhotos.ts) load as their own
   chunk, so a site without photos ships none of it. */
export default function TrackPhotos() {
  useEffect(() => {
    let undo: (() => void) | undefined;
    let gone = false;
    import("@/lib/shell/trackPhotos").then(({ trackPhotos }) => {
      if (!gone) undo = trackPhotos();
    });
    return () => {
      gone = true;
      undo?.();
    };
  }, []);
  return null;
}
