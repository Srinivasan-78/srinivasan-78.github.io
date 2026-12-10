"use client";

/* The hero head's pose (PROMPT.md §10.1, §13), shared by the stage and the
   hero. The head is a frame sequence from his clip, drawn on a plane (3D
   path) or a canvas (2D path).
   - `rise` runs 0 → 1: below the frame → in place (a transform).
   - `look` runs 0 → 1 through the look-up frames; 1 is the hold frame. It is
     tweened linearly: the clip carries its own easing.
   - `dip` is the 2° anticipation, in degrees, positive looking down: a
     rotation of the plane about the neck point just before frame 1.
   After the look-up it never changes again: no cursor following, no idle
   sway, no scroll-driven turning, no looping frames. */

export const HEAD_POSE = {
  dipDeg: 2,
  riseMs: 600,
  lookDelayMs: 150,
  lookMs: 900,
} as const;

export const headPose = { rise: 0, look: 0, dip: 0 };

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

/* The helmet deep dive (§10 section 6) drives the same rig: the yaw of the
   three-quarter turn, a zoom for the start of the visor dive, and whether
   the livery reveal is still on (it switches off when the dive starts).
   `lift` moves the helmet up by that fraction of its box height, so the
   dolly heads for the visor rather than the frame's centre.
   Written by the section's ScrollTrigger; call touchHeadPose() after. */
export const helmetPose = { yaw: 0, zoom: 1, lift: 0, reveal: true };

/* Where the head or helmet is on screen this frame, in CSS px. HeadRig
   writes it; the stage's pointer hit-test reads it. */
export const headFrame = { x: 0, y: 0, w: 0, h: 0, visible: false, mode: "head" as "head" | "helmet" };

/* The seven hotspots (lib/hero/hotspots.ts) on screen, in CSS px relative
   to headFrame's top-left, in SKILL_DOMAINS order. `facing` runs 0 → 1 as
   the shell's normal there turns towards the camera. `visorX` is the
   visor centre's x, on the same origin. HeadRig writes it in helmet mode
   after it places the helmet, then calls the hotspot listeners. */
export const hotspotScreen = {
  points: Array.from({ length: 7 }, () => ({ x: 0, y: 0, facing: 0 })),
  visorX: 0,
  live: false,
};

const hotspotListeners = new Set<() => void>();

export function onHotspots(l: () => void) {
  hotspotListeners.add(l);
  return () => {
    hotspotListeners.delete(l);
  };
}

export function emitHotspots() {
  hotspotListeners.forEach((l) => l());
}
