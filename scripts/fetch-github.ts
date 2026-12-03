/* Build-time GitHub and GitLab snapshot: writes data/github.json.

   Run: npx tsx scripts/fetch-github.ts

   - Unauthenticated REST by default (60 requests an hour). With
     GITHUB_TOKEN set, the token is sent and GraphQL contributionsCollection
     is queried year by year from 2021 for weekly public contributions.
     Without a token, `contributions` is null.
   - Requests per run, unauthenticated: 1 (repo list) + 3 per public repo
     referenced by PROJECTS (languages, releases, README) + 1 per public
     GitHub contribution + 1 per GitLab contribution.
   - On any failure the last committed data/github.json is kept as it is
     and the script exits 0 with a warning, so a build never breaks on the
     network. When there is no previous file, an empty skeleton is written.
   - Output is deterministic (object keys sorted, arrays sorted) apart from
     `fetchedAt`.
   - Sends no personal data: a generic User-Agent and, optionally, the token.

   Test the fallback with a bad host:
     FETCH_GITHUB_API=https://invalid.example npx tsx scripts/fetch-github.ts

   Per-year languages (the /on-track stint chart): the byte counts from the
   languages endpoint of every public repo referenced by PROJECTS, summed
   by the year the repo was created. Nothing is estimated: a year with no
   such repo has no entry. */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const USER = "Srinivasan-78";
const EXCLUDED_REPOS = new Set(["ubisoft_spool"]);
const CONTRIBUTIONS_FROM_YEAR = 2021;

const GITHUB_API = (process.env.FETCH_GITHUB_API ?? "https://api.github.com").replace(/\/$/, "");
const GITLAB_API = (process.env.FETCH_GITLAB_API ?? "https://gitlab.com/api/v4").replace(/\/$/, "");
const TOKEN = process.env.GITHUB_TOKEN?.trim() || undefined;
const OUT = resolve(__dirname, "..", "data", "github.json");
const TIMEOUT_MS = 15_000;

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

let requests = 0;

class HttpError extends Error {
  constructor(
    public status: number,
    public url: string,
  ) {
    super(`HTTP ${status} for ${url}`);
  }
}

async function getJson(url: string, opts: { github?: boolean; allow404?: boolean } = {}): Promise<unknown> {
  const headers: Record<string, string> = { "User-Agent": "srinidevops-build", Accept: "application/json" };
  if (opts.github) {
    headers.Accept = "application/vnd.github+json";
    headers["X-GitHub-Api-Version"] = "2022-11-28";
    if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  }
  requests++;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (opts.allow404 && res.status === 404) return null;
  if (!res.ok) throw new HttpError(res.status, url);
  return res.json();
}

async function graphql(query: string, variables: Record<string, unknown>): Promise<any> {
  requests++;
  const res = await fetch(`${GITHUB_API}/graphql`, {
    method: "POST",
    headers: {
      "User-Agent": "srinidevops-build",
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new HttpError(res.status, `${GITHUB_API}/graphql`);
  const body = (await res.json()) as { data?: any; errors?: unknown };
  if (body.errors || !body.data) throw new Error(`GraphQL error: ${JSON.stringify(body.errors)}`);
  return body.data;
}

/* Recursively sort object keys so the file diffs only when data changes. */
function sortKeys(value: Json): Json {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const out: { [k: string]: Json } = {};
    for (const key of Object.keys(value).sort()) out[key] = sortKeys(value[key]);
    return out;
  }
  return value;
}

function emptySkeleton() {
  return {
    schemaVersion: 1,
    fetchedAt: null,
    user: null,
    repos: {},
    upstream: {},
    languagesByYear: [],
    contributions: null,
  };
}

function write(data: unknown) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(sortKeys(data as Json), null, 2) + "\n", "utf8");
}

function fallback(reason: unknown) {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.warn(`[fetch-github] WARNING: ${message}`);
  if (existsSync(OUT)) {
    try {
      JSON.parse(readFileSync(OUT, "utf8"));
      console.warn("[fetch-github] Keeping the last committed data/github.json unchanged.");
      return;
    } catch {
      console.warn("[fetch-github] Existing data/github.json is unreadable; writing an empty skeleton.");
    }
  } else {
    console.warn("[fetch-github] No previous data/github.json; writing an empty skeleton.");
  }
  write(emptySkeleton());
}

async function fetchContributions(): Promise<{ week: string; count: number }[]> {
  const query = `query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar { weeks { firstDay contributionDays { contributionCount } } }
      }
    }
  }`;
  const weeks = new Map<string, number>();
  const now = new Date();
  for (let year = CONTRIBUTIONS_FROM_YEAR; year <= now.getUTCFullYear(); year++) {
    const from = `${year}-01-01T00:00:00Z`;
    const to = year === now.getUTCFullYear() ? now.toISOString() : `${year}-12-31T23:59:59Z`;
    const data = await graphql(query, { login: USER, from, to });
    /* restrictedContributionsCount (private work) is deliberately not read. */
    for (const w of data.user.contributionsCollection.contributionCalendar.weeks) {
      const count = (w.contributionDays as { contributionCount: number }[]).reduce(
        (sum, d) => sum + d.contributionCount,
        0,
      );
      /* A week that straddles 1 January appears in both years' calendars. */
      weeks.set(w.firstDay, (weeks.get(w.firstDay) ?? 0) + count);
    }
  }
  return [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([week, count]) => ({ week, count }));
}

