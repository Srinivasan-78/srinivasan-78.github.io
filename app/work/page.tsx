import Link from "next/link";
import PrintOpen from "@/components/pages/PrintOpen";
import Telemetry from "@/components/sections/Telemetry";
import Btn from "@/components/ui/Btn";
import HelmetArt from "@/components/ui/HelmetArt";
import PageHead from "@/components/ui/PageHead";
import SectionHead from "@/components/ui/SectionHead";
import { CERTS } from "@/lib/certs";
import { CLEARANCE_DATA } from "@/lib/data/authorization";
import { DEGREE, LANGUAGES, UNIVERSITY_PROJECTS } from "@/lib/data/education";
import { type ExperienceCompany, formatDuration, INITIATIVES, monthsBetween, ROLE_HISTORY } from "@/lib/data/experience";
import { PROFILE } from "@/lib/data/profile";
import { GITHUB } from "@/lib/github";
import { RESUME_HREF, SITE_URL } from "@/lib/nav";
import { pageMetadata } from "@/lib/seo";
import { rangeLabel, tidy } from "@/lib/text";

/* /work: work and experience (PROMPT.md §11).

   Race reports (all initiatives, grouped by company under the role
   history), then education, languages, certifications, work
   authorization and the telemetry charts. One home per fact (v15): the
   recommendation and the upstream changes are on /crew, the timing tower
   on /garage. Everything is rendered from
   the typed content modules; the only figures are dates, durations computed
   at build, and counts of public things (rule 2).

   The page prints (recruiters print): see the print block in pages.css. */
export const metadata = pageMetadata({
  title: "Work",
  description: "Site reliability and AI engineering at Thomson Reuters and Granite River Labs, with education, certifications and work authorization.",
  path: "/work/",
});

const STINT_PARTS = 4;

/* Tyre stints: each year's public code by language, the largest four named
   and the rest folded into "Other" (never a generated ninth colour). */
function stints() {
  return GITHUB.languagesByYear.map(({ year, languages }) => {
    const total = languages.reduce((sum, l) => sum + l.bytes, 0) || 1;
    const top = languages.slice(0, STINT_PARTS).map((l) => ({ name: l.name, share: l.bytes / total }));
    const rest = languages.slice(STINT_PARTS).reduce((sum, l) => sum + l.bytes, 0);
    return { year, parts: rest ? [...top, { name: "Other", share: rest / total }] : top };
  });
}

/* The career eras the speed trace is shaded with. */
const SECTORS = [
  { name: "MIT", start: "2021-01-01", end: "2021-09-01" },
  { name: "Granite River Labs", start: "2021-09-01", end: "2023-06-01" },
  { name: "Thomson Reuters", start: "2023-06-01", end: null },
];

/* The page's sections, in order: the index under the head, the numbered
   headings and the rail all read from this, so they cannot disagree.
   `anchor` is the section's id (the deep link); `id` its heading's. */
const SECTIONS = [
  { anchor: "race-reports", id: "reports-title", title: "Race reports" },
  { anchor: "education", id: "school-title", title: "Education" },
  { anchor: "certifications", id: "certs-title", title: `${CERTS.length} certifications`, short: "Certifications" },
  { anchor: "authorization", id: "auth-title", title: "Work authorization", short: "Authorization" },
  { anchor: "telemetry", id: "telemetry-title", title: "Telemetry" },
] as const;

function Head({ at }: { at: number }) {
  const s = SECTIONS[at];
  return <SectionHead {...s} n={at + 1} total={SECTIONS.length} />;
}

/* Said once: the role history under the name has the titles and the dates. */
const LEDE =
  "I own end-to-end CI/CD, configuration management and disaster-recovery automation for production microservices across AWS and Azure: GitHub Actions automation, automated rollback and recovery pipelines, and Datadog dashboards and alerting built into the pipelines.";

/* What a past job was, where the race reports do not say it. */
const JOB_NOTE: Partial<Record<ExperienceCompany, string>> = {
  "Granite River Labs": "CI/CD and deployment tooling built from scratch across Linux, Windows and cloud.",
};

/* The Wireshark installer was sent upstream, so its report is on /crew. */
const ON_CREW = "grl-wireshark";

const slug = (company: string) => company.replace(/\W+/g, "-").toLowerCase();
const pad = (n: number) => String(n).padStart(2, "0");

