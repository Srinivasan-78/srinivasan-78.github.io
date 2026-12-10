import { HELMET_FIT, HELMET_FRAME } from "@/lib/hero/helmetFit";

/* The stills' camera and pose (scripts/render-helmets.ts and
   scripts/render/entry.ts, "helmet" mode), as numbers: the live helmet
   starts from exactly these, and the callouts project with them. No
   three.js here. */
export const POSE = { yaw: 1.4, aspect: 800 / 680, fov: 30, z: 10 } as const;

/** The live canvas is larger than the still's box by this much on every
    side: turned to the front, the chin comes nearer and dips below it. */
export const BLEED = 0.07;

const TAN = Math.tan((POSE.fov * Math.PI) / 360);
/** World units per pivot unit, and the rig's height: entry.ts's placement. */
export const RIG_SCALE = (2 * POSE.z * TAN) / HELMET_FRAME.height;
export const RIG_Y = -HELMET_FRAME.centreY * RIG_SCALE;

/** A point on the helmet (its own units) as a fraction of the still's box. */
export function project(p: readonly [number, number, number], yaw: number, pitch: number): [number, number] {
  const s = HELMET_FIT.scale[0];
  const o = HELMET_FIT.position;
  const x0 = (p[0] * s + o[0]) * RIG_SCALE;
  const y0 = (p[1] * s + o[1]) * RIG_SCALE + RIG_Y;
  const z0 = (p[2] * s + o[2]) * RIG_SCALE;
  const x = x0 * Math.cos(yaw) + z0 * Math.sin(yaw);
  const z1 = -x0 * Math.sin(yaw) + z0 * Math.cos(yaw);
  const y = y0 * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z = y0 * Math.sin(pitch) + z1 * Math.cos(pitch);
  const half = (POSE.z - z) * TAN;
  return [0.5 + x / (2 * half * POSE.aspect), 0.5 - y / (2 * half)];
}
