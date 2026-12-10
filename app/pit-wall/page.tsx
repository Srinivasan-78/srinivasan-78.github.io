import LapChart, { LapKey } from "@/components/pages/LapChart";
import PitWall from "@/components/pages/PitWall";
import PitWallHistory from "@/components/pages/PitWallHistory";
import PageHead from "@/components/ui/PageHead";
import raw from "@/data/runs.json";
import { pageMetadata } from "@/lib/seo";
import type { RunsFile } from "@/scripts/fetch-runs";
import { dateFormat } from "@/lib/dateFormat";
import "./pit-wall.css";

/* /pit-wall: the site's own build telemetry (PROMPT.md §11). Linked only
   from the footer. The monitors read /pit-wall.json in the browser, so the
   page always shows the build that is actually deployed. The laps and the
   build history are drawn at build time from data/runs.json
   (scripts/fetch-runs.ts), with no request from the browser. */
export const metadata = pageMetadata({
  title: "Pit wall",
  description: "The numbers that cleared this build for release: script sizes against their budgets, Lighthouse scores and audit results.",
  path: "/pit-wall/",
});

const data = raw as unknown as RunsFile;
const LAPS = 30;
const WHEN = dateFormat({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" });

export default function Page() {
  const runs = (workflow: "deploy" | "ci") => data.runs.filter((r) => r.workflow === workflow).slice(-LAPS);
  return (
    <main id="main" tabIndex={-1} className="page page--pit-wall" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead title="Pit wall" lede="Every deploy as a lap, and the numbers that cleared this build for release." />
      </section>
      <section className="section band pitwall-laps" data-theme="dark" aria-labelledby="laps-h">
        <h2 className="h-sub" id="laps-h">
          Workflow runs as laps
        </h2>
        <p className="meta">
          Each completed GitHub Actions run is a lap, timed from start to finish, oldest on the left.
          {data.fetchedAt ? ` Snapshot read from GitHub on ${WHEN.format(new Date(data.fetchedAt))}.` : " No snapshot from GitHub yet."}
        </p>
        <div className="pitwall-laps__grid">
          <LapChart id="laps-deploy" title="Deploy" runs={runs("deploy")} />
          <LapChart id="laps-ci" title="CI checks" runs={runs("ci")} />
        </div>
        <LapKey />
        <PitWallHistory history={data.history} />
        <p className="pitwall__note">Health checks run after every deploy, and any failure rolls back automatically.</p>
      </section>
      {/* The live monitors read /pit-wall.json after load (it is written
          after the build), so they come after the build-time laps: when
          they fill in, nothing on screen above them moves (CLS). */}
      <section className="section band pitwall-wrap" data-theme="dark" aria-label="Build telemetry">
        <PitWall />
        <noscript>
          <p className="lede">The monitors need JavaScript. The raw numbers are in <a className="link link--inline" href="/pit-wall.json">pit-wall.json</a>.</p>
        </noscript>
      </section>
    </main>
  );
}
