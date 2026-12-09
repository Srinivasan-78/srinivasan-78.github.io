/* Renders the cel-shaded #78 helmet headlessly (PROMPT.md §10 item 5, §13):

     npx tsx scripts/render-helmets.ts

   1. public/img/head/helmet-over.{avif,webp}: the helmet fitted over the
      hold frame, 741×1000 on transparent, the same box as
      public/img/head/hold.*, so section 5 (Split.tsx) crossfades one into
      the other. The helmet layer sits over the head as in the hero's full
      reveal: the suit and neck below it stay.
   2. The social cards, 1200×630 PNG: public/og.png (home) and one per main
      route in public/img/og/<route>.png. The copy is each page's own
      metadata title (read from app/<route>/page.tsx) and the name and role
      from lib/seo.ts; nothing is written here.
   3. Every project's livery on the same helmet (lib/projects.ts, the
      livery from lib/livery.ts painted as on the brand helmet):
      public/img/helmets/render/<slug>.{avif,webp}, 800×680 (the wall's
      400×340 card art at 2×), three-quarter view turned to 1.4 rad so the
      whole "78" is on the visible cheek, transparent; the shared
      silhouette as mask.png (the wall's card mask: every render has the
      same outline); and the project's social card,
      public/img/og/projects/<slug>.png, titled with the project's title.

   `--projects` renders item 3 only; `--only=a,b` limits it to those slugs;
   `--over` renders item 1 only.

   How: scripts/render/entry.ts imports three and lib/hero (the same
   material, model, livery and fit as the site) and is bundled with esbuild
   into .cache/render/. A small server serves that folder and public/ (for
   the model), and headless Chromium draws it with SwiftShader WebGL.
   sharp encodes the results.

   Fonts for the cards: Mona Sans from app/fonts; Titillium Web 900 is the
   file next/font downloaded, found through the CSS of the last build in
   .next/ or out/ (read only). Run a build or `next dev` once first. */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";
import { HEAD_FRAMES } from "@/lib/hero/headFrames";
import { PROJECTS, type Project } from "@/lib/projects";
import { SITE_NAME, SITE_ROLE } from "@/lib/seo";
import { CHROMIUM_ARGS } from "./lib/serve";
import type { Shot } from "./render/entry";

const ROOT = resolve(".");
const CACHE = resolve(".cache", "render");
const PUBLIC = resolve("public");
const HOLD = join(PUBLIC, `${HEAD_FRAMES.desktop.hold.slice(1)}.webp`);
const OVER = join(PUBLIC, "img", "head", "helmet-over");
const OG_DIR = join(PUBLIC, "img", "og");
const AVIF_BUDGET = 60 * 1024;
const LIVERY_DIR = join(PUBLIC, "img", "helmets", "render");
const OG_PROJECTS = join(OG_DIR, "projects");
const MANIFEST = join(ROOT, "lib", "data", "helmetRenders.ts");
/** The livery render: the wall card's 400×340 art at 2×. */
const LIVERY = { width: 800, height: 680, yaw: 1.4, nudge: 24 } as const;

const ONLY_PROJECTS = process.argv.includes("--projects");
const ONLY_OVER = process.argv.includes("--over");
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice("--only=".length).split(",");

/** Main routes with their own card; home is public/og.png. */
const ROUTES = ["on-track", "off-track", "calendar", "partners", "pit-wall"] as const;

const C = { graphite: "#0f0f10", offwhite: "#f5f5f4", muted: "rgb(245 245 244 / 0.72)", red: "#e8112d" };

/* ---------------------------------------------------------------- bundle */

