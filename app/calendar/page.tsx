import TrackGlyph from "@/components/rive/TrackGlyph";
import PageHead from "@/components/ui/PageHead";
import { TIMELINE } from "@/lib/data/timeline";
import { pageMetadata } from "@/lib/seo";
import { dateLabel, rangeLabel } from "@/lib/text";
import { isTodo } from "@/lib/todo";

/* /calendar: the career as a race calendar (PROMPT.md §11). Every round is
   a dated fact from lib/data/timeline.ts (a draft until Srinivasan approves
   it at Checkpoint 2). The current round is the role still running (its
   end is "present"), and is the only red on the page.

   Every round draws a different real circuit (open map data, MIT, see
   CREDITS.md; never official track artwork), named under its outline.
   Part B swaps the SVG for tracks.riv. */
export const metadata = pageMetadata({
  title: "Calendar",
  description: "The career so far as a race calendar: the degree, each role, certifications, upstream contributions and first releases.",
  path: "/calendar/",
});

export default function Calendar() {
  const today = new Date().toISOString().slice(0, 10);
  const started = TIMELINE.filter((r) => !isTodo(r.start) && r.start <= today);
  /* The current round is the one still running: a role with no end date
     ("present"), latest start first. Single-date rounds (a release, a
     contribution) also have no end but are over the day they happen, so
     they only take the badge if no role is running. */
  const ongoing = started.filter((r) => r.kind === "role" && r.end === null);
  const current = (ongoing[ongoing.length - 1] ?? started[started.length - 1])?.round;
  return (
    <main id="main" tabIndex={-1} className="page page--calendar" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title="Calendar"
          lede={`${TIMELINE.length} rounds so far, in the order they happened.`}
          art={<TrackGlyph round={TIMELINE.find((r) => r.round === current)?.track ?? 0} className="page-head__track" />}
        />
      </section>
      <section className="section band rounds-wrap" data-theme="dark" aria-label="Rounds">
        <ol className="rounds">
          {TIMELINE.map((r) => (
            <li key={r.round} className="round" aria-current={r.round === current ? "step" : undefined}>
              <p className="round__n">
                Round {String(r.round).padStart(2, "0")}
                {r.round === current ? (
                  <span className="chip round__now">
                    <span className="chip__dot" aria-hidden="true" />
                    Current round
                  </span>
                ) : null}
              </p>
              <figure className="round__track">
                <TrackGlyph round={r.track} />
                <figcaption className="round__circuit">
                  {r.circuit.name}
                  {r.circuit.debut ? <span className="round__debut">First Grand Prix {r.circuit.firstGp}</span> : null}
                </figcaption>
              </figure>
              <div className="round__body">
                <h2 className="round__label">{r.label}</h2>
                <p className="meta round__date">{isTodo(r.start) ? r.start : r.end ? rangeLabel(r.start, r.end) : r.kind === "role" ? rangeLabel(r.start, null) : dateLabel(r.start)}</p>
                <p className="round__result">{r.result}</p>
                {r.items?.length ? (
                  <ul className="round__items">
                    {r.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
