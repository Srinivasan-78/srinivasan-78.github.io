import DeepDive from "@/components/sections/DeepDive";
import Hero, { type LatestShip } from "@/components/sections/Hero";
import HomeMotion from "@/components/sections/HomeMotion";
import LiveryWall from "@/components/sections/LiveryWall";
import Partners from "@/components/sections/Partners";
import PitStop from "@/components/sections/PitStop";
import ResumeCallout from "@/components/sections/ResumeCallout";
import Season from "@/components/sections/Season";
import Split from "@/components/sections/Split";
import Statement from "@/components/sections/Statement";
import Swagger from "@/components/sections/Swagger";
import Track from "@/components/sections/Track";
import Btn from "@/components/ui/Btn";
import { CERTS } from "@/lib/certs";
import { SKILL_DOMAINS } from "@/lib/data/skills";
import { GITHUB } from "@/lib/github";
import { HELMET_SHELL, HELMET_VIEW, HELMET_VISOR, helmetSvg } from "@/lib/livery";
import { CONTRIBUTIONS } from "@/lib/projects";
import { tidy } from "@/lib/text";
import { featuredProjects, wallProjects } from "@/lib/wall";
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

/* The HUD (§10 section 6). Every figure is a count of public things or a
   year count, computed at build; none is an outcome claim (rule 2). */
function hudStats() {
  return [
    { label: "Years on track", value: new Date().getUTCFullYear() - 2021 },
    { label: "Public repos", value: GITHUB.user?.publicReposOwned ?? Object.keys(GITHUB.repos).length },
    { label: "Upstream PRs", value: CONTRIBUTIONS.length },
    { label: "Certifications", value: CERTS.length },
  ];
}

const BRAND = { slug: "s78", title: "The #78 helmet", livery: { seed: "s78-brand", palette: 0 } };

export default function Home() {
  const domains = SKILL_DOMAINS.map((d) => ({
    id: d.id,
    label: d.label,
    description: tidy(d.description),
    skills: d.primarySkills.map((s) => ({ name: s.name, project: s.project })),
  }));
  return (
    <main id="main" tabIndex={-1} data-theme="dark">
      <Hero ship={latestShip()} />
      <Swagger />
      <Statement />
      <Track />
      <Split />
      <DeepDive
        domains={domains}
        stats={hudStats()}
        helmet={{ svg: helmetSvg(BRAND, "dive", true), shell: HELMET_SHELL, visor: HELMET_VISOR, view: { w: HELMET_VIEW.w, h: HELMET_VIEW.h } }}
      />
      <Season />
      <section className="wall section" data-theme="light" aria-labelledby="wall-title">
        <header className="wall__head">
          <h2 className="wall__title" id="wall-title" data-reveal>
            Livery wall
          </h2>
          <p className="wall__sub">Every project gets its own helmet. Hover to see how it’s built.</p>
        </header>
        <LiveryWall projects={wallProjects(featuredProjects())} />
        <div className="wall__cta">
          <Btn href="/off-track/">See the full garage</Btn>
        </div>
      </section>
      <PitStop />
      <ResumeCallout />
      <Partners />
      <HomeMotion />
      <div className="rotate" role="status">
        <TrackGlyph round={1} />
        <p className="rotate__title">Turn your phone upright.</p>
        <p>This lap runs in portrait.</p>
      </div>
    </main>
  );
}
