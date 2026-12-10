import type { HistoryEntry } from "@/scripts/fetch-runs";
import { dateFormat } from "@/lib/dateFormat";

/* Tyre degradation (/pit-wall): how home's JavaScript and page weight move
   from build to build. Server-rendered SVG sparklines from the pit wall
   history, which CI appends to on the `pit-wall-data` branch and
   scripts/fetch-runs.ts copies into data/runs.json before the build.
   Builds on main are shown; until main has two, pull request builds are
   shown instead, and the heading note says which. */

const W = 240;
const H = 48;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : kb(bytes));
const DAY = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Spark({ id, label, points }: { id: string; label: string; points: { sha: string; builtAt: string; value: number }[] }) {
  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => (points.length === 1 ? W / 2 : 4 + (i / (points.length - 1)) * (W - 8));
  const y = (v: number) => H - 6 - ((v - lo) / span) * (H - 12);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const latest = points[points.length - 1];
  const first = points[0];
  const change = latest.value - first.value;
  return (
    <li className="monitor degradation">
      <h3 className="monitor__label">{label}</h3>
      <p className="monitor__value">{size(latest.value)}</p>
      <svg className="degradation__spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-t`}>
        <title id={`${id}-t`}>{`${label} over ${points.length} builds: ${size(first.value)} to ${size(latest.value)}`}</title>
        <path className="degradation__line" d={d} />
        <circle className="degradation__dot" cx={x(points.length - 1)} cy={y(latest.value)} r="2.5" />
      </svg>
      <p className="monitor__status">
        {points.length} builds · {change === 0 ? "no change" : `${change > 0 ? "+" : "−"}${size(Math.abs(change))}`} since {first.sha.slice(0, 7)} · low {size(lo)}, high {size(hi)}
      </p>
      <div className="sr-only">
        <table>
        <caption>{label} per build</caption>
        <thead>
          <tr>
            <th scope="col">Build</th>
            <th scope="col">Date</th>
            <th scope="col">Size</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={`${p.sha}-${p.builtAt}`}>
              <th scope="row">{p.sha.slice(0, 7)}</th>
              <td>{DAY.format(new Date(p.builtAt))}</td>
              <td>{size(p.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </li>
  );
}

export default function PitWallHistory({ history }: { history: HistoryEntry[] }) {
  const sorted = [...history].sort((a, b) => a.builtAt.localeCompare(b.builtAt));
  const main = sorted.filter((e) => e.ref === "main");
  const shown = main.length >= 2 ? main : sorted;
  const series = (pick: (e: HistoryEntry) => number | null) =>
    shown.flatMap((e) => {
      const value = pick(e);
      return typeof value === "number" && value > 0 ? [{ sha: e.sha, builtAt: e.builtAt, value }] : [];
    });
  const js = series((e) => e.homeJsBytes);
  const weight = series((e) => e.pageWeightBytes);

  return (
    <section className="pitwall__group" aria-labelledby="degradation-h">
      <h2 className="h-sub" id="degradation-h">
        Tyre degradation
      </h2>
      {js.length || weight.length ? (
        <>
          <p className="meta">
            Home, build by build{shown === main ? " on main" : ", pull request builds included"}. The last point is the newest build recorded
            before this one.
          </p>
          <ul className="monitors">
            {js.length ? <Spark id="spark-js" label="Home JavaScript, gzip" points={js} /> : null}
            {weight.length ? <Spark id="spark-weight" label="Home page weight" points={weight} /> : null}
          </ul>
        </>
      ) : (
        <p className="meta">No build history yet. CI records a point for each build on main and each pull request build.</p>
      )}
    </section>
  );
}
