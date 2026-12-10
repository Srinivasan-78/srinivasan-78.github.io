/* Scales and ticks for the hand-made SVG charts (components/charts/*).
   Pure functions, run at build time: the charts are server components and
   ship no JavaScript. */

export type Scale = (value: number) => number;

/** Maps [d0, d1] onto [r0, r1]; a flat domain maps to r0. */
export function linear([d0, d1]: [number, number], [r0, r1]: [number, number]): Scale {
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** A "nice" step (1, 2, 2.5 or 5 times a power of ten) at least `raw`. */
export function niceStep(raw: number) {
  if (raw <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10;
  return unit * power;
}

/** Ticks from 0 up to the first nice value at or above `max`, in `splits`
    steps. Whole numbers only (the charts count things). */
export function countTicks(max: number, splits = 2) {
  const step = Math.max(1, Math.ceil(niceStep(Math.max(max, 1) / splits)));
  const ticks = [0];
  while (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  if (ticks.length < 2) ticks.push(step);
  return ticks;
}

/** Milliseconds since the epoch for an ISO date (YYYY-MM-DD), in UTC. */
export const day = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

/** 1 January of every year inside [t0, t1], as { year, t }. */
export function yearTicks(t0: number, t1: number) {
  const ticks: { year: number; t: number }[] = [];
  for (let year = new Date(t0).getUTCFullYear(); year <= new Date(t1).getUTCFullYear(); year++) {
    const t = Date.UTC(year, 0, 1);
    if (t >= t0 && t <= t1) ticks.push({ year, t });
  }
  return ticks;
}

/** A whole-percent label for a share between 0 and 1. */
export const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Rounds a coordinate for the SVG markup (keeps the HTML small). */
export const r1 = (n: number) => Math.round(n * 10) / 10;