export default function Work() {
  const years = [...new Set(CERTS.map((c) => c.year))];
  return (
    <main id="main" tabIndex={-1} className="page page--work" data-theme="dark">
      <section className="section" data-theme="dark">
        <PageHead title="Work" lede={LEDE} art={<HelmetArt slug="self-healing-deployment" className="page-head__helmet" />}>
          <p className="page-head__actions">
            <Btn href={RESUME_HREF} variant="primary" download>
              Download resume
            </Btn>
          </p>
        </PageHead>
        <nav className="toc band" aria-label="On this page">
          <ol className="toc__list">
            {SECTIONS.map((s, i) => (
              <li key={s.anchor}>
                <a className="toc__link" href={`#${s.anchor}`}>
                  <span className="toc__n" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  {"short" in s ? s.short : s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </section>

      <section className="section reports band" id="race-reports" data-theme="dark" aria-labelledby="reports-title">
        <Head at={0} />
        {ROLE_HISTORY.map((job) => {
          const items = INITIATIVES.filter((i) => i.company === job.company && i.id !== ON_CREW);
          const note = [JOB_NOTE[job.company], job.recognition ? `${job.recognition[0].toUpperCase()}${job.recognition.slice(1)}.` : null].filter(Boolean).join(" ");
          return (
            <section key={job.company} className="company" aria-labelledby={`company-${slug(job.company)}`}>
              <header className="company__head">
                <h3 className="company__name" id={`company-${slug(job.company)}`}>
                  {job.company}
                </h3>
                {/* Role history as a timing sheet: role, stint, length, with
                    the dates and durations in aligned tabular columns. */}
                <ul className="company__roles">
                  {job.roles.map((role) => (
                    <li key={role.start}>
                      <span className="company__role">{role.title}</span>
                      <span className="meta company__range">{rangeLabel(role.start, role.end)}</span>
                      <span className="meta company__dur">
                        <span className="company__sep" aria-hidden="true">
                          ·{" "}
                        </span>
                        {formatDuration(monthsBetween(role.start, role.end))}
                      </span>
                    </li>
                  ))}
                </ul>
                {note ? <p className="company__note">{note}</p> : null}
              </header>
              <ol className="reports__list">
                {items.map((item, i) => (
                  <li key={item.id} className="report">
                    <h4 className="report__title">
                      <span className="report__n" aria-hidden="true">
                        {pad(i + 1)}
                      </span>
                      {tidy(item.title)}
                    </h4>
                    <ul className="tags">
                      <li className="tag">{tidy(item.category)}</li>
                      {item.stack.slice(0, 3).map((s) => (
                        <li key={s} className="tag">
                          {s}
                        </li>
                      ))}
                    </ul>
                    <p className="report__summary">{tidy(item.summary)}</p>
                    <details className="more">
                      <summary className="more__summary">
                        More<span className="sr-only">: {tidy(item.title)}</span>
                      </summary>
                      <div className="more__body">
                        <h5 className="label">The problem</h5>
                        <p>{tidy(item.problem)}</p>
                        <h5 className="label">What I built</h5>
                        <p>{tidy(item.solution)}</p>
                        <h5 className="label">Stack</h5>
                        <ul className="tags">
                          {item.stack.map((s) => (
                            <li key={s} className="tag">
                              {s}
                            </li>
                          ))}
                        </ul>
                        {item.link ? (
                          <p>
                            <a className="link" href={item.link.url} target="_blank" rel="noopener noreferrer">
                              {tidy(item.link.label)}
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                          </p>
                        ) : null}
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
              {INITIATIVES.some((i) => i.company === job.company && i.id === ON_CREW) ? (
                <p className="company__note">
                  The Wireshark installer I sent upstream is on{" "}
                  <Link className="link link--inline" href="/crew/#wireshark">
                    Crew
                  </Link>
                  .
                </p>
              ) : null}
            </section>
          );
        })}
      </section>

      <section className="section school band" id="education" data-theme="dark" aria-labelledby="school-title">
        <Head at={1} />
        <div className="school__grid">
          <div className="school__degree">
            <p className="school__award">
              {DEGREE.award} {DEGREE.field}
            </p>
            <p>
              {DEGREE.institution}, {DEGREE.university}
            </p>
            <p className="meta">
              {DEGREE.start} – {DEGREE.end}
            </p>
          </div>
          <ul className="school__projects">
            {UNIVERSITY_PROJECTS.map((p) => (
              <li key={p.title}>
                <h3 className="school__project">{p.title}</h3>
                <p className="meta">{rangeLabel(p.start, p.end)}</p>
                <p>{p.summary}</p>
              </li>
            ))}
          </ul>
        </div>
        <h3 className="h-sub" id="languages-title">
          Languages
        </h3>
        <ul className="langs" aria-labelledby="languages-title">
          {LANGUAGES.map((l) => (
            <li key={l.name}>
              <span className="langs__name">{l.name}</span>
              <span className="meta">{l.level}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section certs band" id="certifications" data-theme="dark" aria-labelledby="certs-title">
        <Head at={2} />
        <p className="lede">All issued by LinkedIn Learning.</p>
        {years.map((year) => (
          <section key={year} className="certs__year" aria-labelledby={`certs-${year}`}>
            <h3 className="certs__label" id={`certs-${year}`}>
              {year}
            </h3>
            <ul className="certs__list">
              {CERTS.filter((c) => c.year === year).map((c) => (
                <li key={c.name} className="cert">
                  <span className="cert__name">{c.name}</span>
                  <span className="meta">{c.date}</span>
                  {c.url ? (
                    <a className="link cert__verify" href={c.url} target="_blank" rel="noopener noreferrer">
                      Verify<span className="sr-only">: {c.name} (opens in a new tab)</span>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section className="section auth band" id="authorization" data-theme="dark" aria-labelledby="auth-title">
        <Head at={3} />
        <ul className="auth__grid">
          {CLEARANCE_DATA.map((region) => (
            <li key={region.id} className="auth__region">
              <h3 className="auth__title">{region.title}</h3>
              <p className="badge">{region.badge}</p>
              <p className="auth__headline">{region.headline}</p>
              <p className="auth__status">{region.statusText}</p>
              <h4 className="label">Engagement models</h4>
              <ul className="tags">
                {region.engagementModels.map((m) => (
                  <li key={m} className="tag">
                    {m}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="section telemetry band" id="telemetry" data-theme="dark" aria-labelledby="telemetry-title">
        <Head at={4} />
        <p className="lede">Public GitHub activity only. Work in private repositories is not counted.</p>
        <Telemetry weeks={GITHUB.contributions} stints={stints()} sectors={SECTORS} />
      </section>

      <PrintOpen />
      {/* Print only: where to find the rest. */}
      <footer className="print-foot">
        <p>
          {SITE_URL.replace("https://", "")} · {SITE_URL.replace("https://", "")}
          {RESUME_HREF} · <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
        </p>
      </footer>
    </main>
  );
}
