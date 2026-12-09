import type { ReactNode } from "react";
import Icon from "@/components/primitives/Icon";
import { repoStats } from "@/lib/github";
import { PROJECTS, type Project } from "@/lib/projects";
import { tidy } from "@/lib/text";
import { repoLicence } from "./readme";
import { dateFormat } from "@/lib/dateFormat";

/* The spec table: what a scrutineer would want on one sheet. Every value
   comes from lib/projects.ts or a build-time snapshot (data/github.json,
   data/readme-cmds.json). A value that is not known is left out, except
   the year of a private project, which is the brief's visible TODO(srini).
   Repository dates and releases belong to the repository: when several
   projects share one, the row says so. */
const DATE = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const day = (iso: string) => <time dateTime={iso}>{DATE.format(new Date(iso))}</time>;

type Row = { label: string; value: ReactNode };

export default function SpecTable({ project, folder }: { project: Project; folder: string | null }) {
  const stats = project.private ? null : repoStats(project.repo);
  const shared = !!project.repo && PROJECTS.filter((p) => p.repo === project.repo).length > 1;
  const scope = shared ? " (shared repository)" : "";
  const licence = project.private ? undefined : repoLicence(project.repo);
  const language = stats ? Object.entries(stats.languages).sort((a, b) => b[1] - a[1])[0]?.[0] : undefined;
  const repoHref = project.repo ? `https://github.com/${project.repo}${folder ? `/tree/main/${folder}` : ""}` : undefined;

  const rows: Row[] = [
    { label: "Class", value: project.group },
    { label: "Status", value: tidy(project.status) },
    { label: "Year", value: project.year },
    {
      label: "Repository",
      value: project.private ? (
        "Private repository"
      ) : repoHref ? (
        <a className="link link--inline spec-table__link" href={repoHref} target="_blank" rel="noopener noreferrer">
          {project.repo}
          {folder ? `/${folder}` : ""}
          <Icon name="arrowUpRight" size={16} />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null,
    },
    { label: "Licence", value: licence === undefined ? null : (licence ?? "None declared") + scope },
    { label: "Main language", value: language ? `${language}${scope}` : null },
    {
      label: "First release",
      value: stats ? (
        stats.firstRelease ? (
          <>
            {stats.firstRelease.tag}, {day(stats.firstRelease.publishedAt)}
          </>
        ) : (
          `No tagged release${scope}`
        )
      ) : null,
    },
    {
      label: "Latest release",
      value:
        stats?.release && stats.release.tag !== stats.firstRelease?.tag ? (
          <>
            {stats.release.tag}, {day(stats.release.publishedAt)} · {stats.releaseCount} releases
          </>
        ) : null,
    },
    {
      label: "Last push",
      value: stats ? (
        <>
          {day(stats.pushedAt)}
          {scope}
        </>
      ) : null,
    },
    { label: "Stars", value: stats ? stats.stars : null },
    {
      label: "Stack",
      value: (
        <ul className="spec-table__stack">
          {project.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <table className="spec-table">
      <caption className="sr-only">{project.title}: specification</caption>
      <tbody>
        {rows
          .filter((r) => r.value !== null && r.value !== undefined && r.value !== "")
          .map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.value}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}
