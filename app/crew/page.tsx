import Link from "next/link";
import HelmetArt from "@/components/ui/HelmetArt";
import PageHead from "@/components/ui/PageHead";
import SectionHead from "@/components/ui/SectionHead";
import { ROLE_HISTORY, tenureLabel, type ExperienceCompany } from "@/lib/data/experience";
import { upstreamChange } from "@/lib/github";
import { CONTRIBUTIONS, changeRef } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { dateLabel, rangeLabel, tidy } from "@/lib/text";

/* /crew: employers and upstream contributions (PROMPT.md §11).

   Names are set in type; there are no logos (rule 4). Each upstream change
   shows the state its host reported when the site was built, in the host's
   own word. Nothing here says "merged" unless the host does. A private
   upstream has no link and no state. */
export const metadata = pageMetadata({
  title: "Crew",
  description: "Teams and upstream: where I have worked, and what I have contributed to other people’s projects.",
  path: "/crew/",
});

/* What the work was, from the build brief's facts (§3). */
const WORK: Record<ExperienceCompany, string> = {
  "Thomson Reuters": "End-to-end CI/CD, configuration management and disaster-recovery automation for production microservices across AWS and Azure.",
  "Granite River Labs": "CI/CD and deployment tooling built from scratch across Linux, Windows and cloud.",
};

const STATE = { open: "Open", merged: "Merged", closed: "Closed" } as const;

export default function Crew() {
  return (
    <main id="main" tabIndex={-1} className="page page--crew" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title="Teams & upstream."
          lede="Where I’ve worked, and code I’ve contributed to other people’s projects."
          art={<HelmetArt slug="multi-cloud-free-tier-platform" className="page-head__helmet" />}
        />
      </section>

      <section className="section band partners-list" id="teams" data-theme="dark" aria-labelledby="teams-title">
        <SectionHead id="teams-title" anchor="teams" n={1} total={2} title="Teams" rail={false} />
        <ul className="plist">
          {ROLE_HISTORY.map((job) => (
            <li key={job.company} className="pitem">
              <h3 className="pitem__name">{job.company}</h3>
              <div className="pitem__body">
                <p>{WORK[job.company]}</p>
                <ul className="pitem__roles">
                  {job.roles.map((role) => (
                    <li key={role.start}>
                      <span className="pitem__role">{role.title}</span> <span className="meta">{rangeLabel(role.start, role.end)}</span>
                    </li>
                  ))}
                </ul>
                <p className="meta">
                  {tenureLabel(job.company)}
                  {job.recognition ? ` · ${job.recognition}` : ""}
                </p>
                <p>
                  <Link className="link" href="/work/">
                    Read the race reports
                  </Link>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="section band partners-list" id="upstream" data-theme="dark" aria-labelledby="upstream-title">
        <SectionHead id="upstream-title" anchor="upstream" n={2} total={2} title="Upstream" rail={false} />
        <ul className="plist">
          {CONTRIBUTIONS.map((c) => {
            const change = upstreamChange(c.host, c.repo, c.pr.number);
            const ref = changeRef(c);
            return (
              <li key={`${c.repo}-${c.pr.number}`} className="pitem">
                <h3 className="pitem__name">
                  {c.project}{" "}
                  <span className="meta">
                    {ref}
                  </span>
                </h3>
                <div className="pitem__body">
                  <p className="pitem__title">{c.pr.title}</p>
                  <p>{tidy(c.pr.summary)}</p>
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
                      <div>
                        <dt>Change</dt>
                        <dd>{ref}</dd>
                      </div>
                    </dl>
                  ) : null}
                  <ul className="tags">
                    {c.stack.map((s) => (
                      <li key={s} className="tag">
                        {s}
                      </li>
                    ))}
                  </ul>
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
    </main>
  );
}
