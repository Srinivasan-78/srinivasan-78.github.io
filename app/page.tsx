import Hero, { type LatestShip } from "@/components/sections/Hero";
import TrackGlyph from "@/components/rive/TrackGlyph";
import { repoStats } from "@/lib/github";
import { PROJECTS } from "@/lib/projects";

/* Home (PROMPT.md §10). Phase 1 builds the loader and section 1, the hero.
   Sections 2 to 10 follow in Phase 2, in the order of the section score in
   BUILD_STATE.md.

   No metadata export: the root layout's title, description and social card
   describe this page. */

/* "Latest ship": the most recent push or release among the public projects
   that have a repository, from the build-time snapshot in data/github.json.
   Private and excluded repositories never qualify. Several projects can
   share one repository; the one highest on the Livery Wall wins the tie.
   With no snapshot there is no card, rather than a made-up one. */
function latestShip(): LatestShip | null {
  const dated = PROJECTS.flatMap((project) => {
    if (project.private || !project.repo) return [];
    const stats = repoStats(project.repo);
    if (!stats) return [];
    const release = stats.release?.publishedAt;
    const isRelease = !!release && release >= stats.pushedAt;
    return [{ project, date: isRelease ? release : stats.pushedAt, kind: isRelease ? ("release" as const) : ("push" as const) }];
  });
  dated.sort(
    (a, b) =>
      b.date.localeCompare(a.date) || (a.project.featuredOrder ?? 99) - (b.project.featuredOrder ?? 99),
  );
  const top = dated[0];
  if (!top) return null;
  return {
    slug: top.project.slug,
    title: top.project.title,
    date: top.date,
    kind: top.kind,
    dateLabel: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date(top.date),
    ),
  };
}

export default function Home() {
  return (
    /* tabIndex={-1} lets the skip link move focus here, not just the viewport. */
    <main id="main" tabIndex={-1} data-theme="dark">
      <Hero ship={latestShip()} />
      {/* Landscape phones (§12). The SVG stands in for rotate.riv. */}
      <div className="rotate" role="status">
        <TrackGlyph round={1} />
        <p className="rotate__title">Turn your phone upright.</p>
        <p>This lap runs in portrait.</p>
      </div>
    </main>
  );
}
