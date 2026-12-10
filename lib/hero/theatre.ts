"use client";

import state from "./theatre-state.json";

/* The deep-dive camera (PROMPT.md §4, §7 "pose to pose", §10 section 6):
   Theatre project "s78", sheet "deepDive", object "camera" with
   { yaw, pitch, zoom, lift, reach }. The keyframes live in
   theatre-state.json, in Theatre's own state format; the section's
   ScrollTrigger maps scroll progress 0 → 1 onto the sequence linearly, and
   the easing lives in the keyframes: the three-quarter turn and its hold,
   the wind-up (a pull-back and a nod), the swing to face the camera, a
   little past it and back, then the dolly. `reach` is the dolly: 0 where
   the helmet rests, 1 inside it (lib/hero/visorRig.ts turns it into a
   distance). What the camera passes through is in visorTrack.ts.

   Production does not ship @theatre/core: it would put the home route
   ~33 KB gzip over its 450 KB budget (465.7 KB measured). Instead this
   file evaluates the same JSON (Theatre's bezier keyframes, ~1 KB). In
   development, with ?studio in the URL, @theatre/core and
   @theatre/studio load lazily so the
   keyframes can be edited live; export the state from the studio and
   paste it into theatre-state.json to ship it. */

export type DiveCamera = { yaw: number; pitch: number; zoom: number; lift: number; reach: number };
type Keyframe = (typeof state.sheetsById.deepDive.sequence.tracksByObject.camera.trackData)["cam-yaw"]["keyframes"][number];

const sequence = state.sheetsById.deepDive.sequence;
export const DIVE_LENGTH = sequence.length;

const DEFAULTS: DiveCamera = { yaw: 0, pitch: 0, zoom: 1, lift: 0, reach: 0 };
const camTracks = sequence.tracksByObject.camera;
const tracks = (Object.keys(DEFAULTS) as (keyof DiveCamera)[]).map((prop) => {
  const id = (camTracks.trackIdByPropPath as Record<string, string>)[JSON.stringify([prop])];
  const keyframes = id ? (camTracks.trackData as Record<string, { keyframes: Keyframe[] }>)[id].keyframes : [];
  return { prop, keyframes };
});

/* cubic-bezier(x1, y1, x2, y2) at x: Newton steps, then bisection. */
function bezier(x1: number, y1: number, x2: number, y2: number, x: number) {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  const slope = (a: number, b: number, t: number) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  let t = x;
  for (let i = 0; i < 8; i++) {
    const d = at(x1, x2, t) - x;
    const s = slope(x1, x2, t);
    if (Math.abs(d) < 1e-6) return at(y1, y2, t);
    if (Math.abs(s) < 1e-6) break;
    t -= d / s;
  }
  let lo = 0;
  let hi = 1;
  t = x;
  for (let i = 0; i < 30; i++) {
    const v = at(x1, x2, t);
    if (Math.abs(v - x) < 1e-6) break;
    if (v < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return at(y1, y2, t);
}

function evaluate(keyframes: Keyframe[], position: number, fallback: number) {
  if (keyframes.length === 0) return fallback;
  if (position <= keyframes[0].position) return keyframes[0].value;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (position >= b.position) continue;
    if (!a.connectedRight) return a.value;
    const x = (position - a.position) / (b.position - a.position);
    const y = bezier(a.handles[2], a.handles[3], b.handles[0], b.handles[1], x);
    return a.value + (b.value - a.value) * y;
  }
  return keyframes[keyframes.length - 1].value;
}

/* Development only: the live Theatre objects, once loaded. */
let live: { set(position: number): DiveCamera } | null = null;
let onEdit: ((v: DiveCamera) => void) | null = null;

/* Opt in with ?studio, so the editor never covers the page by default. */
if (process.env.NODE_ENV === "development" && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("studio")) {
  void Promise.all([import("@theatre/core"), import("@theatre/studio")]).then(([core, studio]) => {
    studio.default.initialize();
    const sheet = core.getProject("s78", { state }).sheet("deepDive");
    const camera = sheet.object("camera", {
      yaw: core.types.number(0, { range: [-1, 1] }),
      pitch: core.types.number(0, { range: [-0.5, 0.5] }),
      zoom: core.types.number(1, { range: [0.5, 4] }),
      lift: core.types.number(0, { range: [-0.5, 0.5] }),
      reach: core.types.number(0, { range: [0, 1] }),
    });
    camera.onValuesChange((v) => onEdit?.(v));
    live = {
      set(position) {
        sheet.sequence.position = position;
        return camera.value;
      },
    };
  });
}

/** The camera at a sequence position (0 → DIVE_LENGTH). */
export function diveCameraAt(position: number): DiveCamera {
  if (live) return live.set(position);
  const out = { ...DEFAULTS };
  for (const { prop, keyframes } of tracks) out[prop] = evaluate(keyframes, position, DEFAULTS[prop]);
  return out;
}

/** Development: called when the studio changes the camera. */
export function onDiveCameraEdit(cb: ((v: DiveCamera) => void) | null) {
  onEdit = cb;
}
