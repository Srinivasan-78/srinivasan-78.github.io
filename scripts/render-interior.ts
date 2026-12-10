/* Renders the footer's helmet interior (lib/hero/interior.ts) as a still,
   for the 2D path (phones, lite mode, no WebGL), where there is no canvas
   and the footer would otherwise lose the "ends inside the helmet" moment:

     npx tsx scripts/render-interior.ts

   Writes public/img/footer/visor-top.{avif,webp}: the top of the view from
   inside the helmet (the brow, the shell's walls and the visor rim's upper
   arc with its light edge), 780 px wide (a 390 px phone at 2×), on
   transparent; the opening is empty, so the footer panel shows through.
   It caps the panel as a background at 100% width, top: the image ends at
   the opening's widest point, so the panel below reads as the rest of it.

   Same harness as scripts/render/interior-preview.ts (interior-entry.ts
   on the site's stage, SwiftShader WebGL), with no mock content. */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";
import { CHROMIUM_ARGS } from "./lib/serve";

const ROOT = resolve(".");
const CACHE = resolve(".cache", "interior-still");
const PUBLIC = resolve("public");
const OUT = join(PUBLIC, "img", "footer");
/** CSS px: a 390 px phone, the opening 16 px in from each side at the
    visor's own aspect (rx : ry), cropped at the opening's mid-height,
    where its sides run straight down: the panel continues them. */
const VIEW = { width: 390, height: 844, scale: 2, crop: 204 } as const;
const BUDGET = 24 * 1024;

const PAGE = `<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;height:100%;background:transparent;overflow:hidden}
  #visor-anchor{position:absolute;left:16px;right:16px;top:110px;height:188px}
  canvas{position:fixed;inset:0;width:100%;height:100%}
</style>
<div id="visor-anchor"></div>
<canvas></canvas>
<script type="module" src="/bundle.js"></script>`;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
};

async function main() {
  mkdirSync(CACHE, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  await build({
    entryPoints: [join(ROOT, "scripts", "render", "interior-entry.ts")],
    outfile: join(CACHE, "bundle.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    tsconfig: join(ROOT, "tsconfig.json"),
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "warning",
  });
  writeFileSync(join(CACHE, "index.html"), PAGE);
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    for (const dir of [CACHE, PUBLIC]) {
      const file = normalize(join(dir, path));
      if (file.startsWith(dir) && existsSync(file) && statSync(file).isFile()) {
        const body = readFileSync(file);
        res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "content-length": body.length });
        res.end(body);
        return;
      }
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  try {
    const page = await browser.newPage({
      viewport: { width: VIEW.width, height: VIEW.height },
      deviceScaleFactor: VIEW.scale,
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${base}/`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "1").catch(() => {
      throw new Error(`render-interior: harness did not start\n${errors.join("\n")}`);
    });
    await page.evaluate(() => window.renderInterior());
    const png = await page.screenshot({
      type: "png",
      omitBackground: true,
      clip: { x: 0, y: 0, width: VIEW.width, height: VIEW.crop },
    });
    const stem = join(OUT, "visor-top");
    await sharp(png).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${stem}.webp`);
    let quality = 60;
    for (;;) {
      const avif = await sharp(png).avif({ quality, effort: 6 }).toBuffer();
      if (avif.length <= BUDGET || quality <= 30) {
        writeFileSync(`${stem}.avif`, avif);
        break;
      }
      quality -= 5;
    }
    if (errors.length) console.warn(errors.join("\n"));
    for (const ext of ["avif", "webp"])
      console.log(`render-interior: public/img/footer/visor-top.${ext} ${(statSync(`${stem}.${ext}`).size / 1024).toFixed(1)} KB`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
