/* DRAFT for approval at Checkpoint 2: the /season rounds. One home per
   fact (v15): a round says what happened and links to the page with the
   detail; it never carries the detail itself.

   Every round is a dated fact already in the repo: the degree, each role
   start (build brief §3), certification years (grouped from CERTS),
   upstream contributions (dates from the hosts' APIs, recorded in
   data/github.json) and the first public release of featured projects
   (data/github.json). Nothing is described as merged: the hosts report
   every upstream change as closed or private.

   Dates are ISO strings: "YYYY" when only the year is known, "YYYY-MM"
   or "YYYY-MM-DD" otherwise. `end` is null for a single-date round or a
   role that is current. `track` is the number fed to the Rive track
   outline (tracks.riv, input `round`), an index into data/circuits.json:
   each round gets a different real circuit, the one that held its first
   Grand Prix in the round's year where there is one, otherwise the next
   unused circuit in the file's order. */

import { CERTS } from "@/lib/certs";
import { PROJECTS } from "@/lib/projects";
import { repoStats, upstreamChange } from "@/lib/github";
import type { TodoSrini } from "@/lib/todo";
import CIRCUITS from "@/data/circuits.json";

export type TimelineKind = "education" | "role" | "certifications" | "upstream" | "release";

export type TimelineRound = {
  round: number;
  /** What happened, in one line. The detail lives on the page in `link`. */
  event: string;
  start: string | TodoSrini;
  /** The end of a range, or null: a single date, or a role still running. */
  end: string | null;
  link: { href: string; label: string };
  track: number;
  /** The circuit drawn for the round (data/circuits.json); `debut` when it
      held its first Grand Prix in the round's year. */
  circuit: { name: string; firstGp: number; debut: boolean };
  kind: TimelineKind;
};

type Draft = Omit<TimelineRound, "round" | "track" | "circuit">;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* "Aug 2026" (the CERTS date format) to "2026-08". */
function certMonth(date: string): string {
  const [mon, year] = date.split(" ");
  return `${year}-${String(MONTHS.indexOf(mon) + 1).padStart(2, "0")}`;
}

function certificationRounds(): Draft[] {
  const byYear = new Map<string, typeof CERTS>();
  for (const c of CERTS) byYear.set(c.year, [...(byYear.get(c.year) ?? []), c]);
  return [...byYear.entries()].map(([year, certs]) => {
    const months = certs.map((c) => certMonth(c.date)).sort();
    const first = months[0];
    const last = months[months.length - 1];
    return {
      event: `${certs.length} ${certs.length === 1 ? "certification" : "certifications"}`,
      start: first,
      end: last === first ? null : last,
      link: { href: "/work/#certifications", label: "Work" },
      kind: "certifications" as const,
    };
  });
}

/* Upstream dates: the snapshot's createdAt (the API), falling back to the
   value the API returned when this draft was written. */
function upstreamDate(host: "github" | "gitlab", repo: string, n: number, recorded: string): string {
  return upstreamChange(host, repo, n)?.createdAt.slice(0, 10) ?? recorded;
}

/* First public releases: featured projects whose repository is their own
   (not a shared monorepo such as devshed or pennywright, whose releases
   are not the project's), with at least one published release. */
function releaseRounds(): Draft[] {
  const shared = new Map<string, number>();
  for (const p of PROJECTS) if (p.repo) shared.set(p.repo, (shared.get(p.repo) ?? 0) + 1);
  return PROJECTS.filter((p) => p.featuredOrder !== undefined && p.repo && shared.get(p.repo) === 1)
    .map((p) => ({ p, first: repoStats(p.repo)?.firstRelease ?? null }))
    .filter((x) => x.first !== null)
    .map(({ p, first }) => ({
      event: `First release of ${p.title}, ${first!.tag}`,
      start: first!.publishedAt.slice(0, 10),
      end: null,
      link: { href: `/projects/${p.slug}/`, label: p.title },
      kind: "release" as const,
    }));
}

const DRAFTS: Draft[] = [
  {
    event: "B.E. at Madras Institute of Technology",
    start: "2017",
    end: "2021",
    link: { href: "/work/#education", label: "Work" },
    kind: "education",
  },
  {
    event: "Joined Granite River Labs",
    start: "2021-09",
    end: "2023-06",
    link: { href: "/work/#company-granite-river-labs", label: "Work" },
    kind: "role",
  },
  {
    event: "Sent a change to Wireshark",
    start: upstreamDate("gitlab", "wireshark/wireshark", 11008, "2023-06-12"),
    end: null,
    link: { href: "/crew/#wireshark", label: "Crew" },
    kind: "upstream",
  },
  {
    event: "Joined Thomson Reuters",
    start: "2023-06",
    end: "2026-07",
    link: { href: "/work/#company-thomson-reuters", label: "Work" },
    kind: "role",
  },
  {
    event: "Became Site Reliability & AI Engineer",
    start: "2026-07",
    end: null,
    link: { href: "/work/#company-thomson-reuters", label: "Work" },
    kind: "role",
  },
  {
    event: "Sent a change to Pumpkin",
    start: upstreamDate("github", "Pumpkin-MC/Pumpkin", 3145, "2026-08-29"),
    end: null,
    link: { href: "/crew/#pumpkin", label: "Crew" },
    kind: "upstream",
  },
  {
    event: "Sent a change to AITrading",
    start: "TODO(srini): date AITrading PR #15 was opened (upstream is private)",
    end: null,
    link: { href: "/crew/#aitrading", label: "Crew" },
    kind: "upstream",
  },
  ...certificationRounds(),
  ...releaseRounds(),
];

/* Chronological; a TODO date sorts last. Same-month ties keep the order
   above (degree, role, contribution). */
function sortKey(start: string): string {
  return start.startsWith("TODO") ? "9999" : start;
}

/* One circuit per round, never repeated while any is unused. */
function circuitFor(start: string, used: Set<number>): number {
  const year = Number(start.slice(0, 4));
  let i = CIRCUITS.findIndex((c, n) => !used.has(n) && c.firstgp === year);
  if (i < 0) i = CIRCUITS.findIndex((_, n) => !used.has(n));
  if (i < 0) i = used.size % CIRCUITS.length;
  used.add(i);
  return i;
}

const usedCircuits = new Set<number>();
export const TIMELINE: TimelineRound[] = DRAFTS.map((d, i) => ({ d, i }))
  .sort((a, b) => sortKey(a.d.start).localeCompare(sortKey(b.d.start)) || a.i - b.i)
  .map(({ d }, i) => {
    const track = circuitFor(d.start, usedCircuits);
    const c = CIRCUITS[track];
    return {
      ...d,
      round: i + 1,
      track,
      circuit: { name: c.name, firstGp: c.firstgp, debut: String(c.firstgp) === d.start.slice(0, 4) },
    };
  });
