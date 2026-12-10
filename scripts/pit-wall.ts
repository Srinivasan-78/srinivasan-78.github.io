/* Writes out/pit-wall.json: the numbers that cleared this build (PROMPT.md
   §11, §17). Run after `next build` and after the checks, so /pit-wall on
   the deployed site shows what gated that exact build.

     npm run pit-wall            measure and write the file
     npm run pit-wall -- --gate  the same, and exit 1 if anything is over

   What it measures itself, by serving out/ and loading each route in
   headless Chromium (script tags alone miss the chunks the page imports
   after load, such as the 3D stage):
   - JavaScript per route, gzip, against the §15 budgets. Home is every
     script it requests before any interaction, measured twice: at
     1440×900 (the 3D path, stage chunk included) and as a Pixel 7 (the 2D
     path, which never requests the stage). Every other route is what it
     requests that desktop home did not.
     (The Telemetry charts are SVG rendered at build time and load no
     script of their own, so there is no separate chart chunk to measure.)
   - The loader payload: the critical assets the start lights wait for.
   - Home page weight: the bytes on disk of every same-origin file home
     requests before any interaction (HTML, CSS, scripts, fonts, images,
     models), for the per-build trend on /pit-wall.

   What it reads from other steps, when their files exist in .cache/:
   - lighthouse.json   [{ route, form: "desktop" | "mobile", performance,
                         accessibility, bestPractices, seo }]
   - audit-tells.json, scroll-audit.json, link-check.json
                       { ok: boolean, detail: string }
   A missing file is recorded as null, and the page says so instead of
   showing a zero. Nothing is estimated.

   Lighthouse only runs in CI's pull request checks, not in the deploy
   build. When .cache/lighthouse.json is missing, the newest Lighthouse rows
   in the pit wall history (data/runs.json, fetched before the build by
   scripts/fetch-runs.ts) are used instead, and `lighthouseFrom` names the
   build they were measured on, so the page can say so. */
import { execSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium, devices } from "@playwright/test";
import { CHROMIUM_ARGS, OUT, serve } from "./lib/serve";

const KB = 1024;
const MB = 1024 * KB;
const BUDGET = {
  home: 450 * KB,
  /* Home on the 2D path (phones, lite mode, no WebGL2): the 3D stage chunk
     is never requested there. Measured at 228 KB when this was set. */
  home2d: 250 * KB,
  route: 60 * KB,
  loaderDesktop: 6 * MB,
  loaderMobile: 4 * MB,
};
const ROUTES = [
  "/",
  "/work/",
  "/garage/",
  "/season/",
  "/crew/",
  "/pit-wall/",
  "/projects/repo2graph/",
  "/privacy/",
];

if (!existsSync(OUT)) {
  console.error("pit-wall: out/ is missing; run the build first");
  process.exit(1);
}

