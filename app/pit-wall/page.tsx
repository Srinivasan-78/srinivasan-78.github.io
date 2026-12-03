import PitWall from "@/components/pages/PitWall";
import PageHead from "@/components/ui/PageHead";
import { pageMetadata } from "@/lib/seo";

/* /pit-wall: the site's own build telemetry (PROMPT.md §11). Linked only
   from the footer. The monitors read /pit-wall.json in the browser, so the
   page always shows the build that is actually deployed. */
export const metadata = pageMetadata({
  title: "Pit wall",
  description: "The numbers that cleared this build for release: script sizes against their budgets, Lighthouse scores and audit results.",
  path: "/pit-wall/",
});

export default function Page() {
  return (
    <main id="main" tabIndex={-1} className="page page--pit-wall" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead title="Pit wall" lede="The numbers that cleared this build for release." />
      </section>
      <section className="section band pitwall-wrap" data-theme="dark" aria-label="Build telemetry">
        <PitWall />
        <noscript>
          <p className="lede">The monitors need JavaScript. The raw numbers are in <a className="link link--inline" href="/pit-wall.json">pit-wall.json</a>.</p>
        </noscript>
        <p className="pitwall__note">Health checks run after every deploy, and any failure rolls back automatically.</p>
      </section>
    </main>
  );
}
