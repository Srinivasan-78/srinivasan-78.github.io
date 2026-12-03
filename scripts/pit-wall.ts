/* Writes out/pit-wall.json: the numbers that cleared this build (PROMPT.md
   §11, §17). Run after `next build` and after the checks, so /pit-wall on
   the deployed site shows what gated that exact build.

     npm run pit-wall            measure and write the file
     npm run pit-wall -- --gate  the same, and exit 1 if anything is over

   What it measures itself, by serving out/ and loading each route in
   headless Chromium (script tags alone miss the chunks the page imports
   after load, such as the 3D stage):
   - JavaScript per route, gzip, against the §15 budgets. Home is every
     script it requests before any interaction. Every other route is what
     it requests that home did not.
   - The Telemetry chart chunk: what /on-track requests once the section
     scrolls into view.
   - The loader payload: the critical assets the start lights wait for.

   What it reads from other steps, when their files exist in .cache/:
   - lighthouse.json   [{ route, form: "desktop" | "mobile", performance,
                         accessibility, bestPractices, seo }]
   - audit-tells.json, scroll-audit.json, link-check.json
                       { ok: boolean, detail: string }
   A missing file is recorded as null, and the page says so instead of
   showing a zero. Nothing is estimated. */
import { execSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const OUT = resolve("out");
const KB = 1024;
const MB = 1024 * KB;
const BUDGET = {
  home: 450 * KB,
  route: 60 * KB,
  charts: 80 * KB,
  loaderDesktop: 6 * MB,
  loaderMobile: 4 * MB,
};
const ROUTES = [
  "/",
  "/on-track/",
  "/off-track/",
  "/calendar/",
  "/partners/",
  "/pit-wall/",
  "/projects/repo2graph/",
  "/privacy/",
];
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

if (!existsSync(OUT)) {
  console.error("pit-wall: out/ is missing; run the build first");
  process.exit(1);
}

/* A static server for out/, the way the host serves it. */
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(OUT, path));
  if (
    !file.startsWith(OUT) ||
    !existsSync(file) ||
    statSync(file).isDirectory()
  ) {
    res.writeHead(404, { "content-type": TYPES[".html"] });
    res.end(
      existsSync(join(OUT, "404.html"))
        ? readFileSync(join(OUT, "404.html"))
        : "Not found",
    );
    return;
  }
  res.writeHead(200, {
    "content-type": TYPES[extname(file)] ?? "application/octet-stream",
  });
  res.end(readFileSync(file));
});
async function main() {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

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

  /* SwiftShader gives headless Chromium a WebGL context, so the 3D stage
     loads as it does for a visitor. */
  const browser = await chromium.launch({
    args: [
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  });

  async function load(route: string) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    const seen = new Set<string>();
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.origin === base && url.pathname.endsWith(".js"))
        seen.add(url.pathname);
    });
    await page.goto(base + route, { waitUntil: "load" });
    await page
      .waitForFunction(
        () => !document.documentElement.classList.contains("is-loading"),
        null,
        { timeout: 30_000 },
      )
      .catch(() => {});
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(1500);
    return { context, page, seen };
  }

  const routes: {
    route: string;
    gzipBytes: number;
    budgetBytes: number;
    measure: string;
  }[] = [];
  let charts: { gzipBytes: number; budgetBytes: number } | null = null;
  let stage3d = false;
  let home = new Set<string>();

  for (const route of ROUTES.filter((r) =>
    existsSync(join(OUT, r, "index.html")),
  )) {
    const { context, page, seen } = await load(route);
    if (route === "/") {
      home = new Set(seen);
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
    } else {
      routes.push({
        route,
        gzipBytes: total([...seen].filter((src) => !home.has(src))),
        budgetBytes: BUDGET.route,
        measure: "on top of home",
      });
    }
    if (route === "/on-track/") {
      const before = new Set(seen);
      const found = await page.evaluate(() => {
        const el = document.querySelector(".telemetry");
        el?.scrollIntoView();
        return Boolean(el);
      });
      if (found) {
        await page
          .waitForSelector(".charts[data-ready]", { timeout: 15_000 })
          .catch(() => {});
        await page.waitForTimeout(500);
        const lazy = [...seen].filter((src) => !before.has(src));
        if (lazy.length)
          charts = { gzipBytes: total(lazy), budgetBytes: BUDGET.charts };
      }
    }
    await context.close();
  }
  await browser.close();
  server.close();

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

  const report = {
    schemaVersion: 1,
    sha,
    builtAt: new Date().toISOString(),
    routes,
    echarts: charts,
    loader: {
      bytes: loaderBytes,
      files: critical.length,
      budgetDesktopBytes: BUDGET.loaderDesktop,
      budgetMobileBytes: BUDGET.loaderMobile,
    },
    lighthouse: read<unknown[]>("lighthouse.json"),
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
  const over =
    routes.filter((r) => r.gzipBytes > r.budgetBytes).length +
    (charts && charts.gzipBytes > charts.budgetBytes ? 1 : 0);
  console.log(
    `pit-wall: ${routes.length} routes, ${over} over budget, loader ${(loaderBytes / KB).toFixed(0)} KB, 3D stage ${stage3d ? "loaded" : "not loaded"}`,
  );
  for (const r of routes) row(r.route, r.gzipBytes, r.budgetBytes);
  if (charts) row("charts (lazy)", charts.gzipBytes, charts.budgetBytes);
  if (over && process.argv.includes("--gate")) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
