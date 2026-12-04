/* Typed access to data/github.json, the snapshot scripts/fetch-github.ts
   writes at build time. Nothing here calls an API: the site reads the
   committed snapshot only.

   Every reader goes through `GITHUB`, which is the snapshot when it has
   the expected shape and an empty snapshot when it does not, so a page
   renders with no GitHub stats rather than failing the build. The fetch
   script always leaves a file in place (the last good one, or an empty
   skeleton), so the import below always resolves. */

import raw from "../data/github.json";

export type RepoRelease = { tag: string; publishedAt: string };

export type RepoStats = {
  /** "owner/name" */
  fullName: string;
  description: string | null;
  stars: number;
  createdAt: string;
  pushedAt: string;
  hasReadme: boolean;
  homepage: string | null;
  /** Bytes per language, as GitHub's languages endpoint reports them. */
  languages: Record<string, number>;
  /** Latest published (non-draft, non-prerelease) release. */
  release: RepoRelease | null;
  /** First published release: the "first public release" date. */
  firstRelease: RepoRelease | null;
  releaseCount: number;
};

export type UpstreamState = "open" | "merged" | "closed";

export type UpstreamChange = {
  host: "github" | "gitlab";
  repo: string;
  number: number;
  title: string;
  state: UpstreamState;
  createdAt: string;
  mergedAt: string | null;
  closedAt: string | null;
};

export type LanguageYear = {
  year: number;
  /** Sorted by bytes, largest first. */
  languages: { name: string; bytes: number }[];
};

export type ContributionWeek = { week: string; count: number };

export type GithubSnapshot = {
  schemaVersion: 1;
  /** ISO timestamp of the last successful fetch, or null for the empty skeleton. */
  fetchedAt: string | null;
  user: {
    login: string;
    /** GitHub's own public_repos figure (includes forks). */
    publicRepos: number;
    /** Public, non-fork repositories, minus the brief's exclusions. */
    publicReposOwned: number;
  } | null;
  repos: Record<string, RepoStats>;
  upstream: Record<string, UpstreamChange>;
  languagesByYear: LanguageYear[];
  /** Weekly public contributions since 2021. Null without a token. */
  contributions: ContributionWeek[] | null;
};

export const EMPTY_SNAPSHOT: GithubSnapshot = {
  schemaVersion: 1,
  fetchedAt: null,
  user: null,
  repos: {},
  upstream: {},
  languagesByYear: [],
  contributions: null,
};

function isSnapshot(value: unknown): value is GithubSnapshot {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    v.schemaVersion === 1 &&
    typeof v.repos === "object" &&
    v.repos !== null &&
    typeof v.upstream === "object" &&
    v.upstream !== null &&
    Array.isArray(v.languagesByYear)
  );
}

export const GITHUB: GithubSnapshot = isSnapshot(raw) ? (raw as GithubSnapshot) : EMPTY_SNAPSHOT;

/** Stats for a public repository, or null when the snapshot has none. */
export function repoStats(fullName: string | undefined): RepoStats | null {
  if (!fullName) return null;
  return GITHUB.repos[fullName] ?? null;
}

/** The key a contribution is stored under in `upstream`. */
export function upstreamKey(host: "github" | "gitlab", repo: string, number: number): string {
  return host === "github" ? `github:${repo}#${number}` : `gitlab:${repo}!${number}`;
}

/** The host-reported state of an upstream change, or null when unknown. */
export function upstreamState(
  host: "github" | "gitlab",
  repo: string,
  number: number,
): UpstreamState | null {
  return GITHUB.upstream[upstreamKey(host, repo, number)]?.state ?? null;
}

export function upstreamChange(
  host: "github" | "gitlab",
  repo: string,
  number: number,
): UpstreamChange | null {
  return GITHUB.upstream[upstreamKey(host, repo, number)] ?? null;
}
