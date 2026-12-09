/* Server-side: turns PROJECTS into what the Livery Wall and the project
   pages render (PROMPT.md §10 section 7). Text goes through tidy(); GitHub
   stats come from the build-time snapshot; private projects get no stats
   and no repo link (rule 10). */
import type { WallProject } from "@/components/sections/LiveryWall";
import { diagramParts, diagramSvg } from "./diagram";
import { repoStats } from "./github";
import { PROJECTS, type Project } from "./projects";
import { tidy } from "./text";
import { dateFormat } from "@/lib/dateFormat";

const DATE = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/* Live demos (rule 6). /devshed/ is another repository's Pages site on the
   same domain, so those links are root-relative and never a route here. */
export function demoLink(project: Project): { href: string; label: string } | undefined {
  if (!project.demo) return undefined;
  const url = new URL(project.demo);
  const own = url.hostname === "srinidevops.com" || url.hostname === "www.srinidevops.com";
  return { href: own ? url.pathname : project.demo, label: own ? "Open the live demo" : `Visit ${url.hostname}` };
}

export function repoLink(project: Project): { href: string; label: string } | undefined {
  if (project.private) return undefined;
  const link = project.links.find((l) => /github\.com|gitlab\.com/.test(l.url)) ?? project.links[0];
  return link ? { href: link.url, label: tidy(link.label) } : undefined;
}

export function projectStats(project: Project): WallProject["stats"] {
  if (project.private) return null;
  const stats = repoStats(project.repo);
  if (!stats) return null;
  const language = Object.entries(stats.languages).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { stars: stats.stars, language, pushed: DATE.format(new Date(stats.pushedAt)), pushedISO: stats.pushedAt };
}

/* Not a uniform grid (§10). Twelve columns: the featured card is 6 × 2 with
   a 6 and a 3 · 3 beside it, then the pattern 4 · 4 · 4 / 3 · 6 · 3 / 5 · 7
   repeats. Every third card sits 48 px lower. */
const AFTER_FEATURED = [3, 3, 3, 3];
const PATTERN = [4, 4, 4, 3, 6, 3, 5, 7];

export function wallProjects(list: Project[], { featureFirst = true }: { featureFirst?: boolean } = {}): WallProject[] {
  return list.map((project, i) => {
    const rest = i - (featureFirst ? 1 : 0);
    const span =
      featureFirst && i === 0 ? 6 : featureFirst && rest < AFTER_FEATURED.length ? AFTER_FEATURED[rest] : PATTERN[(rest - (featureFirst ? AFTER_FEATURED.length : 0)) % PATTERN.length];
    return {
      slug: project.slug,
      title: project.title,
      group: project.group,
      teaser: tidy(project.teaser),
      overview: tidy(project.overview),
      year: project.year,
      private: project.private,
      stack: project.stack,
      demo: demoLink(project),
      repo: repoLink(project),
      stats: projectStats(project),
      steps: project.architecture.map((s) => ({ label: tidy(s.label), body: tidy(s.body) })),
      diagrams: diagramParts(project.architecture).map((_, part) => diagramSvg(project, part, { columns: 3, idSuffix: "-drawer" })),
      /* The card's hover face: the first part in two columns, which fits the
         helmet's proportions and reads half again larger than three. */
      chart: project.architecture.length ? diagramSvg(project, 0, { columns: 2, idSuffix: "-card" }) : "",
      span,
      featured: featureFirst && i === 0,
      offset: i % 3 === 2,
    };
  });
}

/** Home: up to 14, in the proposed order (repo2graph pinned first). */
export function featuredProjects(): Project[] {
  return PROJECTS.filter((p) => p.featuredOrder !== undefined)
    .sort((a, b) => a.featuredOrder! - b.featuredOrder!)
    .slice(0, 14);
}
