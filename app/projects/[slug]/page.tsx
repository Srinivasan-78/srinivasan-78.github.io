import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import Icon from "@/components/primitives/Icon";
import HelmetArt from "@/components/ui/HelmetArt";
import { PROJECTS, projectBySlug } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { tidy } from "@/lib/text";
import { wallProjects } from "@/lib/wall";

/* /projects/<slug>/: the project drawer's content as a full page (rule 7).
   It is the deep-link and search target for each helmet, statically
   generated for every project.

   The helmet carries the same view-transition-name as the drawer's
   thumbnail, so "Open full page" morphs one into the other where the
   browser supports it. Private projects show a badge in place of links and
   GitHub stats (rule 10). */
export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = projectBySlug(slug);
  if (!p) return {};
  return pageMetadata({ title: p.title, description: tidy(p.teaser), path: `/projects/${p.slug}/` });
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

  return (
    <main id="main" tabIndex={-1} className="page page--project" data-theme="dark">
      <article>
        <header className="section project-head band" data-theme="dark">
          <p>
            <Link className="link" href="/off-track/">
              <Icon name="arrowLeft" size={16} /> Off Track
            </Link>
          </p>
          <div className="project-head__grid">
            <div className="project-head__text">
              <h1 className="project-head__title" data-reveal>
                {p.title}
              </h1>
              <p className="meta">
                {p.group} · {p.year}
              </p>
              <p className="project-head__teaser">{p.teaser}</p>
              {p.private ? (
                <p className="badge">Private repository</p>
              ) : p.stats ? (
                <ul className="tags" aria-label="Repository">
                  <li className="tag">
                    <Icon name="star" size={16} /> {p.stats.stars}
                    <span className="sr-only"> stars</span>
                  </li>
                  {p.stats.language ? <li className="tag">{p.stats.language}</li> : null}
                  <li className="tag">
                    Updated <time dateTime={p.stats.pushedISO}>{p.stats.pushed}</time>
                  </li>
                </ul>
              ) : null}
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
            <HelmetArt
              slug={p.slug}
              className="project-head__helmet"
              alt={`${p.title}: helmet livery`}
              lazy={false}
              style={{ viewTransitionName: `helmet-${p.slug}` } as CSSProperties}
            />
          </div>
        </header>

        <section className="section project-body project-overview band" data-theme="dark" aria-labelledby="overview-title">
          <h2 className="h-sub" id="overview-title">
            Overview
          </h2>
          <p className="project-body__overview">{p.overview}</p>
          <ul className="tags project-overview__stack" aria-label="Stack">
            {p.stack.map((s) => (
              <li key={s} className="tag">
                {s}
              </li>
            ))}
          </ul>
        </section>

        <section className="section project-body band" data-theme="dark" aria-labelledby="built-title">
          <h2 className="h-section" id="built-title" data-reveal>
            How it is built
          </h2>
          {/* Narrow: the diagram, then the steps. Wide (app/pages.css): the
              steps read down the left at a prose measure while the diagram
              holds still in the right column. */}
          <div className="project-built">
            {p.diagrams.length ? (
              <div className="project-built__figs">
                {p.diagrams.map((svg, i) => (
                  <div key={i} className="diagram" dangerouslySetInnerHTML={{ __html: svg }} />
                ))}
              </div>
            ) : null}
            <ol className="steps project-built__steps">
              {p.steps.map((s) => (
                <li key={s.label}>
                  <strong>{s.label}</strong>
                  <span>{s.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {source.highlights.length ? (
          <section className="section project-body band" data-theme="dark" aria-labelledby="notes-title">
            <h2 className="h-section" id="notes-title" data-reveal>
              Worth knowing
            </h2>
            <ul className="notes">
              {source.highlights.map((h) => (
                <li key={h}>{tidy(h)}</li>
              ))}
            </ul>
          </section>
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
    </main>
  );
}
