"use client";

/* The livery reveal (PROMPT.md §10.1): one persistent effect shared by the
   WebGL stage (a shader mask) and the 2D hero (an SVG mask). The pointer
   handlers write here; the renderers read it every frame. Kept outside
   React so pointer moves never re-render anything. */

export const REVEAL = {
  /** Radius in CSS px: 140 on the 3D path, 120 under a finger on the 2D path. */
  radius3d: 140,
  radius2d: 120,
  /** On the hero head the 3D radius grows with the head: this fraction of
      the head box's height, never under radius3d. A fixed 140 px on the
      larger head showed a slice of visor over a slice of chin bar. */
  radiusOfHead: 0.3,
  /** The circle's centre is pulled this far from the pointer towards the
      visor's eye line (0.39 down the head box), so a pointer resting on the
      chin still opens the visor and the shell's curve above it. */
  visorPull: 0.5,
  visorY: 0.39,
  /** The ink outline outside the circle: a faint ghost of the helmet, so
      the head reads as wearing one before the pointer finds it. */
  ghost: 0.08,
  edge: 24,
  /** Fraction of the remaining distance covered per frame. */
  damping: 0.15,
  growMs: 200,
  shrinkMs: 150,
  holdMs: 300,
} as const;

type RevealState = {
  /** Pointer target in viewport CSS px. */
  x: number;
  y: number;
  /** True while the pointer is over the head or helmet. */
  over: boolean;
  /** The keyboard toggle: the whole helmet shows. */
  full: boolean;
  /** False once the head has left the viewport (and later, during the visor dive). */
  enabled: boolean;
};

export const reveal: RevealState = { x: 0, y: 0, over: false, full: false, enabled: true };

const listeners = new Set<() => void>();

/** Wake the render loop (the stage renders on demand). */
export function onRevealChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function setReveal(patch: Partial<RevealState>) {
  Object.assign(reveal, patch);
  listeners.forEach((l) => l());
}
