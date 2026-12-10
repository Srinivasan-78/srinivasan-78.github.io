import type { Run } from "@/scripts/fetch-runs";
import { dateFormat } from "@/lib/dateFormat";

/* Workflow runs as laps (/pit-wall). Server-rendered SVG from
   data/runs.json, which scripts/fetch-runs.ts writes before the build: no
   script and no request in the browser.

   Each completed run is a lap, oldest on the left; its time is the run's
   duration. A failed run is a DNF, a cancelled one a red flag, and a
   deploy whose rollback step ran a safety car: those laps are not
   classified, so they sit in the lane under the trace instead of on it.
   The fastest classified lap carries the one red mark, a short tick.
   The SVG has a title and a description, and the same numbers are in a
   visually hidden table. */

type Result = "classified" | "dnf" | "red-flag" | "safety-car";

const W = 600;
const H = 220;
const PAD = { left: 52, right: 16, top: 28, bottom: 56 };
const LANE_Y = H - 30;

export function lapResult(run: Run): Result {
  if (run.rollback) return "safety-car";
  if (run.conclusion === "success") return "classified";
  if (run.conclusion === "cancelled") return "red-flag";
  if (run.conclusion === "skipped" || run.conclusion === "neutral") return "red-flag";
  return "dnf";
}

const RESULT_LABEL: Record<Result, string> = {
  classified: "Classified",
  dnf: "DNF (failed)",
  "red-flag": "Red flag (cancelled)",
  "safety-car": "Safety car (rolled back)",
};

export const lapTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const DAY = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Mark({ result, x }: { result: Exclude<Result, "classified">; x: number }) {
  if (result === "dnf")
    return (
      <path
        className="lapchart__mark"
        d={`M${x - 4} ${LANE_Y - 4}L${x + 4} ${LANE_Y + 4}M${x + 4} ${LANE_Y - 4}L${x - 4} ${LANE_Y + 4}`}
      />
    );
  if (result === "red-flag")
    return <path className="lapchart__mark lapchart__mark--fill" d={`M${x - 3} ${LANE_Y + 5}V${LANE_Y - 5}H${x + 5}V${LANE_Y}H${x - 3}`} />;
  return <rect className="lapchart__mark" x={x - 4} y={LANE_Y - 4} width="8" height="8" transform={`rotate(45 ${x} ${LANE_Y})`} />;
}

export function LapKey() {
  const at = 8;
  const icon = (result: Exclude<Result, "classified">) => (
    <svg className="lapchart__key-icon" viewBox={`0 ${LANE_Y - 8} 16 16`} aria-hidden="true">
      <Mark result={result} x={at} />
    </svg>
  );
  return (
    <ul className="lapchart__key">
      <li>
        <svg className="lapchart__key-icon" viewBox="0 0 16 16" aria-hidden="true">
          <path className="lapchart__fastest" d="M8 2V14" />
        </svg>
        Fastest lap
      </li>
      <li>{icon("dnf")}DNF: the run failed</li>
      <li>{icon("red-flag")}Red flag: the run was cancelled</li>
      <li>{icon("safety-car")}Safety car: the deploy rolled back</li>
    </ul>
  );
}

