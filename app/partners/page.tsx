import Link from "next/link";
import HelmetArt from "@/components/ui/HelmetArt";
import PageHead from "@/components/ui/PageHead";
import { ROLE_HISTORY, tenureLabel, type ExperienceCompany } from "@/lib/data/experience";
import { upstreamChange } from "@/lib/github";
import { CONTRIBUTIONS, changeRef } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { dateLabel, rangeLabel, tidy } from "@/lib/text";

/* /partners: employers and upstream contributions (PROMPT.md §11).

   Names are set in type; there are no logos (rule 4). Each upstream change
   shows the state its host reported when the site was built, in the host's
   own word. Nothing here says "merged" unless the host does. A private
   upstream has no link and no state. */
export const metadata = pageMetadata({
  title: "Partners",
  description: "Teams and upstream: where I have worked, and what I have contributed to other people’s projects.",
  path: "/partners/",
});

/* What the work was, from the build brief's facts (§3). */
const WORK: Record<ExperienceCompany, string> = {
  "Thomson Reuters": "End-to-end CI/CD, configuration management and disaster-recovery automation for production microservices across AWS and Azure.",
  "Granite River Labs": "CI/CD and deployment tooling built from scratch across Linux, Windows and cloud.",
};

const STATE = { open: "Open", merged: "Merged", closed: "Closed" } as const;

export default function Partners() {
  return (
    <main id="main" tabIndex={-1} className="page page--partners" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead
          title="Teams & upstream."
          lede="Where I’ve worked, and code I’ve contributed to other people’s projects."
          art={<HelmetArt slug="multi-cloud-free-tier-platform" className="page-head__helmet" />}
        />
      </section>

      <section className="section band partners-list" data-theme="dark" aria-labelledby="teams-title">
        <h2 className="h-section" id="teams-title" data-reveal>
          Teams
        </h2>
        <ul className="plist">
          {ROLE_HISTORY.map((job) => (
            <li key={job.company} className="pitem">
              <h3 className="pitem__name">{job.company}</h3>
              <div className="pitem__body">
                <p>{WORK[job.company]}</p>
                <ul className="pitem__roles">
                  {job.roles.map((role) => (
                    <li key={role.start}>
                      {role.title} <span className="meta">{rangeLabel(role.start, role.end)}</span>
                    </li>
                  ))}
                </ul>
                <p className="meta">
                  {tenureLabel(job.company)}
                  {job.recognition ? ` · ${job.recognition}` : ""}
                </p>
                <p>
                  <Link className="link" href="/on-track/">
                    Read the race reports
                  </Link>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="section band partners-list" data-theme="dark" aria-labelledby="upstream-title">
        <h2 className="h-section" id="upstream-title" data-reveal>
          Upstream
        </h2>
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
                  <ul className="tags">
                    {c.pr.state ? <li className="badge">{STATE[c.pr.state]}</li> : null}
                    {change ? <li className="tag">Opened {dateLabel(change.createdAt.slice(0, 10))}</li> : null}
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
