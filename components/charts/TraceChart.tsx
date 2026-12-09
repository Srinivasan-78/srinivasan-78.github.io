import { countTicks, day, linear, r1, yearTicks } from "@/lib/charts/scale";
import { dateFormat } from "@/lib/dateFormat";

/* A time-series line drawn at build time (a server component: no client
   JavaScript). One red line, recessive gridlines, shaded bands behind it.

   Layout: the outer <svg> has no viewBox, so its text and hairlines stay at
   their real pixel size at every width; positions are percentages. The
   line, bands and hover columns sit in a nested <svg> with a 1000 × 100
   viewBox stretched over the plot band (preserveAspectRatio="none", strokes
   non-scaling), so both layers share one x and y.

   Inspecting a value needs no script: each week is a hit column with a
   native <title> ("Week of 4 Mar 2024: 12"), and hovering it shows a
   hairline crosshair (CSS). The visually hidden table beside the chart
   carries every value for screen readers. */

export type TracePoint = { date: string; value: number };
export type TraceBand = { name: string; start: string; end: string | null };

type Props = {
  id: string;
  title: string;
  desc: string;
  points: TracePoint[];
  bands?: TraceBand[];
  /** Names the value in each hover title, e.g. "contributions". */
  unit: string;
};

/* The plot band inside the frame, as percentages of its height. */
const TOP = 12;
const BOTTOM = 86;

const WEEK = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function TraceChart({ id, title, desc, points, bands = [], unit }: Props) {
  const ts = points.map((p) => day(p.date));
  const t0 = ts[0];
  const t1 = ts[ts.length - 1];
  const ticks = countTicks(Math.max(0, ...points.map((p) => p.value)));
  const top = ticks[ticks.length - 1];

  /* Inner (viewBox) coordinates, and the same positions as outer percentages. */
  const x = linear([t0, t1], [0, 1000]);
  const y = linear([0, top], [100, 0]);
  const xPct = (t: number) => x(t) / 10;
  const yPct = (v: number) => TOP + (y(v) / 100) * (BOTTOM - TOP);

  const xs = ts.map(x);
  const d = points.map((p, i) => `${i ? "L" : "M"}${r1(xs[i])} ${r1(y(p.value))}`).join("");
  const clamp = (t: number) => Math.min(t1, Math.max(t0, t));
  const shaded = bands
    .map((b, i) => ({ ...b, i, from: x(clamp(day(b.start))), to: x(clamp(b.end ? day(b.end) : t1)) }))
    .filter((b) => b.to > b.from);
  const years = yearTicks(t0, t1).filter((tick) => xPct(tick.t) <= 94);

  return (
    <svg className="tchart" role="img" aria-labelledby={`${id}-t ${id}-d`} width="100%" height="100%">
      <title id={`${id}-t`}>{title}</title>
      <desc id={`${id}-d`}>{desc}</desc>
      <defs>
        <clipPath id={`${id}-reveal`}>
          <rect className="tchart__reveal" x="-10" y="-10" width="1020" height="120" />
        </clipPath>
      </defs>

      {ticks.map((v) => (
        <line key={v} className={v === 0 ? "tchart__axis" : "tchart__grid"} x1="0" x2="100%" y1={`${yPct(v)}%`} y2={`${yPct(v)}%`} />
      ))}

      {/* Year ticks along the baseline. */}
      {years.map((tick) => (
        <g key={tick.year}>
          <line className="tchart__axis" x1={`${xPct(tick.t)}%`} x2={`${xPct(tick.t)}%`} y1={`${BOTTOM}%`} y2={`${BOTTOM + 3}%`} />
          <text className="tchart__label" x={`${xPct(tick.t)}%`} dx="4" y={`${BOTTOM}%`} dy="18">
            {tick.year}
          </text>
        </g>
      ))}

      <svg x="0" y={`${TOP}%`} width="100%" height={`${BOTTOM - TOP}%`} viewBox="0 0 1000 100" preserveAspectRatio="none" overflow="visible" aria-hidden="true">
        {shaded.map((b) => (
          <rect key={b.name} className={b.i % 2 ? "tchart__band tchart__band--alt" : "tchart__band"} x={r1(b.from)} y="0" width={r1(b.to - b.from)} height="100" />
        ))}
        <path className="tchart__line" d={d} clipPath={`url(#${id}-reveal)`} />
        {points.map((p, i) => {
          const left = i ? (xs[i - 1] + xs[i]) / 2 : xs[i];
          const right = i < xs.length - 1 ? (xs[i] + xs[i + 1]) / 2 : xs[i];
          return (
            <g key={p.date} className="tchart__hit">
              <rect x={r1(left)} y="0" width={Math.max(0.5, r1(right - left))} height="100" />
              <line x1={r1(xs[i])} x2={r1(xs[i])} y1="0" y2="100" />
              <title>{`Week of ${WEEK.format(new Date(ts[i]))}: ${p.value} ${unit}`}</title>
            </g>
          );
        })}
      </svg>

      {/* Gridline values, just above each line (drawn over the trace). */}
      {ticks.map((v) => (
        <text key={v} className="tchart__label" x="0" y={`${yPct(v)}%`} dy="-6">
          {v}
        </text>
      ))}

      {/* Band names, inside the top-left of each band; every other one a
          line lower, so neighbours never run into each other on a phone. */}
      {shaded.map((b) => (
        <text key={b.name} className="tchart__label" x={`${b.from / 10}%`} dx="8" y={`${TOP}%`} dy={b.i % 2 ? 36 : 18}>
          {b.name}
        </text>
      ))}
    </svg>
  );
}
