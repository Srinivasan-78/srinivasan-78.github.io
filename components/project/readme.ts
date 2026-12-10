/* Typed access to data/readme-cmds.json, the build-time snapshot written
   by scripts/readme-cmds.ts. Nothing here fetches: a missing or malformed
   snapshot reads as empty, and the page then hides its usage panel and
   leaves the licence out of the spec table. */
import raw from "../../data/readme-cmds.json";

export type ReadmeBlock = { heading: string | null; lang: string; lines: string[] };
export type ReadmeEntry = { repo: string; folder: string | null; url: string; blocks: ReadmeBlock[]; truncated: boolean };
type Snapshot = { schemaVersion: 1; generatedAt: string | null; licences: Record<string, string | null>; projects: Record<string, ReadmeEntry> };

const EMPTY: Snapshot = { schemaVersion: 1, generatedAt: null, licences: {}, projects: {} };

function isSnapshot(v: unknown): v is Snapshot {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return s.schemaVersion === 1 && typeof s.projects === "object" && s.projects !== null && typeof s.licences === "object" && s.licences !== null;
}

const SNAPSHOT: Snapshot = isSnapshot(raw) ? raw : EMPTY;

export function readmeCommands(slug: string): ReadmeEntry | null {
  const entry = SNAPSHOT.projects[slug];
  return entry && entry.blocks.length ? entry : null;
}

/** The repository's SPDX licence id; null when it declares none; undefined when never fetched. */
export function repoLicence(repo: string | undefined): string | null | undefined {
  if (!repo || !(repo in SNAPSHOT.licences)) return undefined;
  return SNAPSHOT.licences[repo];
}
