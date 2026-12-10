/* Preview of the footer's helmet interior (lib/hero/interior.ts) without
   HeadRig: bundles scripts/render/interior-entry.ts with esbuild, serves it
   with public/ (the model), and screenshots it over a mock footer in
   Chromium (SwiftShader WebGL).

   Run: npx tsx scripts/render/interior-preview.ts [width] [height] [hide]
   Writes .cache/interior/preview.png. */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { CHROMIUM_ARGS } from "../lib/serve";

const ROOT = resolve(".");
const CACHE = resolve(".cache", "interior");
const PUBLIC = resolve("public");
const WIDTH = Number(process.argv[2] ?? 1440);
const HEIGHT = Number(process.argv[3] ?? 900);
/** Parts to leave out (debugging), e.g. "interior-shell,interior-padding". */
const HIDE = process.argv[4] ?? "";

/* A stand-in for the footer's contact content, in the site's tokens; the
   anchor box is where the visor opening should land. */
const PAGE = `<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;height:100%;background:#1a1a1c;color:#f5f5f4;font:16px/1.5 system-ui,sans-serif;overflow:hidden}
  .content{position:absolute;inset:0;display:grid;place-items:center}
  #visor-anchor{position:absolute;left:12vw;right:12vw;top:22vh;bottom:18vh}
  .grid{width:70vw;display:grid;grid-template-columns:1fr 1fr;gap:48px}
  h2{font-size:56px;line-height:1.05;margin:0 0 16px;letter-spacing:-.02em}
  p{margin:0 0 12px;color:rgb(245 245 244 / .72)}
  .chip{display:inline-flex;gap:8px;align-items:center;border:1px solid #2d2d30;border-radius:999px;padding:4px 12px}
  .dot{width:8px;height:8px;border-radius:50%;background:#e8112d}
  .field{height:44px;border:1px solid #2d2d30;border-radius:8px;margin-bottom:12px;background:#0f0f10}
  .send{display:inline-block;background:#e8112d;border-radius:8px;padding:10px 20px}
  canvas{position:fixed;inset:0;width:100%;height:100%}
</style>
<div class="content"><div class="grid">
  <div><h2>Box, box. Let’s talk.</h2><p>Sign-off line for the preview.</p>
  <p class="chip"><span class="dot"></span>Open to SRE &amp; AI roles</p><p>hello@example.com</p></div>
  <div><div class="field"></div><div class="field"></div><div class="field" style="height:96px"></div><span class="send">Send</span></div>
</div></div>
<div id="visor-anchor"></div>
<canvas></canvas>
<script type="module" src="/bundle.js"></script>`;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
};

async function bundle() {
  mkdirSync(CACHE, { recursive: true });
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
}

async function serve() {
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
  return { base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => server.close() };
}

async function main() {
  await bundle();
  const server = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(`${server.base}/?hide=${encodeURIComponent(HIDE)}`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "1").catch(() => {
      throw new Error(`interior-preview: harness did not start\n${errors.join("\n")}`);
    });
    await page.evaluate(() => window.renderInterior());
    const out = join(CACHE, "preview.png");
    writeFileSync(out, await page.screenshot({ type: "png" }));
    if (errors.length) console.warn(errors.join("\n"));
    console.log(`interior-preview: ${out}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
