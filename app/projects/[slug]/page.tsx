import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import Icon from "@/components/primitives/Icon";
import { PrintSheetFoot, PrintSheetHead } from "@/components/project/PrintSheet";
import { readmeCommands } from "@/components/project/readme";
import SpecFigure from "@/components/project/SpecFigure";
import SpecTable from "@/components/project/SpecTable";
import Terminal from "@/components/project/Terminal";
import HelmetSpin from "@/components/helmet/HelmetSpin";
import { helmetInfo } from "@/components/helmet/info";
import HelmetArt from "@/components/ui/HelmetArt";
import { NAV_ITEMS } from "@/lib/nav";
import { PROJECTS, projectBySlug } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { tidy } from "@/lib/text";
import { wallProjects } from "@/lib/wall";
import "@/components/project/project.css";
import "../../print.css";

/* /projects/<slug>/: the project drawer's content as a full page (rule 7),
   set as an engineering spec sheet. It is the deep-link and search target
   for each helmet, statically generated for every project.

   Articles in order: overview, the spec table, the architecture as FIG.
   plates with callouts, usage commands lifted from the README at build
   time (only when there are some), and the notes. Printed, it becomes a
   classification sheet with a QR code to the live page (app/print.css).

   The helmet carries the same view-transition-name as the drawer's
   thumbnail, so "Open full page" morphs one into the other where the
   browser supports it. Private projects show a badge in place of links and
   GitHub stats (rule 10). */
export const dynamicParams = false;

const GARAGE = NAV_ITEMS.find((n) => n.label === "Garage")!;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return {};
  return pageMetadata({ title: p.title, description: tidy(p.teaser), path: `/projects/${p.slug}/` });
}

/** The folder a project occupies in a shared repository, from its source link. */
function folderOf(repo: string | undefined, links: { url: string }[]): string | null {
  if (!repo) return null;
  const prefix = `https://github.com/${repo}/tree/`;
  const rest = links.find((l) => l.url.startsWith(prefix))?.url.slice(prefix.length).split("/").slice(1).join("/");
  return rest ? rest.replace(/\/$/, "") : null;
}

function Article({ no, id, title, children, className = "" }: { no: number; id: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`section project-body spec-art band ${className}`} data-theme="dark" aria-labelledby={`${id}-title`}>
      <header className="spec-art__head">
        <p className="spec-art__no" aria-hidden="true">
          {String(no).padStart(2, "0")}
        </p>
        <h2 className="h-section" id={`${id}-title`} data-reveal>
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const source = projectBySlug(slug);
  if (!source) notFound();
  const [p] = wallProjects([source], { featureFirst: false });

  const at = PROJECTS.findIndex((x) => x.slug === source.slug);
  const prev = PROJECTS[at - 1];
  const next = PROJECTS[at + 1];
  const extra = source.links.filter((l) => l.url !== p.repo?.href && l.url !== source.demo);
  const usage = source.private ? null : readmeCommands(source.slug);
  const folder = folderOf(source.repo, source.links);
  let no = 0;

  return (
    <main id="main" tabIndex={-1} className="page page--project" data-theme="dark">
      <PrintSheetHead path={`/projects/${p.slug}/`} index={at + 1} total={PROJECTS.length} />
      <article>
        <header className="section project-head band" data-theme="dark">
          <p className="project-head__back">
            <Link className="link" href={GARAGE.href}>
              <Icon name="arrowLeft" size={16} /> {GARAGE.label}
            </Link>
          </p>
          <div className="project-head__grid">
            <div className="project-head__text">
              <p className="spec-kicker">
                <span>Spec sheet</span>
                <span className="spec-kicker__no">
                  {String(at + 1).padStart(2, "0")} / {PROJECTS.length}
                </span>
              </p>
              <h1 className="project-head__title" data-reveal>
                {p.title}
              </h1>
              <p className="meta">
                {[p.group, p.year].filter(Boolean).join(" · ")}
              </p>
              <p className="project-head__teaser">{p.teaser}</p>
              {p.private ? <p className="badge">Private repository</p> : null}
              <ul className="project-head__links">
                {p.demo ? (
                  <li>
                    <a className="link" href={p.demo.href}>
                      {p.demo.label}
                    </a>
                  </li>
                ) : null}
                {p.repo ? (
                  <li>
                    <a className="link" href={p.repo.href} target="_blank" rel="noopener noreferrer">
                      {p.repo.label}
                      <Icon name="arrowUpRight" size={16} />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ) : null}
                {extra.map((l) => (
                  <li key={l.url}>
                    <a className="link" href={l.url} target="_blank" rel="noopener noreferrer">
                      {tidy(l.label)}
                      <Icon name="arrowUpRight" size={16} />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
                {p.private ? (
                  <li>
                    <Link className="link" href="/#contact">
                      Ask me about this project
                    </Link>
                  </li>
                ) : null}
              </ul>
            </div>
            <HelmetSpin info={helmetInfo(p)} kind="stage" className="project-head__spin">
              <HelmetArt
                slug={p.slug}
                className="project-head__helmet"
                alt={`${p.title}: helmet livery`}
                lazy={false}
                style={{ viewTransitionName: `helmet-${p.slug}` } as CSSProperties}
              />
            </HelmetSpin>
          </div>
        </header>

        <Article no={++no} id="overview" title="Overview" className="spec-overview">
          <p className="project-body__overview">{p.overview}</p>
          <SpecTable project={source} folder={folder} />
        </Article>

        <Article no={++no} id="built" title="How it is built">
          <div className="project-built">
            <SpecFigure project={source} />
            <ol className="steps project-built__steps">
              {p.steps.map((s) => (
                <li key={s.label}>
                  <strong>{s.label}</strong>
                  <span>{s.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </Article>

        {usage ? (
          <Article no={++no} id="usage" title="Usage" className="spec-usage">
            <p className="meta spec-usage__note">From the project’s README, as published.</p>
            <Terminal entry={usage} />
          </Article>
        ) : null}

        {source.highlights.length ? (
          <Article no={++no} id="notes" title="Worth knowing">
            <ul className="notes">
              {source.highlights.map((h) => (
                <li key={h}>{tidy(h)}</li>
              ))}
            </ul>
          </Article>
        ) : null}
      </article>

      <nav className="section project-nav band" data-theme="dark" aria-label="More projects">
        {prev ? (
          <Link className="project-nav__link" href={`/projects/${prev.slug}/`} rel="prev">
            <span className="meta">
              <Icon name="arrowLeft" size={16} /> Previous
            </span>
            <span className="project-nav__title">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="project-nav__link project-nav__link--next" href={`/projects/${next.slug}/`} rel="next">
            <span className="meta">
              Next <Icon name="arrowRight" size={16} />
            </span>
            <span className="project-nav__title">{next.title}</span>
          </Link>
        ) : null}
      </nav>
      <PrintSheetFoot />
    </main>
  );
}
