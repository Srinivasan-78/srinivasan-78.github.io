import { GITHUB } from "@/lib/github";
import { PROJECTS, type Project } from "@/lib/projects";
import "./tower.css";

/* Timing tower (Work and Garage): his public repositories ordered by their
   last push, like the classification column on a race broadcast. P1 is the
   most recent push; every other row shows its gap to the leader. All of it
   is computed here, at build time, from the committed snapshot
   (data/github.json), so the page carries no script and no relative time
   that could drift from the HTML. The swatch is the helmet of the project
   that lives in that repository (lib/projects.ts `repo`). */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** "+2d 4h", "+5h 12m", "+8m". */
function gap(ms: number): string {
  if (ms >= DAY) return `+${Math.floor(ms / DAY)}d ${Math.floor((ms % DAY) / HOUR)}h`;
  if (ms >= HOUR) return `+${Math.floor(ms / HOUR)}h ${Math.floor((ms % HOUR) / 60_000)}m`;
  return `+${Math.max(1, Math.floor(ms / 60_000))}m`;
}

function date(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** The project a repository carries: the one named after it, else the first that lives there. */
function projectFor(fullName: string): Project | undefined {
  const name = fullName.split("/")[1];
  const inRepo = PROJECTS.filter((p) => p.repo === fullName && !p.private);
  return inRepo.find((p) => p.slug === name) ?? inRepo[0];
}

export default function TimingTower({ limit = 8 }: { limit?: number }) {
  const rows = Object.values(GITHUB.repos)
    .filter((r) => !Number.isNaN(Date.parse(r.pushedAt)))
    .sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt))
    .slice(0, limit);
  if (rows.length === 0) return null;
  const lead = Date.parse(rows[0].pushedAt);

  return (
    <section className="section band tower" data-theme="dark" aria-labelledby="tower-title">
      <header className="tower__head">
        <h2 className="h-sub tower__title" id="tower-title">
          Timing tower
        </h2>
        <p className="meta">
          Latest public pushes
          {GITHUB.fetchedAt ? (
            <>
              , as of <time dateTime={GITHUB.fetchedAt}>{date(GITHUB.fetchedAt)}</time>
            </>
          ) : null}
          .
        </p>
      </header>
      <ol className="tower__list">
        {rows.map((repo, i) => {
          const project = projectFor(repo.fullName);
          const name = repo.fullName.split("/")[1];
          const at = Date.parse(repo.pushedAt);
          return (
            <li key={repo.fullName} className="tower__row">
              <span className="tower__pos">
                <span aria-hidden="true">P{i + 1}</span>
                <span className="sr-only">Position {i + 1}:</span>
              </span>
              <span className="tower__swatch" aria-hidden="true">
                {project ? (
                  // eslint-disable-next-line @next/next/no-img-element -- static export; the code-drawn livery SVG
                  <img src={`/img/helmets/${project.slug}.svg`} alt="" width={40} height={34} loading="lazy" decoding="async" />
                ) : null}
              </span>
              <a className="tower__name" href={`https://github.com/${repo.fullName}`} target="_blank" rel="noopener noreferrer">
                {name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <span className="tower__gap">
                {i === 0 ? (
                  <>
                    Leader{" "}
                    <time className="tower__date" dateTime={repo.pushedAt}>
                      {date(repo.pushedAt)}
                    </time>
                  </>
                ) : (
                  <time dateTime={repo.pushedAt} title={date(repo.pushedAt)}>
                    {gap(lead - at)}
                  </time>
                )}
                {i === 0 ? null : (
                  <span className="sr-only"> behind the leader</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