export default function LapChart({ id, title, runs }: { id: string; title: string; runs: Run[] }) {
  if (!runs.length) {
    return (
      <figure className="lapchart">
        <figcaption className="lapchart__title">{title}</figcaption>
        <p className="meta">No completed runs in the snapshot.</p>
      </figure>
    );
  }
  const laps = runs.map((run, i) => ({ run, lap: i + 1, result: lapResult(run) }));
  const timed = laps.filter((l) => l.result === "classified" && l.run.duration != null);
  const times = timed.map((l) => l.run.duration as number);
  const lo = times.length ? Math.min(...times) : 0;
  const hi = times.length ? Math.max(...times) : 60;
  /* A few very long laps (a cold cache, a stuck runner) would flatten the
     rest: the scale stops at four times the median lap, and a longer lap is
     drawn at the top edge with a caret and its own time. */
  const sortedTimes = [...times].sort((a, b) => a - b);
  const median = sortedTimes.length ? sortedTimes[Math.floor(sortedTimes.length / 2)] : 60;
  const cap = Math.max(median * 4, lo + 10);
  const top = Math.min(hi, cap);
  const span = Math.max(top - lo, 10);
  const yMin = Math.max(0, lo - span * 0.15);
  const yMax = top + span * 0.15;
  const plotW = W - PAD.left - PAD.right;
  const plotBottom = LANE_Y - 22;
  const x = (lap: number) => PAD.left + (laps.length === 1 ? plotW / 2 : ((lap - 1) / (laps.length - 1)) * plotW);
  const y = (s: number) => plotBottom - ((Math.min(s, yMax) - yMin) / (yMax - yMin)) * (plotBottom - PAD.top);
  const over = timed.filter((l) => (l.run.duration as number) > yMax);
  const fastest = timed.reduce<(typeof timed)[number] | null>((best, l) => (!best || (l.run.duration as number) < (best.run.duration as number) ? l : best), null);

  /* The trace breaks at every lap that was not classified. */
  const segments: string[] = [];
  let current = "";
  for (const l of laps) {
    if (l.result === "classified" && l.run.duration != null) {
      current += `${current ? "L" : "M"}${x(l.lap).toFixed(1)} ${y(l.run.duration).toFixed(1)}`;
    } else if (current) {
      segments.push(current);
      current = "";
    }
  }
  if (current) segments.push(current);

  const counts = { dnf: 0, "red-flag": 0, "safety-car": 0 };
  for (const l of laps) if (l.result !== "classified") counts[l.result] += 1;
  const first = laps[0].run;
  const last = laps[laps.length - 1].run;
  const ticks = !timed.length ? [] : [yMin + (yMax - yMin) * 0.1, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.1].map((s) => Math.round(s));
  const desc = [
    `${laps.length} completed runs from ${DAY.format(new Date(first.created_at))} to ${DAY.format(new Date(last.created_at))}.`,
    `${timed.length} classified, ${counts.dnf} DNF, ${counts["red-flag"]} red flag, ${counts["safety-car"]} safety car.`,
    fastest ? `Fastest lap ${lapTime(fastest.run.duration as number)}, lap ${fastest.lap}, commit ${fastest.run.head_sha}.` : "No classified lap.",
  ].join(" ");

  return (
    <figure className="lapchart">
      <figcaption className="lapchart__title">{title}</figcaption>
      {/* Focusable so a keyboard can scroll it on a narrow screen. */}
      <div className="lapchart__scroll" role="region" aria-label={`${title} laps, scrollable`} tabIndex={0}>
        <svg className="lapchart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-t ${id}-d`}>
          <title id={`${id}-t`}>{`${title}: run time per lap`}</title>
          <desc id={`${id}-d`}>{desc}</desc>
          {ticks.map((s) => (
            <g key={s}>
              <line className="lapchart__grid" x1={PAD.left} x2={W - PAD.right} y1={y(s)} y2={y(s)} />
              <text className="lapchart__axis" x={PAD.left - 8} y={y(s)} textAnchor="end" dominantBaseline="middle">
                {lapTime(s)}
              </text>
            </g>
          ))}
          {laps
            .filter((l) => l.result !== "classified")
            .map((l) => (
              <line key={`i${l.lap}`} className="lapchart__incident" x1={x(l.lap)} x2={x(l.lap)} y1={PAD.top} y2={LANE_Y - 8} />
            ))}
          {segments.map((d) => (
            <path key={d} className="lapchart__trace" d={d} />
          ))}
          {timed.map((l) => (
            <circle key={l.lap} className="lapchart__dot" cx={x(l.lap)} cy={y(l.run.duration as number)} r="2.5" />
          ))}
          {over.map((l) => (
            <g key={`o${l.lap}`}>
              <path className="lapchart__over" d={`M${x(l.lap) - 4} ${PAD.top - 4}L${x(l.lap)} ${PAD.top - 10}L${x(l.lap) + 4} ${PAD.top - 4}Z`} />
              <text className="lapchart__axis" x={x(l.lap) + 7} y={PAD.top - 5}>
                {lapTime(l.run.duration as number)}
              </text>
            </g>
          ))}
          {!timed.length ? (
            <text className="lapchart__axis" x={PAD.left + plotW / 2} y={(PAD.top + plotBottom) / 2} textAnchor="middle">
              No classified lap in this window
            </text>
          ) : null}
          {fastest ? (
            <g>
              <path className="lapchart__fastest" d={`M${x(fastest.lap)} ${y(fastest.run.duration as number) - 6}V${y(fastest.run.duration as number) - 18}`} />
              <text
                className="lapchart__label"
                x={x(fastest.lap)}
                y={y(fastest.run.duration as number) - 22}
                textAnchor={fastest.lap / laps.length > 0.8 ? "end" : fastest.lap / laps.length < 0.2 ? "start" : "middle"}
              >
                Fastest {lapTime(fastest.run.duration as number)}
              </text>
            </g>
          ) : null}
          <line className="lapchart__lane" x1={PAD.left} x2={W - PAD.right} y1={LANE_Y} y2={LANE_Y} />
          {laps.map((l) => (l.result === "classified" ? null : <Mark key={`m${l.lap}`} result={l.result} x={x(l.lap)} />))}
          <text className="lapchart__axis" x={PAD.left} y={H - 6}>
            Lap 1 · {DAY.format(new Date(first.created_at))}
          </text>
          <text className="lapchart__axis" x={W - PAD.right} y={H - 6} textAnchor="end">
            Lap {laps.length} · {DAY.format(new Date(last.created_at))}
          </text>
        </svg>
      </div>
      <div className="sr-only">
        <table>
        <caption>{title}: every completed run</caption>
        <thead>
          <tr>
            <th scope="col">Lap</th>
            <th scope="col">Date</th>
            <th scope="col">Commit</th>
            <th scope="col">Trigger</th>
            <th scope="col">Result</th>
            <th scope="col">Time</th>
          </tr>
        </thead>
        <tbody>
          {laps.map((l) => (
            <tr key={l.run.id}>
              <th scope="row">{l.lap}</th>
              <td>{DAY.format(new Date(l.run.created_at))}</td>
              <td>{l.run.head_sha}</td>
              <td>{l.run.event.replaceAll("_", " ")}</td>
              <td>
                {RESULT_LABEL[l.result]}
                {fastest?.lap === l.lap ? ", fastest lap" : ""}
              </td>
              <td>{l.run.duration == null ? "Not recorded" : lapTime(l.run.duration)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