async function main() {
  const { base, close } = await serve();

  const sizes = new Map<string, number>();
  const gzip = (src: string) => {
    if (!sizes.has(src))
      sizes.set(
        src,
        existsSync(join(OUT, src))
          ? gzipSync(readFileSync(join(OUT, src))).length
          : 0,
      );
    return sizes.get(src) ?? 0;
  };
  const total = (list: Iterable<string>) =>
    [...list].reduce((sum, src) => sum + gzip(src), 0);

  const browser = await chromium.launch({
    args: [
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });

  async function load(route: string, phone = false) {
    const context = await browser.newContext(
      phone ? devices["Pixel 7"] : { viewport: { width: 1440, height: 900 } },
    );
    const page = await context.newPage();
    const seen = new Set<string>();
    const files = new Set<string>();
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.origin !== base) return;
      files.add(url.pathname);
      if (url.pathname.endsWith(".js")) seen.add(url.pathname);
    });
    await page.goto(base + route, { waitUntil: "load", timeout: 90_000 });
    await page
      .waitForFunction(
        () => !document.documentElement.classList.contains("is-loading"),
        null,
        { timeout: 30_000 },
      )
      .catch(() => {});
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(1500);
    return { context, page, seen, files };
  }

  const routes: {
    route: string;
    gzipBytes: number;
    budgetBytes: number;
    measure: string;
  }[] = [];
  let stage3d = false;
  let home = new Set<string>();
  let pageWeight: { route: string; bytes: number; files: number } | null =
    null;

  for (const route of ROUTES.filter((r) =>
    existsSync(join(OUT, r, "index.html")),
  )) {
    const { context, page, seen, files } = await load(route);
    if (route === "/") {
      home = new Set(seen);
      const onDisk = [...files]
        .map((p) => join(OUT, p.endsWith("/") ? `${p}index.html` : p))
        .filter((f) => existsSync(f) && statSync(f).isFile());
      pageWeight = {
        route,
        bytes: onDisk.reduce((sum, f) => sum + statSync(f).size, 0),
        files: onDisk.length,
      };
      stage3d = await page.evaluate(() =>
        Boolean(document.querySelector("canvas")),
      );
      routes.push({
        route,
        gzipBytes: total(seen),
        budgetBytes: BUDGET.home,
        measure: stage3d
          ? "all scripts, 3D stage included"
          : "all scripts, 3D stage did not load",
      });
      /* The same page as a phone loads it (the 2D path). */
      const flat = await load(route, true);
      const flatStage = await flat.page.evaluate(() =>
        Boolean(document.querySelector("canvas.stage, .stage canvas")),
      );
      routes.push({
        route: "/ (2D path)",
        gzipBytes: total(flat.seen),
        budgetBytes: BUDGET.home2d,
        measure: flatStage
          ? "all scripts on a phone, 3D stage loaded (it should not)"
          : "all scripts on a phone, no 3D stage",
      });
      await flat.context.close();
    } else {
      routes.push({
        route,
        gzipBytes: total([...seen].filter((src) => !home.has(src))),
        budgetBytes: BUDGET.route,
        measure: "on top of home",
      });
    }
    await context.close();
  }
  await browser.close();
  close();

  function walk(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
  }

  /* Critical assets: fonts, and the models, decoders and Rive files once
     they exist (Part B). Sizes are the bytes on disk, as served. */
  const critical = [
    ...walk(join(OUT, "_next", "static", "media")).filter((f) =>
      f.endsWith(".woff2"),
    ),
    ...walk(join(OUT, "models")),
    ...walk(join(OUT, "decoders")),
    ...walk(join(OUT, "rive")),
  ];
  const loaderBytes = critical.reduce((sum, f) => sum + statSync(f).size, 0);

  function read<T>(name: string): T | null {
    const path = join(".cache", name);
    if (!existsSync(path)) return null;
    try {
      return JSON.parse(readFileSync(path, "utf8")) as T;
    } catch {
      return null;
    }
  }

  let sha = process.env.GITHUB_SHA ?? "";
  if (!sha) {
    try {
      sha = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
    } catch {
      sha = "unknown";
    }
  }

  /* Lighthouse: this build's own run, else the newest in the history. */
  type HistoryEntry = { sha: string; builtAt: string; lighthouse?: unknown[] | null };
  let lighthouse = read<unknown[]>("lighthouse.json");
  let lighthouseFrom: { sha: string; builtAt: string } | null = null;
  if (!lighthouse?.length) {
    lighthouse = null;
    try {
      const history = (
        JSON.parse(readFileSync(join("data", "runs.json"), "utf8")) as {
          history?: HistoryEntry[];
        }
      ).history ?? [];
      const last = history
        .filter((e) => Array.isArray(e.lighthouse) && e.lighthouse.length)
        .sort((a, b) => a.builtAt.localeCompare(b.builtAt))
        .at(-1);
      if (last) {
        lighthouse = last.lighthouse ?? null;
        lighthouseFrom = { sha: last.sha, builtAt: last.builtAt };
      }
    } catch {
      /* No history snapshot: Lighthouse stays null. */
    }
  }

  const report = {
    schemaVersion: 1,
    sha,
    builtAt: new Date().toISOString(),
    routes,
    loader: {
      bytes: loaderBytes,
      files: critical.length,
      budgetDesktopBytes: BUDGET.loaderDesktop,
      budgetMobileBytes: BUDGET.loaderMobile,
    },
    pageWeight,
    lighthouse,
    lighthouseFrom,
    audits: {
      tells: read<{ ok: boolean; detail: string }>("audit-tells.json"),
      scroll: read<{ ok: boolean; detail: string }>("scroll-audit.json"),
      links: read<{ ok: boolean; detail: string }>("link-check.json"),
    },
  };

  writeFileSync(
    join(OUT, "pit-wall.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );

  const row = (label: string, bytes: number, budget: number) =>
    console.log(
      `  ${label.padEnd(24)} ${(bytes / KB).toFixed(1).padStart(7)} KB / ${(budget / KB).toFixed(0)} KB${bytes > budget ? "   OVER" : ""}`,
    );
  const over = routes.filter((r) => r.gzipBytes > r.budgetBytes).length;
  console.log(
    `pit-wall: ${routes.length} routes, ${over} over budget, loader ${(loaderBytes / KB).toFixed(0)} KB, home weight ${pageWeight ? `${(pageWeight.bytes / KB).toFixed(0)} KB` : "not measured"}, 3D stage ${stage3d ? "loaded" : "not loaded"}, Lighthouse ${lighthouse ? (lighthouseFrom ? `from build ${lighthouseFrom.sha.slice(0, 7)}` : "this build") : "none"}`,
  );
  for (const r of routes) row(r.route, r.gzipBytes, r.budgetBytes);
  if (over && process.argv.includes("--gate")) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