async function bundle() {
  mkdirSync(CACHE, { recursive: true });
  await build({
    entryPoints: [join(ROOT, "scripts", "render", "entry.ts")],
    outfile: join(CACHE, "bundle.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    tsconfig: join(ROOT, "tsconfig.json"),
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "warning",
  });
  writeFileSync(
    join(CACHE, "index.html"),
    `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style><script type="module" src="/bundle.js"></script>`,
  );
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
};

/* .cache/render first, then public/ (the model). */
async function serve() {
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    for (const dir of [CACHE, PUBLIC]) {
      const file = normalize(join(dir, path));
      if (file.startsWith(dir) && existsSync(file) && statSync(file).isFile()) {
        const body = readFileSync(file);
        res.writeHead(200, {
          "content-type": TYPES[extname(file)] ?? "application/octet-stream",
          "content-length": body.length,
        });
        res.end(body);
        return;
      }
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => server.close(),
  };
}

async function shoot(page: Page, shot: Shot) {
  const url = await page.evaluate((s) => window.renderHelmet(s), shot);
  return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
}

/* ------------------------------------------------------------ helmet-over */

async function helmetOver(page: Page) {
  const { width, height } = HEAD_FRAMES.desktop;
  /* Drawn at 2× and reduced, for a clean ink edge. */
  const layer = await sharp(await shoot(page, { width, height, pixelRatio: 2, mode: "head" }))
    .resize(width, height, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  const over = sharp(HOLD).ensureAlpha().composite([{ input: layer }]);
  const png = await over.png().toBuffer();
  writeFileSync(join(CACHE, "helmet-over.png"), png);
  await encode(png, OVER);
}

/** WebP, and AVIF at the best quality within the budget. */
async function encode(png: Buffer, stem: string) {
  await sharp(png).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${stem}.webp`);
  let quality = 62;
  for (;;) {
    const avif = await sharp(png).avif({ quality, effort: 6 }).toBuffer();
    if (avif.length <= AVIF_BUDGET || quality <= 30) {
      writeFileSync(`${stem}.avif`, avif);
      break;
    }
    quality -= 4;
  }
}

/* ------------------------------------------------------------------ cards */

function titilliumBlack(): string {
  const sources = [
    { css: join(".next", "static"), media: join(".next", "static", "media") },
    { css: join("out", "_next", "static"), media: join("out", "_next", "static", "media") },
  ];
  const cssFiles = (dir: string): string[] =>
    !existsSync(dir)
      ? []
      : readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
          d.isDirectory() ? cssFiles(join(dir, d.name)) : d.name.endsWith(".css") ? [join(dir, d.name)] : [],
        );
  for (const { css, media } of sources) {
    for (const file of cssFiles(css)) {
      for (const [face] of readFileSync(file, "utf8").matchAll(/@font-face\{[^}]*\}/g)) {
        /* The latin subset: its range starts at U+??, basic Latin. */
        if (!/Titillium Web;/.test(face) || !/font-weight:900/.test(face) || !/unicode-range:U\+\?\?/.test(face)) continue;
        const name = /url\(\.\.\/media\/([^)]+)\)/.exec(face)?.[1];
        if (name && existsSync(join(media, name))) return readFileSync(join(media, name)).toString("base64");
      }
    }
  }
  throw new Error("render-helmets: Titillium Web 900 not found in .next/ or out/; run the build or next dev once");
}

/** The page's own metadata title, from its pageMetadata({ title }) call. */
function pageTitle(route: string) {
  const src = readFileSync(join("app", route, "page.tsx"), "utf8");
  const title = /pageMetadata\(\{\s*title:\s*"([^"]+)"/.exec(src)?.[1];
  if (!title) throw new Error(`render-helmets: no metadata title in app/${route}/page.tsx`);
  return title;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function cardHtml(fonts: { titillium: string; mona: string }, helmet: string, title: string, home: boolean) {
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Titillium Web";font-weight:900;src:url(data:font/woff2;base64,${fonts.titillium}) format("woff2")}
@font-face{font-family:mona;font-weight:200 900;src:url(data:font/woff2;base64,${fonts.mona}) format("woff2")}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:${C.graphite};color:${C.offwhite}}
body{position:relative;box-sizing:border-box;padding:64px 72px}
.mark{font:900 36px/1 "Titillium Web";letter-spacing:-0.02em}
.helmet{position:absolute;right:40px;top:50%;width:540px;height:540px;transform:translateY(-50%)}
.text{position:absolute;left:72px;bottom:64px;width:480px}
h1{margin:0;font:900 120px/0.9 "Titillium Web";letter-spacing:-0.02em;text-transform:uppercase;overflow-wrap:normal}
.by{display:grid;grid-template-columns:auto 1fr;column-gap:20px;align-items:center;margin-top:32px}
.by::before{content:"";grid-row:1;width:40px;height:4px;background:${C.red}}
.name{grid-row:1;margin:0;font:600 30px/1.2 mona;color:${C.offwhite}}
.role{grid-column:2;margin:6px 0 0;font:500 26px/1.2 mona;color:${C.muted}}
</style>
<div class="mark">S78</div>
<img class="helmet" src="data:image/png;base64,${helmet}" alt="">
<div class="text"><h1>${esc(title)}</h1>
<div class="by">${home ? `<p class="name">${esc(SITE_ROLE)}</p>` : `<p class="name">${esc(SITE_NAME)}</p><p class="role">${esc(SITE_ROLE)}</p>`}</div></div>`;
}

/* The title's size: one line in the text column at 96 px or more; failing
   that, the largest size that sets it in two lines with no word broken. */
async function fitTitle(page: Page) {
  await page.evaluate(() => {
    const h1 = document.querySelector("h1")!;
    const col = h1.parentElement!.clientWidth;
    h1.style.whiteSpace = "nowrap";
    for (let size = 120; size >= 96; size -= 2) {
      h1.style.fontSize = `${size}px`;
      if (h1.scrollWidth <= col) return;
    }
    h1.style.whiteSpace = "";
    for (let size = 120; size >= 56; size -= 2) {
      h1.style.fontSize = `${size}px`;
      const lines = Math.round(h1.scrollHeight / (size * 0.9));
      if (h1.scrollWidth <= col && lines <= 2) return;
    }
  });
}

/** The card's helmet, 540×540, in the brand livery or a project's. */
async function cardHelmet(render: Page, project?: Project) {
  const shot: Shot = { width: 540, height: 540, pixelRatio: 2, mode: "helmet", yaw: project ? LIVERY.yaw : 1.2 };
  if (project) Object.assign(shot, { project: { slug: project.slug, title: project.title, livery: project.livery }, nudge: LIVERY.nudge });
  return sharp(await shoot(render, shot)).resize(540, 540, { kernel: "lanczos3" }).png().toBuffer();
}

async function cardMaker(browser: import("@playwright/test").Browser) {
  const fonts = {
    titillium: titilliumBlack(),
    mona: readFileSync(join("app", "fonts", "MonaSans-VF.woff2")).toString("base64"),
  };
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const card = async (helmet: Buffer, title: string, home: boolean, file: string) => {
    await page.setContent(cardHtml(fonts, helmet.toString("base64"), title, home));
    await page.evaluate(() => document.fonts.ready);
    await fitTitle(page);
    const png = await page.screenshot({ type: "png" });
    writeFileSync(file, await sharp(png).png({ compressionLevel: 9, palette: false }).toBuffer());
  };
  return { card, close: () => page.close() };
}

async function cards(browser: import("@playwright/test").Browser, render: Page) {
  const helmet = await cardHelmet(render);
  const { card, close } = await cardMaker(browser);
  mkdirSync(OG_DIR, { recursive: true });
  await card(helmet, SITE_NAME, true, join(PUBLIC, "og.png"));
  for (const route of ROUTES) await card(helmet, pageTitle(route), false, join(OG_DIR, `${route}.png`));
  await close();
}

/* -------------------------------------------------------- project liveries */

function projectList() {
  return PROJECTS.filter((p) => !ONLY || ONLY.includes(p.slug));
}

async function liveries(browser: import("@playwright/test").Browser, render: Page) {
  mkdirSync(LIVERY_DIR, { recursive: true });
  mkdirSync(OG_PROJECTS, { recursive: true });
  const { card, close } = await cardMaker(browser);
  let mask = false;
  for (const p of projectList()) {
    const project = { slug: p.slug, title: p.title, livery: p.livery };
    /* Drawn at 2× and reduced, for a clean ink edge. */
    const png = await sharp(
      await shoot(render, { width: LIVERY.width, height: LIVERY.height, pixelRatio: 2, mode: "helmet", yaw: LIVERY.yaw, project, nudge: LIVERY.nudge }),
    )
      .resize(LIVERY.width, LIVERY.height, { kernel: "lanczos3" })
      .png()
      .toBuffer();
    writeFileSync(join(CACHE, `livery-${p.slug}.png`), png);
    await encode(png, join(LIVERY_DIR, p.slug));
    if (!mask) {
      /* The silhouette, black on transparent: the same for every livery. */
      const alpha = await sharp(png).extractChannel("alpha").toBuffer();
      await sharp({ create: { width: LIVERY.width, height: LIVERY.height, channels: 3, background: "#000" } })
        .joinChannel(alpha)
        .png({ compressionLevel: 9, palette: true, colours: 16 })
        .toFile(join(LIVERY_DIR, "mask.png"));
      mask = true;
    }
    await card(await cardHelmet(render, p), p.title, false, join(OG_PROJECTS, `${p.slug}.png`));
  }
  await close();
  /* The slugs with a render (all of them, not only this run's), so the
     pages fall back to the flat SVG livery for a project not rendered yet. */
  const slugs = PROJECTS.map((p) => p.slug).filter((s) => existsSync(join(LIVERY_DIR, `${s}.avif`)) && existsSync(join(LIVERY_DIR, `${s}.webp`)));
  writeFileSync(
    MANIFEST,
    `/* GENERATED by scripts/render-helmets.ts. Do not edit: run
   \`npx tsx scripts/render-helmets.ts --projects\`.

   The projects whose livery is rendered on the 3D helmet, in
   public/img/helmets/render/<slug>.{avif,webp} (${LIVERY.width}×${LIVERY.height}). */
export const HELMET_RENDERS: ReadonlySet<string> = new Set([
${slugs.map((s) => `  "${s}",\n`).join("")}]);
`,
  );
}

/* ------------------------------------------------------------------- main */

async function main() {
  await bundle();
  const server = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  try {
    const render = await browser.newPage();
    const errors: string[] = [];
    render.on("pageerror", (e) => errors.push(String(e)));
    render.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await render.goto(`${server.base}/`);
    await render.waitForFunction(() => document.documentElement.dataset.ready === "1").catch(() => {
      throw new Error(`render-helmets: harness did not start\n${errors.join("\n")}`);
    });
    if (!ONLY_PROJECTS) await helmetOver(render);
    if (!ONLY_PROJECTS && !ONLY_OVER) await cards(browser, render);
    if (!ONLY_OVER) await liveries(browser, render);
    if (errors.length) console.warn(`render-helmets: page reported\n${errors.join("\n")}`);
  } finally {
    await browser.close();
    server.close();
  }
  const size = (f: string) => `${(statSync(f).size / 1024).toFixed(1)} KB`;
  const out = [
    ...(ONLY_PROJECTS ? [] : [`${OVER}.avif`, `${OVER}.webp`]),
    ...(ONLY_PROJECTS || ONLY_OVER ? [] : [join(PUBLIC, "og.png"), ...ROUTES.map((r) => join(OG_DIR, `${r}.png`))]),
    ...(ONLY_OVER ? [] : projectList()).flatMap((p) => [
      join(LIVERY_DIR, `${p.slug}.avif`),
      join(LIVERY_DIR, `${p.slug}.webp`),
      join(OG_PROJECTS, `${p.slug}.png`),
    ]),
  ];
  for (const f of out) console.log(`render-helmets: ${f.slice(ROOT.length + 1)} ${size(f)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
