import PrintOpen from "@/components/pages/PrintOpen";
import HelmetArt from "@/components/ui/HelmetArt";
import PageHead from "@/components/ui/PageHead";
import SectionHead from "@/components/ui/SectionHead";
import { INITIATIVES } from "@/lib/data/experience";
import { RECOMMENDATION } from "@/lib/data/recommendation";
import { upstreamChange } from "@/lib/github";
import { CONTRIBUTIONS, changeRef } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { dateLabel, tidy } from "@/lib/text";

/* /crew: people and community (v15 decisions): the recommendation and the
   upstream contributions, whose full detail lives here and nowhere else.

   Names are set in type; there are no logos (rule 4). Each upstream change
   shows the state its host reported when the site was built, in the host's
   own word. Nothing here says "merged" unless the host does. A private
   upstream has no link and no state. */
export const metadata = pageMetadata({
  title: "Crew",
  description: "A recommendation from a former manager, and the changes I have sent upstream to other people’s projects.",
  path: "/crew/",
});

const STATE = { open: "Open", merged: "Merged", closed: "Closed" } as const;

export default function Crew() {
  return (
    <main id="main" tabIndex={-1} className="page page--crew" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title="Crew"
          lede="People I’ve worked with, and projects I’ve sent code to."
          art={<HelmetArt slug="multi-cloud-free-tier-platform" className="page-head__helmet" />}
        />
      </section>

      <section className="section rec band" id="recommendation" data-theme="dark" aria-labelledby="rec-title">
        <SectionHead id="rec-title" anchor="recommendation" title="Recommendation" quiet />
        <figure className="rec__figure">
          {/* A quotation: never tidied, never edited (rule 1, §3). */}
          <blockquote className="rec__quote">
            <p>“{RECOMMENDATION.excerpt}”</p>
          </blockquote>
          <figcaption className="meta">{RECOMMENDATION.attribution}</figcaption>
        </figure>
        <details className="more rec__more">
          <summary className="more__summary">Read the full recommendation</summary>
          <blockquote className="more__body rec__full">
            <p>{RECOMMENDATION.text}</p>
          </blockquote>
        </details>
      </section>

      <section className="section band partners-list" id="upstream" data-theme="dark" aria-labelledby="upstream-title">
        <SectionHead id="upstream-title" anchor="upstream" title="Upstream" />
        <ul className="plist">
          {CONTRIBUTIONS.map((c) => {
            const change = upstreamChange(c.host, c.repo, c.pr.number);
            const ref = changeRef(c);
            const report = c.project === "Wireshark" ? INITIATIVES.find((i) => i.id === "grl-wireshark") : undefined;
            return (
              <li key={`${c.repo}-${c.pr.number}`} id={c.project.toLowerCase()} className="pitem">
                <h3 className="pitem__name">
                  {c.project}{" "}
                  <span className="meta">
                    {ref}
                  </span>
                </h3>
                <div className="pitem__body">
                  <p className="pitem__title">{c.pr.title}</p>
                  <p>{tidy(report?.summary ?? c.pr.summary)}</p>
                  {/* The facts the host reported, as a spec line; the stack
                      stays as tags, so a state never reads like a keyword. */}
                  {c.pr.state || change ? (
                    <dl className="spec">
                      {c.pr.state ? (
                        <div>
                          <dt>State</dt>
                          <dd>{STATE[c.pr.state]}</dd>
                        </div>
                      ) : null}
                      {change ? (
                        <div>
                          <dt>Opened</dt>
                          <dd>{dateLabel(change.createdAt.slice(0, 10))}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                  <ul className="tags">
                    {c.stack.map((s) => (
                      <li key={s} className="tag">
                        {s}
                      </li>
                    ))}
                  </ul>
                  {report ? (
                    <details className="more">
                      <summary className="more__summary">
                        More<span className="sr-only">: {tidy(report.title)}</span>
                      </summary>
                      <div className="more__body">
                        <h4 className="label">The problem</h4>
                        <p>{tidy(report.problem)}</p>
                        <h4 className="label">What I built</h4>
                        <p>{tidy(report.solution)}</p>
                      </div>
                    </details>
                  ) : null}
                  {c.url ? (
                    <p>
                      <a className="link" href={c.url} target="_blank" rel="noopener noreferrer">
                        Open {ref}
                        <span className="sr-only"> in {c.project} (opens in a new tab)</span>
                      </a>
                    </p>
                  ) : (
                    <p className="meta">The upstream repository is private, so there is no public link.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <PrintOpen />
    </main>
  );
}
