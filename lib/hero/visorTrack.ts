/* The visor dive's cue sheet (PROMPT.md §10 section 6, v15 "the visor dive
   must feel real"). Plain numbers, no three.js, so the section's scroll
   handler (components/sections/DeepDive.tsx) can set them on both paths;
   the 3D stage reads them every frame (components/gl/HeadRig.tsx), the 2D
   path moves its layers by them (visorPort.ts).

   The camera itself (the turn, the nod, the dolly) is keyframed in
   theatre-state.json. This sheet is everything the camera passes through,
   against the section's pinned scroll, 0 → 1:

     0.36  the hotspots leave; the helmet winds up and swings to face us
     0.39  the key light crosses it, and paints the livery in as it goes
     0.41  five red lights come on in the visor's reflection
     0.56  lights out: the glass clears and the dolly runs
     0.60  the eye port sweeps past, into the rush
     0.69  inside: breath on the glass, then the cockpit
     0.70  the wheel comes up to meet the camera
     0.80  its display scans on; the rev lights follow (hud.css)

   Every cue is a spline through [scroll, value] points: smooth, and it
   never overshoots a point, so scrubbing back plays it exactly in reverse. */

type Points = readonly (readonly [at: number, value: number])[];

/** Monotone cubic through the points (Fritsch–Carlson), held at both ends. */
export function spline(points: Points) {
  const n = points.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  const m = points.map((_, i) => (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const h = x1 - x0;
    const t = (x - x0) / h;
    const u = 1 - t;
    return y0 * (1 + 2 * t) * u * u + m[i] * h * t * u * u + y1 * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}

/** Where the hotspots hand over to the dive (with a little hysteresis). */
export const SPOTS_OUT = { off: 0.365, on: 0.35 } as const;
/** All five start lights go out together here. */
export const LIGHTS_OUT = 0.56;
/** Where the display is far enough up for the figures to roll. */
export const FIGURES = { on: 0.8, off: 0.6 } as const;

/** The key light's place across the helmet's box, 0 to 1 edge to edge:
    nowhere near it, and wholly past it. */
export const SWEEP = { off: -0.35, past: 1.25 } as const;

const CUES = {
  /** The key light crossing. */
  sweep: [[0.385, SWEEP.off], [0.53, 1.3], [0.6, 3.2]],
  /** Start lights showing in the reflection, 0 → 5. */
  lamps: [[0.41, 0], [0.53, 5]],
  /** The tinted glass clears. */
  clear: [[0.545, 0], [0.625, 1]],
  /** The reflection comes into focus. */
  focus: [[0.36, 0.3], [0.56, 1]],
  /** Metres run down the straight: creeps in the reflection, then runs. */
  travel: [[0, 0], [0.36, 5], [0.56, 11], [0.72, 48], [0.84, 60], [1, 66]],
  /** Lamps smear into lines, and the edges stretch. */
  rush: [[0.58, 0], [0.69, 1], [0.79, 0]],
  /** Breath on the inside of the glass. */
  fog: [[0.675, 0], [0.715, 1], [0.8, 0]],
  /** The eye port's inner edge: out of frame as we pass it, then settling
      back round the view. */
  port: [[0.7, 0], [0.84, 1]],
  /** The cockpit: halo and wheel. */
  cockpit: [[0.69, 0], [0.79, 1]],
  /** The wheel comes up and stops under the camera. */
  land: [[0.7, 0], [0.86, 1]],
  /** The display's scan. */
  boot: [[0.8, 0], [0.89, 1]],
} satisfies Record<string, Points>;

type Cue = keyof typeof CUES;
const tracks = Object.entries(CUES).map(([k, p]) => [k as Cue, spline(p)] as const);

/** Every cue, and the two camera moves the helmet's own pose (lib/shell/
    head.ts) does not carry: the nod and the dolly (theatre.ts). */
export type VisorPose = Record<Cue, number> & { at: number; live: boolean; pitch: number; reach: number };

/** The dive now. `live` is false until the section drives it (reduced
    motion, or no script yet), when the visor is glass and nothing moves. */
export const visorPose: VisorPose = {
  ...(Object.fromEntries(tracks.map(([k, f]) => [k, f(0)])) as Record<Cue, number>),
  at: 0,
  live: false,
  pitch: 0,
  reach: 0,
};

export function setVisor(at: number, camera: { pitch: number; reach: number }, live = true) {
  visorPose.at = at;
  visorPose.live = live;
  visorPose.pitch = camera.pitch;
  visorPose.reach = camera.reach;
  for (const [k, f] of tracks) visorPose[k] = f(at);
}