async function main() {
  /* lib/projects.ts reads this file through lib/github.ts, so it has to
     exist before PROJECTS can be imported. */
  if (!existsSync(OUT)) write(emptySkeleton());

  const { PROJECTS, CONTRIBUTIONS } = await import("../lib/projects");

  const referenced = [...new Set(PROJECTS.filter((p) => !p.private && p.repo).map((p) => p.repo as string))].sort();

  const list = (await getJson(`${GITHUB_API}/users/${USER}/repos?per_page=100&type=owner&sort=full_name`, {
    github: true,
  })) as any[];
  const byName = new Map(list.map((r) => [String(r.full_name).toLowerCase(), r]));
  const owned = list.filter((r) => !r.fork && !r.private && !EXCLUDED_REPOS.has(String(r.name).toLowerCase()));

  const repos: Record<string, unknown> = {};
  for (const fullName of referenced) {
    const meta = byName.get(fullName.toLowerCase());
    if (!meta) throw new Error(`${fullName} is referenced by PROJECTS but is not in ${USER}'s public repositories`);
    const languages = (await getJson(`${GITHUB_API}/repos/${fullName}/languages`, { github: true })) as Record<
      string,
      number
    >;
    /* One call gives both the first and the latest published release. */
    const releaseList = ((await getJson(`${GITHUB_API}/repos/${fullName}/releases?per_page=100`, {
      github: true,
      allow404: true,
    })) ?? []) as { tag_name: string; published_at: string | null; draft: boolean; prerelease: boolean }[];
    const published = releaseList
      .filter((r) => !r.draft && !r.prerelease && r.published_at)
      .map((r) => ({ tag: r.tag_name, publishedAt: r.published_at as string }))
      .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt) || a.tag.localeCompare(b.tag));
    const readme = await getJson(`${GITHUB_API}/repos/${fullName}/readme`, { github: true, allow404: true });
    repos[fullName] = {
      fullName,
      description: meta.description ?? null,
      stars: meta.stargazers_count ?? 0,
      createdAt: meta.created_at,
      pushedAt: meta.pushed_at,
      hasReadme: readme !== null,
      homepage: meta.homepage || null,
      languages,
      release: published.at(-1) ?? null,
      firstRelease: published[0] ?? null,
      releaseCount: published.length,
    };
  }

  /* Per-year languages: bytes of the referenced repos, by creation year. */
  const perYear = new Map<number, Map<string, number>>();
  for (const r of Object.values(repos) as { createdAt: string; languages: Record<string, number> }[]) {
    const year = new Date(r.createdAt).getUTCFullYear();
    const bucket = perYear.get(year) ?? new Map<string, number>();
    for (const [lang, bytes] of Object.entries(r.languages)) bucket.set(lang, (bucket.get(lang) ?? 0) + bytes);
    perYear.set(year, bucket);
  }
  const languagesByYear = [...perYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, langs]) => ({
      year,
      languages: [...langs.entries()]
        .sort(([na, a], [nb, b]) => b - a || na.localeCompare(nb))
        .map(([name, bytes]) => ({ name, bytes })),
    }));

  /* Upstream changes: state comes from the host, never from our own data. */
  const upstream: Record<string, unknown> = {};
  for (const c of CONTRIBUTIONS) {
    if (!c.url) continue; // private upstream: no link, no state
    if (c.host === "github") {
      const pr = (await getJson(`${GITHUB_API}/repos/${c.repo}/pulls/${c.pr.number}`, { github: true })) as any;
      upstream[`github:${c.repo}#${c.pr.number}`] = {
        host: "github",
        repo: c.repo,
        number: c.pr.number,
        title: pr.title,
        state: pr.merged ? "merged" : pr.state === "open" ? "open" : "closed",
        createdAt: pr.created_at,
        mergedAt: pr.merged_at ?? null,
        closedAt: pr.closed_at ?? null,
      };
    } else {
      const mr = (await getJson(
        `${GITLAB_API}/projects/${encodeURIComponent(c.repo)}/merge_requests/${c.pr.number}`,
      )) as any;
      upstream[`gitlab:${c.repo}!${c.pr.number}`] = {
        host: "gitlab",
        repo: c.repo,
        number: c.pr.number,
        title: mr.title,
        state: mr.state === "merged" || mr.merged_at ? "merged" : mr.state === "opened" ? "open" : "closed",
        createdAt: mr.created_at,
        mergedAt: mr.merged_at ?? null,
        closedAt: mr.closed_at ?? null,
      };
    }
  }

  let contributions: { week: string; count: number }[] | null = null;
  if (TOKEN) {
    try {
      contributions = await fetchContributions();
    } catch (err) {
      /* Keep the rest of the snapshot; reuse the previous series if any. */
      console.warn(`[fetch-github] WARNING: contributions not fetched: ${(err as Error).message}`);
      try {
        contributions = JSON.parse(readFileSync(OUT, "utf8")).contributions ?? null;
      } catch {
        contributions = null;
      }
    }
  }

  write({
    schemaVersion: 1,
    fetchedAt: new Date().toISOString(),
    /* The repo list is unauthenticated, so it holds public repos only;
       its length is GitHub's public_repos figure (forks included). */
    user: { login: USER, publicRepos: list.length, publicReposOwned: owned.length },
    repos,
    upstream,
    languagesByYear,
    contributions,
  });
  console.log(
    `[fetch-github] Wrote data/github.json: ${referenced.length} repos, ${Object.keys(upstream).length} upstream changes, ` +
      `contributions ${contributions ? `${contributions.length} weeks` : "null"}. ${requests} requests.`,
  );
}

main().catch((err) => {
  fallback(err);
  console.warn(`[fetch-github] ${requests} requests attempted.`);
  process.exit(0);
});
