/* Build-time usage commands for the project pages: writes
   data/readme-cmds.json.

   Run: npx tsx scripts/readme-cmds.ts           (offline: data/readmes/ only)
        npx tsx scripts/readme-cmds.ts --fetch   (GitHub REST, build time only)

   Nothing here is written by hand. For every public project with a `repo`,
   the README is read from data/readmes/<owner>__<name>[__<folder>].md when
   that file exists, or with --fetch from GitHub's readme endpoint. A
   project that lives in a folder of a shared repository (devshed,
   pennywright) uses that folder's README only, never the root one, which
   describes a different thing.

   Extraction: fenced code blocks tagged as a shell (bash, sh, shell, zsh,
   console, powershell, pwsh, ps1, cmd), plus untagged blocks in which
   every line is a "$ " prompt. In `console` blocks only the "$ " lines are
   kept (the rest is output). A leading "$ " and comment-only lines are
   stripped. Each block keeps the README heading it sits under. At most
   MAX_BLOCKS whole blocks and MAX_LINES lines per project; anything left
   out is reported as `truncated`, and the page links to the full README.

   Each repository's licence (SPDX id from the repo endpoint, --fetch only)
   is recorded under `licences`, for the spec table. "NOASSERTION" or none is stored as null.

   No README, no network, or no commands: the project gets no entry and the
   page hides its usage panel. On a network failure the last committed
   file is kept as it is and the script exits 0 with a warning, like
   scripts/fetch-github.ts. Sends a generic User-Agent and, optionally,
   GITHUB_TOKEN. Output keys are sorted, so it is stable apart from
   `generatedAt`. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PROJECTS } from "../lib/projects";

const ROOT = resolve(__dirname, "..");
const OUT = resolve(ROOT, "data", "readme-cmds.json");
const CACHE = resolve(ROOT, "data", "readmes");
const API = (process.env.FETCH_GITHUB_API ?? "https://api.github.com").replace(/\/$/, "");
const TOKEN = process.env.GITHUB_TOKEN?.trim() || undefined;
const FETCH = process.argv.includes("--fetch");
const TIMEOUT_MS = 15_000;
const MAX_BLOCKS = 3;
const MAX_LINES = 14;
const MAX_BLOCK_LINES = 8;

const SHELL = new Set(["bash", "sh", "shell", "zsh", "console", "shell-session", "powershell", "pwsh", "ps1", "cmd", "bat"]);

export type ReadmeBlock = { heading: string | null; lang: string; lines: string[] };
export type ReadmeEntry = {
  repo: string;
  folder: string | null;
  /** The README on github.com, for the "full README" link. */
  url: string;
  blocks: ReadmeBlock[];
  truncated: boolean;
};
export type ReadmeSnapshot = {
  schemaVersion: 1;
  generatedAt: string | null;
  /** SPDX id per "owner/name", null when the repository declares none. */
  licences: Record<string, string | null>;
  projects: Record<string, ReadmeEntry>;
};

