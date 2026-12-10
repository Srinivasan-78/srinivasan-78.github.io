import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import TrackGlyph from "@/components/rive/TrackGlyph";
import PageHead from "@/components/ui/PageHead";
import { TIMELINE, type TimelineRound } from "@/lib/data/timeline";
import { pageMetadata } from "@/lib/seo";
import { dateLabel, rangeLabel } from "@/lib/text";
import { isTodo } from "@/lib/todo";
import "./season.css";

/* /season: the career as a race calendar (v15 decisions). Every round is
   a dated fact from lib/data/timeline.ts (a draft until Srinivasan approves
   it at Checkpoint 2): its circuit, its date, what happened, and a link to
   the page that holds the detail. No detail is repeated here. The current
   round is the role still running (its end is "present"), and is the only
   red on the page.

   Every round draws a different real circuit (open map data, MIT, see
   CREDITS.md; never official track artwork), named under the event.
   Part B swaps the SVG for tracks.riv. */
export const metadata = pageMetadata({
  title: "Season",
  description: "The career so far as a race calendar: one line for each round, with a link to the full story.",
  path: "/season/",
});

const pad = (n: number) => String(n).padStart(2, "0");
/* "TBC", as a race calendar prints a round with no date yet. */
const yearOf = (r: TimelineRound) => (isTodo(r.start) ? "TBC" : r.start.slice(0, 4));

/* A role shows the date it began: how long it ran is on /work. */
function when(r: TimelineRound): string {
  if (r.kind === "role") return r.end === null ? rangeLabel(r.start, null) : dateLabel(r.start);
  return r.end ? rangeLabel(r.start, r.end) : dateLabel(r.start);
}

export default function Season() {
  const today = new Date().toISOString().slice(0, 10);
  const started = TIMELINE.filter((r) => !isTodo(r.start) && r.start <= today);
  /* The current round is the one still running: a role with no end date
     ("present"), latest start first. Single-date rounds (a release, a
     contribution) also have no end but are over the day they happen, so
     they only take the badge if no role is running. */
  const ongoing = started.filter((r) => r.kind === "role" && r.end === null);
  const current = (ongoing[ongoing.length - 1] ?? started[started.length - 1])?.round;
  const years = [...new Set(TIMELINE.map(yearOf))];
  return (
    <main id="main" tabIndex={-1} className="page page--season" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title="Season"
          lede={`${TIMELINE.length} rounds so far, in the order they happened.`}
          art={<TrackGlyph round={TIMELINE.find((r) => r.round === current)?.track ?? 0} className="page-head__track" />}
        />
      </section>
      <section className="section band calendar" data-theme="dark" aria-label="Rounds">
        {years.map((year) => {
          const rounds = TIMELINE.filter((r) => yearOf(r) === year);
          return (
            <section key={year} className="calendar__year" aria-labelledby={`season-${year}`}>
              <h2 className="calendar__label" id={`season-${year}`}>
                {year}
              </h2>
              <ol className="rounds" start={rounds[0].round}>
                {rounds.map((r) => (
                  <li key={r.round} id={`round-${pad(r.round)}`} className="round" aria-current={r.round === current ? "step" : undefined}>
                    <span className="round__num" aria-hidden="true">
                      {pad(r.round)}
                    </span>
                    <span className="round__track">
                      <TrackGlyph round={r.track} />
                    </span>
                    <div className="round__what">
                      <h3 className="round__event">
                        {r.event}
                        {r.round === current ? (
                          <span className="chip round__now">
                            <span className="chip__dot" aria-hidden="true" />
                            Current round
                          </span>
                        ) : null}
                      </h3>
                      <p className="round__circuit">
                        {r.circuit.name}
                        {r.circuit.debut ? `, first Grand Prix ${r.circuit.firstGp}` : ""}
                      </p>
                      {/* A date still to be confirmed keeps its TODO(srini)
                          marker in full (rule 1), as a quiet note. */}
                      {isTodo(r.start) ? <p className="round__todo">{r.start}</p> : null}
                    </div>
                    <p className="round__date">{isTodo(r.start) ? null : when(r)}</p>
                    <Link className="round__link" href={r.link.href}>
                      {r.link.label}
                      <span className="sr-only">: {r.event}</span>
                      <Icon name="arrowRight" size={16} />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </section>
    </main>
  );
}
