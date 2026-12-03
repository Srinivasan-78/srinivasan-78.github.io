/* Lighthouse over the built site (PROMPT.md §17). Serves out/, runs
   Lighthouse through npx against Playwright's Chromium, and writes
   .cache/lighthouse.json in the shape scripts/pit-wall.ts reads:

     [{ route, form: "desktop" | "mobile", performance, accessibility,
        bestPractices, seo, machine }]

     npm run lighthouse                   the default routes, both forms
     npm run lighthouse -- /on-track/     only these routes
     LH_MACHINE="main PC" npm run lighthouse

   Scores depend on the machine, so every row carries the machine label.
   Part A numbers are labelled "Part A, laptop" and are not the final ones:
   the brief's targets are judged on the main PC with the final assets. */
import { exec } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";
import { serve } from "./lib/serve";

const ROUTES = ["/", "/on-track/", "/off-track/", "/projects/repo2graph/"];
const FORMS = ["desktop", "mobile"] as const;
/* Async on purpose: the static server below runs in this process, and a
   synchronous child would stop it answering Lighthouse. */
const run = promisify(exec);
const MACHINE = process.env.LH_MACHINE ?? "Part A, laptop";

type Row = { route: string; form: (typeof FORMS)[number]; performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null; machine: string };

async function main() {
  mkdirSync(join(".cache", "lighthouse"), { recursive: true });
  const only = process.argv.slice(2).filter((a) => a.startsWith("/"));
  const { base, close } = await serve();
  const rows: Row[] = [];
  const env = { ...process.env, CHROME_PATH: chromium.executablePath() };
  for (const route of only.length ? only : ROUTES) {
    for (const form of FORMS) {
      const file = join(".cache", "lighthouse", `${route === "/" ? "home" : route.replaceAll("/", " ").trim().replaceAll(" ", "_")}-${form}.json`);
      /* One command string: the Chrome flags hold spaces, and on Windows npx
         only runs through a shell. Nothing here comes from outside the repo. */
      const command = `npx --yes lighthouse ${base + route} --quiet --output=json --output-path=${file.replaceAll("\\", "/")} --only-categories=performance,accessibility,best-practices,seo${form === "desktop" ? " --preset=desktop" : ""} --chrome-flags="--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist"`;
      try {
        await run(command, { env, timeout: 300_000 });
        const { categories } = JSON.parse(readFileSync(file, "utf8")) as { categories: Record<string, { score: number | null }> };
        const score = (id: string) => (categories[id]?.score == null ? null : Math.round(categories[id].score * 100));
        const row: Row = { route, form, performance: score("performance"), accessibility: score("accessibility"), bestPractices: score("best-practices"), seo: score("seo"), machine: MACHINE };
        rows.push(row);
        console.log(`${form.padEnd(7)} ${route.padEnd(24)} perf ${row.performance}  a11y ${row.accessibility}  best ${row.bestPractices}  seo ${row.seo}`);
      } catch (error) {
        console.log(`${form.padEnd(7)} ${route.padEnd(24)} failed: ${error instanceof Error ? error.message.split("\n")[0].slice(0, 120) : "error"}`);
      }
    }
  }
  close();
  /* A run of some routes replaces only those rows in the stored file. */
  const stored = join(".cache", "lighthouse.json");
  const kept = only.length && existsSync(stored) ? (JSON.parse(readFileSync(stored, "utf8")) as Row[]).filter((old) => !rows.some((row) => row.route === old.route && row.form === old.form)) : [];
  if (rows.length) writeFileSync(stored, `${JSON.stringify([...kept, ...rows], null, 2)}\n`);
  console.log(`lighthouse: ${rows.length} runs on "${MACHINE}". Full reports in .cache/lighthouse/.`);
  process.exit(rows.length ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