async function get(url: string, accept: string): Promise<Response | null> {
  const headers: Record<string, string> = { "User-Agent": "srinidevops-build", Accept: accept, "X-GitHub-Api-Version": "2022-11-28" };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

/** The folder a project occupies in a shared repository, from its source link. */
function folderOf(repo: string, links: { url: string }[]): string | null {
  const prefix = `https://github.com/${repo}/tree/`;
  for (const { url } of links) {
    if (!url.startsWith(prefix)) continue;
    const rest = url.slice(prefix.length).split("/").slice(1).join("/");
    if (rest) return rest.replace(/\/$/, "");
  }
  return null;
}

/** The fenced shell blocks of a README, in order, with the heading each sits under. */
export function extractBlocks(markdown: string): ReadmeBlock[] {
  const blocks: ReadmeBlock[] = [];
  let heading: string | null = null;
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (h) {
      heading = h[1].replace(/[`*_]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();
      continue;
    }
    const fence = /^(\s*)(`{3,}|~{3,})\s*([\w+-]*)/.exec(line);
    if (!fence) continue;
    const [, indent, marker, rawLang] = fence;
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      if (lines[j].trimStart().startsWith(marker[0].repeat(marker.length)) && lines[j].trim().replace(/[`~]/g, "") === "") break;
      body.push(lines[j].startsWith(indent) ? lines[j].slice(indent.length) : lines[j]);
    }
    i = j;
    const lang = rawLang.toLowerCase();
    const nonEmpty = body.filter((l) => l.trim());
    if (!nonEmpty.length) continue;
    let kept: string[];
    if (lang === "console" || lang === "shell-session") {
      kept = nonEmpty.filter((l) => /^\s*\$ /.test(l)).map((l) => l.replace(/^\s*\$ /, ""));
    } else if (SHELL.has(lang)) {
      kept = nonEmpty.map((l) => l.replace(/^\$ /, ""));
    } else if (!lang && nonEmpty.every((l) => /^\$ /.test(l))) {
      kept = nonEmpty.map((l) => l.replace(/^\$ /, ""));
    } else continue;
    kept = kept.map((l) => l.replace(/\s+$/, ""));
    if (kept.some((l) => l.trim() && !l.trim().startsWith("#"))) blocks.push({ heading, lang: lang || "sh", lines: kept });
  }
  return blocks;
}

/** Keep whole blocks, in README order, within the line budget. Comment-only
    lines go (they are prose or sample output); a repeated block appears
    once; a block that does not fit whole is left out, never cut. */
function trim(blocks: ReadmeBlock[]): { blocks: ReadmeBlock[]; truncated: boolean } {
  const out: ReadmeBlock[] = [];
  const seen = new Set<string>();
  let used = 0;
  let truncated = false;
  for (const b of blocks) {
    const lines = b.lines.filter((l) => !l.trim().startsWith("#"));
    const key = lines.join("\n");
    if (!lines.length || seen.has(key)) continue;
    seen.add(key);
    if (out.length === MAX_BLOCKS || lines.length > MAX_BLOCK_LINES || used + lines.length > MAX_LINES) {
      truncated = true;
      continue;
    }
    out.push({ ...b, lines });
    used += lines.length;
  }
  return { blocks: out, truncated };
}

function cacheFile(repo: string, folder: string | null) {
  return resolve(CACHE, `${repo.replace("/", "__")}${folder ? `__${folder.replace(/\//g, "__")}` : ""}.md`);
}

function sortKeys<T>(value: T): T {
  if (Array.isArray(value)) return value.map(sortKeys) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as object)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    ) as T;
  }
  return value;
}

async function main() {
  const projects: Record<string, ReadmeEntry> = {};
  const licences = new Map<string, string | null>();
  for (const p of PROJECTS) {
    if (p.private || !p.repo) continue;
    const folder = folderOf(p.repo, p.links);
    const path = folder ? `/${folder}` : "";
    let markdown: string | null = null;
    const cached = cacheFile(p.repo, folder);
    if (existsSync(cached)) markdown = readFileSync(cached, "utf8");
    else if (FETCH) {
      const res = await get(`${API}/repos/${p.repo}/readme${path}`, "application/vnd.github.raw+json");
      markdown = res ? await res.text() : null;
    }
    if (FETCH && !licences.has(p.repo)) {
      const res = await get(`${API}/repos/${p.repo}`, "application/vnd.github+json");
      const spdx = res ? ((await res.json()) as { license?: { spdx_id?: string } | null }).license?.spdx_id : null;
      licences.set(p.repo, spdx && spdx !== "NOASSERTION" ? spdx : null);
    }
    if (!markdown) {
      console.log(`  ${p.slug}: no README${folder ? ` in ${folder}/` : ""}`);
      continue;
    }
    const { blocks, truncated } = trim(extractBlocks(markdown));
    console.log(`  ${p.slug}: ${blocks.length} block(s)${truncated ? ", truncated" : ""}`);
    if (!blocks.length) continue;
    projects[p.slug] = {
      repo: p.repo,
      folder,
      url: `https://github.com/${p.repo}${folder ? `/tree/main/${folder}` : ""}#readme`,
      blocks,
      truncated,
    };
  }
  const snapshot: ReadmeSnapshot = { schemaVersion: 1, generatedAt: new Date().toISOString(), licences: Object.fromEntries(licences), projects };
  writeFileSync(OUT, JSON.stringify(sortKeys(snapshot), null, 2) + "\n");
  console.log(`readme-cmds: ${Object.keys(projects).length} project(s) with commands -> data/readme-cmds.json`);
}

main().catch((err) => {
  if (existsSync(OUT)) {
    console.warn(`readme-cmds: ${(err as Error).message}; keeping the last data/readme-cmds.json`);
    return;
  }
  writeFileSync(OUT, JSON.stringify({ generatedAt: null, licences: {}, projects: {}, schemaVersion: 1 }, null, 2) + "\n");
  console.warn(`readme-cmds: ${(err as Error).message}; wrote an empty data/readme-cmds.json`);
});
