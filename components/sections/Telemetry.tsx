import StintBars from "@/components/charts/StintBars";
import TraceChart from "@/components/charts/TraceChart";
import { percent } from "@/lib/charts/scale";

/* Telemetry (§11): two charts styled like a timing screen, not a dashboard.

   1. Speed trace: weekly public GitHub contributions since 2021 as one red
      line, with the career eras shaded as sectors.
   2. Stint chart: one bar per year, split by language like tyre stints.

   Both are hand-made SVG rendered at build time from the build data
   (components/charts/*): a server component, so the section ships no
   JavaScript and has no loading or failure state. (Owner decision, 9 Dec
   2026: ECharts' lazy chunk was 181.5 KB gzip against the 80 KB budget,
   so it was replaced.) Each chart is role="img" with a title and a
   description, every mark has a native hover title, and a visually hidden
   data table carries every value.

   Colour: the line is the one red mark. The stints are tints of the text
   colour, told apart by their labels (never by colour alone), with a 2 px
   gap in the surface colour between them. Colour follows the language, not
   its rank in a given year. */

export type Week = { week: string; count: number };
export type Stint = { year: number; parts: { name: string; share: number }[] };
export type Sector = { name: string; start: string; end: string | null };

type Props = { weeks: Week[] | null; stints: Stint[]; sectors: Sector[] };

export default function Telemetry({ weeks, stints, sectors }: Props) {
  return (
    <div className="charts">
      <figure className="chart">
        <figcaption className="chart__title">Speed trace: public contributions per week</figcaption>
        {weeks?.length ? (
          <>
            <div className="chart__frame chart__frame--trace">
              <TraceChart
                id="trace"
                title="Speed trace: public GitHub contributions per week"
                desc={`Weekly public GitHub contributions from ${weeks[0].week} to ${weeks[weeks.length - 1].week}, with the career eras (${sectors.map((s) => s.name).join(", ")}) shaded as sectors.`}
                points={weeks.map((w) => ({ date: w.week, value: w.count }))}
                bands={sectors}
                unit="contributions"
              />
            </div>
            <div className="sr-only">
              <table>
                <caption>Public GitHub contributions per week</caption>
                <thead>
                  <tr>
                    <th scope="col">Week starting</th>
                    <th scope="col">Contributions</th>
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((w) => (
                    <tr key={w.week}>
                      <th scope="row">{w.week}</th>
                      <td>{w.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="chart__todo">
            TODO(srini): the weekly contribution data needs a GitHub token. Run <code>scripts/fetch-github.ts</code> with <code>GITHUB_TOKEN</code> set on the main PC.
          </p>
        )}
      </figure>
      <figure className="chart">
        <figcaption className="chart__title">Stints: public code by language, per year</figcaption>
        {stints.length ? (
          <>
            <StintBars
              id="stints"
              title="Stints: public code by language, per year"
              desc={`Share of public code by language, one bar per year (${stints.length > 1 ? `${stints[0].year} to ${stints[stints.length - 1].year}` : stints[0].year}): ${stints.map((s) => `${s.year}: ${s.parts.map((p) => `${p.name} ${percent(p.share)}`).join(", ")}`).join("; ")}.`}
              rows={stints.map((s) => ({ label: String(s.year), parts: s.parts }))}
            />
            <div className="sr-only">
              <table>
                <caption>Share of public code by language, per year</caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Language</th>
                    <th scope="col">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {stints.flatMap((s) =>
                    s.parts.map((p) => (
                      <tr key={`${s.year}-${p.name}`}>
                        <th scope="row">{s.year}</th>
                        <td>{p.name}</td>
                        <td>{percent(p.share)}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="chart__todo">TODO(srini): no language data in the GitHub snapshot yet.</p>
        )}
      </figure>
    </div>
  );
}
