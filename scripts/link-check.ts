/* Link check (PROMPT.md §17): every internal route and asset the built
   pages point at exists in out/, every #fragment has a target, and, with
   --external, every external URL answers.

     npm run links                 internal links and fragments
     npm run links -- --external   also request every external URL

   External sites that refuse automated requests (401, 403, 429, 999) are
   listed as "refused", not as broken: the link may be fine for a person.

   Writes .cache/link-check.json for the pit wall; exits 1 on a broken link. */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = "out";
const ORIGIN = "https://srinidevops.com";
/* Paths on this domain that other repositories serve (rule 7: this repo
   never creates them). They are checked against the live site, with the
   external links. */
const ELSEWHERE = /^\/(devshed|pdf|Self-Healing-Deployment)(\/|$)/;
if (!existsSync(OUT)) {
  console.error("link-check: out/ is missing; run the build first");
  process.exit(1);
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const pages = walk(OUT).filter((f) => f.endsWith(".html"));
const html = new Map(pages.map((f) => [f, readFileSync(f, "utf8")]));
const ids = new Map<string, Set<string>>();
const idsOf = (file: string) => {
  if (!ids.has(file)) ids.set(file, new Set([...(html.get(file) ?? readFileSync(file, "utf8")).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(file)!;
};

/** The file a site path is served from, or null. */
function resolvePath(path: string): string | null {
  const clean = decodeURIComponent(path);
  const candidates = clean.endsWith("/") ? [join(OUT, clean, "index.html")] : [join(OUT, clean), join(OUT, clean, "index.html"), join(OUT, `${clean}.html`)];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

/* Written into out/ after this check runs (scripts/pit-wall.ts). */
const LATER = new Set(["/pit-wall.json"]);

const broken: string[] = [];
const external = new Map<string, string>();
let internal = 0;

for (const [file, source] of html) {
  const from = `/${relative(OUT, file).replaceAll("\\", "/")}`;
  let body = source;
  for (let prev = ""; prev !== body; ) {
    prev = body;
    body = body.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, "");
  }
  for (const m of body.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const raw = m[1].replace(/&amp;/g, "&");
    if (/^(mailto:|tel:|data:|javascript:|blob:)/.test(raw)) continue;
    let url = raw;
    if (url === ORIGIN || url.startsWith(`${ORIGIN}/`)) url = url.slice(ORIGIN.length) || "/";
    if (ELSEWHERE.test(url)) url = ORIGIN + url;
    if (/^https?:\/\//.test(url)) {
      if (!external.has(url)) external.set(url, from);
      continue;
    }
    if (url.startsWith("//")) continue;
    internal++;
    if (LATER.has(url)) continue;
    const [pathAndQuery, hash] = url.split("#");
    const path = pathAndQuery.split("?")[0];
    const target = path === "" ? file : path.startsWith("/") ? resolvePath(path) : resolvePath(join(from, "..", path).replaceAll("\\", "/"));
    if (!target) {
      broken.push(`${from}: ${raw} (no such file)`);
      continue;
    }
    if (hash && target.endsWith(".html") && !idsOf(target).has(decodeURIComponent(hash))) broken.push(`${from}: ${raw} (no element with id "${hash}")`);
  }
}

async function head(url: string): Promise<number | string> {
  for (const method of ["HEAD", "GET"]) {
    try {
      const res = await fetch(url, { method, redirect: "follow", signal: AbortSignal.timeout(15_000), headers: { "user-agent": "link-check" } });
      if (res.ok || method === "GET") return res.status;
    } catch (error) {
      if (method === "GET") return error instanceof Error ? error.name : "error";
    }
  }
  return "error";
}

async function main() {
  const refused: string[] = [];
  if (process.argv.includes("--external")) {
    const queue = [...external];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
          const [url, from] = next;
          const status = await head(url);
          if (typeof status === "number" && status < 400) continue;
          if (typeof status === "number" && [401, 403, 429, 999].includes(status)) refused.push(`${url} (${status})`);
          else broken.push(`${from}: ${url} (${status})`);
        }
      }),
    );
  }
  for (const line of broken) console.log(`  broken   ${line}`);
  for (const line of refused) console.log(`  refused  ${line}`);
  const checked = process.argv.includes("--external") ? `${internal} internal and ${external.size} external links` : `${internal} internal links (${external.size} external not requested)`;
  const detail = broken.length ? `${broken.length} broken of ${checked}.` : `${checked}, none broken${refused.length ? `; ${refused.length} sites refused the check` : ""}.`;
  mkdirSync(".cache", { recursive: true });
  writeFileSync(join(".cache", "link-check.json"), `${JSON.stringify({ ok: broken.length === 0, detail }, null, 2)}\n`);
  console.log(`link-check: ${detail}`);
  process.exit(broken.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
