"use client";

/* The hero head's pose (PROMPT.md §10.1), shared by the stage and the hero.
   `rise` runs 0 → 1 (below the frame → in place) and `pitch` is in degrees,
   positive looking down. The hero tweens this object; the stage applies it
   around the neck pivot. After the look-up it never changes again: no
   cursor following, no idle sway, no scroll-driven turning. */

export const HEAD_POSE = {
  startPitch: 25,
  dipPitch: 27, // anticipation: a 2° dip before the look-up
  riseMs: 600,
  lookDelayMs: 150,
  lookMs: 900,
} as const;

export const headPose = { rise: 0, pitch: HEAD_POSE.startPitch as number };

const listeners = new Set<() => void>();

export function onHeadPose(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function touchHeadPose() {
  listeners.forEach((l) => l());
}

/** 2D-path head frames (§12): 24 AVIF frames rendered from the scan by
    scripts/render-helmets.ts. Empty until that script has run (Phase 2 from
    the placeholder, Part B from the scan); the SVG bust stands in. */
export const HERO_2D_FRAMES: string[] = [];

/* The helmet deep dive (§10 section 6) drives the same rig: the yaw of the
   three-quarter turn, a zoom for the start of the visor dive, and whether
   the livery reveal is still on (it switches off when the dive starts).
   Written by the section's ScrollTrigger; call touchHeadPose() after. */
export const helmetPose = { yaw: 0, zoom: 1, reveal: true };

/* Where the head or helmet is on screen this frame, in CSS px. HeadRig
   writes it; the stage's pointer hit-test reads it. */
export const headFrame = { x: 0, y: 0, w: 0, h: 0, visible: false, mode: "head" as "head" | "helmet" };
