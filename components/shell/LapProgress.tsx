import type { CSSProperties } from "react";
import circuits from "@/data/circuits.json";
import "./lap.css";

/* Scroll progress as a lap (PROMPT.md §8 scroll progress, §14 goal-gradient):
   the real Suzuka outline (data/circuits.json, bacinger/f1-circuits, MIT, see
   CREDITS.md) in the bottom-right corner, with the #78 marker running the
   lap as the page scrolls and the trace drawing in behind it.

   No script: a server component rendered into the static HTML, driven by
   CSS alone (animation-timeline: scroll(root) on offset-distance and the
   trace's dash). Where scroll timelines are missing it is not shown at
   all (lap.css). The id keeps Shell's nav-theme flip, which sets
   data-nav-theme on #progress, so the lap reads on light sections too.

   Decorative: the page already says where it is, so it is aria-hidden and
   takes no pointer events. */

/* The box in CSS px: WIDTH wide, cropped to the outline (plus PAD units)
   so the circuit fills it. The marker's offset-path is in the box's own
   px, so it gets the same path moved and scaled at build time. */
const WIDTH = 104;
const PAD = 4;

const suzuka = circuits.find((c) => c.id === "jp-1962") ?? circuits[0];

/* The outlines use absolute M/L commands only: pairs of x y numbers. */
const nums = (suzuka.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const xs = nums.filter((_, i) => i % 2 === 0);
const ys = nums.filter((_, i) => i % 2 === 1);
const box = {
  x: Math.min(...xs) - PAD,
  y: Math.min(...ys) - PAD,
  w: Math.max(...xs) - Math.min(...xs) + 2 * PAD,
  h: Math.max(...ys) - Math.min(...ys) + 2 * PAD,
};
const k = WIDTH / box.w;
const HEIGHT = Math.round(box.h * k);
let n = 0;
const scaled = suzuka.d.replace(/-?\d+(\.\d+)?/g, (v) => {
  const origin = n++ % 2 === 0 ? box.x : box.y;
  return String(Math.round((Number(v) - origin) * k * 10) / 10);
});
const viewBox = [box.x, box.y, box.w, box.h].map((v) => Math.round(v * 10) / 10).join(" ");

export default function LapProgress() {
  return (
    <div
      className="lap"
      id="progress"
      data-nav-theme="dark"
      aria-hidden="true"
      style={{ "--lap-w": `${WIDTH}px`, "--lap-h": `${HEIGHT}px`, "--lap-path": `path("${scaled}")` } as CSSProperties}
    >
      <svg className="lap__map" viewBox={viewBox} width={WIDTH} height={HEIGHT} fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        <path className="lap__track" d={suzuka.d} />
        <path className="lap__run" d={suzuka.d} pathLength={1} />
        <path className="lap__line" d={suzuka.tick} />
      </svg>
      <span className="lap__car">78</span>
    </div>
  );
}
