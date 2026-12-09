/* Build-time snapshot for /pit-wall: writes data/runs.json.

     npx tsx scripts/fetch-runs.ts

   - runs: this repo's latest completed GitHub Actions runs of the deploy
     and CI workflows (REST /repos/{owner}/{repo}/actions/workflows/{file}/runs),
     trimmed to id, workflow, conclusion, duration, created_at, short
     head_sha and event. A failed deploy run is checked for its rollback
     step (deploy.yml, job "Health check", step "Roll back to the last good
     deploy"); `rollback: true` when that step ran and succeeded.
   - history: the pit wall's per-build summaries, the file CI appends to on
     the orphan branch `pit-wall-data` (history.json, ci.yml job
     "pit-wall-history"), read through the contents API.
   - GITHUB_TOKEN is sent when set (CI); without it the requests are
     unauthenticated (public repo, 60 an hour; about 3 + one per failed
     deploy run). Every request has a timeout.
   - On any failure a part keeps what the last committed data/runs.json
     had, or an empty list, and the script exits 0 with a warning, so a
     build never breaks on the network.
   - Sends no personal data: a generic User-Agent and, optionally, the token.

   Test the fallback with a bad host:
     FETCH_GITHUB_API=https://invalid.example npx tsx scripts/fetch-runs.ts */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const REPO = process.env.GITHUB_REPOSITORY ?? "Srinivasan-78/srinivasan-78.github.io";
const API = (process.env.FETCH_GITHUB_API ?? "https://api.github.com").replace(/\/$/, "");
const TOKEN = process.env.GITHUB_TOKEN?.trim() || undefined;
const OUT = resolve(__dirname, "..", "data", "runs.json");
const TIMEOUT_MS = 10_000;
const PER_WORKFLOW = 30;
const HISTORY_BRANCH = "pit-wall-data";
const HISTORY_FILE = "history.json";
const WORKFLOWS = [
  { file: "deploy.yml", workflow: "deploy" },
  { file: "ci.yml", workflow: "ci" },
] as const;
const ROLLBACK = { job: "Health check", step: "Roll back to the last good deploy" };

export type Run = {
  id: number;
  workflow: (typeof WORKFLOWS)[number]["workflow"];
  conclusion: string | null;
  /** Seconds from the run's start to its last update. */
  duration: number | null;
  created_at: string;
  head_sha: string;
  event: string;
  rollback?: true;
};

export type Audit = { ok: boolean; detail: string } | null;
export type HistoryEntry = {
  sha: string;
  builtAt: string;
  /** "main" for a push to main, "pr-<n>" for a pull request build. */
  ref: string;
  homeJsBytes: number | null;
  pageWeightBytes: number | null;
  audits: { tells: Audit; scroll: Audit; links: Audit } | null;
  lighthouse: unknown[] | null;
};

export type RunsFile = {
  fetchedAt: string | null;
  repo: string;
  runs: Run[];
  history: HistoryEntry[];
};

let requests = 0;

async function get(path: string, accept = "application/vnd.github+json"): Promise<Response> {
  const headers: Record<string, string> = {
    "User-Agent": "srinidevops-build",
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  requests++;
  return fetch(`${API}${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

async function getJson<T>(path: string): Promise<T> {
  const res = await get(path);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  return (await res.json()) as T;
}

type ApiRun = {
  id: number;
  conclusion: string | null;
  created_at: string;
  run_started_at?: string | null;
  updated_at: string;
  head_sha: string;
  event: string;
};

async function fetchRuns(): Promise<Run[]> {
  const out: Run[] = [];
  for (const { file, workflow } of WORKFLOWS) {
    const { workflow_runs } = await getJson<{ workflow_runs: ApiRun[] }>(
      `/repos/${REPO}/actions/workflows/${file}/runs?status=completed&per_page=${PER_WORKFLOW}`,
    );
    for (const r of workflow_runs) {
      const start = Date.parse(r.run_started_at ?? r.created_at);
      const end = Date.parse(r.updated_at);
      const run: Run = {
        id: r.id,
        workflow,
        conclusion: r.conclusion,
        duration: Number.isFinite(start) && Number.isFinite(end) && end >= start ? Math.round((end - start) / 1000) : null,
        created_at: r.created_at,
        head_sha: r.head_sha.slice(0, 7),
        event: r.event,
      };
      /* The rollback step only runs when the health check fails, so only
         failed deploy runs are worth a jobs request. */
      if (workflow === "deploy" && r.conclusion === "failure") {
        try {
          const { jobs } = await getJson<{ jobs: { name: string; steps?: { name: string; conclusion: string | null }[] }[] }>(
            `/repos/${REPO}/actions/runs/${r.id}/jobs?per_page=50`,
          );
          const step = jobs.find((j) => j.name === ROLLBACK.job)?.steps?.find((s) => s.name === ROLLBACK.step);
          if (step?.conclusion === "success") run.rollback = true;
        } catch (error) {
          console.warn(`fetch-runs: jobs of run ${r.id} not read (${error instanceof Error ? error.message : error})`);
        }
      }
      out.push(run);
    }
  }
  return out.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);
}

async function fetchHistory(): Promise<HistoryEntry[]> {
  const res = await get(`/repos/${REPO}/contents/${HISTORY_FILE}?ref=${HISTORY_BRANCH}`, "application/vnd.github.raw+json");
  /* No branch or no file yet: an honest empty history. */
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`HTTP ${res.status} for the ${HISTORY_BRANCH} history`);
  const list = (await res.json()) as unknown;
  if (!Array.isArray(list)) throw new Error("history.json is not a list");
  return list.filter((e): e is HistoryEntry => typeof e?.sha === "string" && typeof e?.builtAt === "string");
}

function previous(): RunsFile {
  try {
    if (existsSync(OUT)) {
      const old = JSON.parse(readFileSync(OUT, "utf8")) as Partial<RunsFile>;
      return { fetchedAt: old.fetchedAt ?? null, repo: REPO, runs: old.runs ?? [], history: old.history ?? [] };
    }
  } catch {
    /* A broken file is replaced below. */
  }
  return { fetchedAt: null, repo: REPO, runs: [], history: [] };
}

async function main() {
  const old = previous();
  const next: RunsFile = { ...old };
  let fresh = 0;
  try {
    next.runs = await fetchRuns();
    fresh++;
  } catch (error) {
    console.warn(`fetch-runs: kept the previous ${old.runs.length} runs (${error instanceof Error ? error.message : error})`);
  }
  try {
    next.history = await fetchHistory();
    fresh++;
  } catch (error) {
    console.warn(`fetch-runs: kept the previous ${old.history.length} history entries (${error instanceof Error ? error.message : error})`);
  }
  if (fresh) next.fetchedAt = new Date().toISOString();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(next, null, 2)}\n`);
  console.log(
    `fetch-runs: ${next.runs.length} runs, ${next.history.length} history entries, ${requests} requests${TOKEN ? " (token)" : " (no token)"}${fresh < 2 ? ", partly from the previous snapshot" : ""}.`,
  );
}

main().catch((error) => {
  console.warn("fetch-runs: unexpected error, data/runs.json left as it was", error);
});
