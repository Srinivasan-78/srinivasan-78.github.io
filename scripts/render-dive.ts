/* Renders the visor dive's stills (PROMPT.md §10 section 6, §12), for the
   2D path: phones, lite mode, no WebGL, reduced motion.

     npx tsx scripts/render-dive.ts            all of them
     npx tsx scripts/render-dive.ts rest view  only the named ones

   Writes public/img/dive/*.{avif,webp}. Rerun after any change to the home
   livery (lib/hero/liveryHome.ts), the helmet or the visor's shaders, so
   phones show the helmet desktops do.

   - rest, rest-lit  the three-quarter helmet at the dive's resting yaw,
                     in the dark and painted, in helmet34.ts's box, so
                     its hotspots stand where they are
   - front           the painted helmet face on, its glass cut out
   - glass           that glass: the pit straight reflected in it
   - pad, seal       the eye port's rings, seen from outside, holes cut out
   - view-*, rush-*  the view from inside, tall and wide: at rest, at speed
   Where the glass sits in the front view is printed: it is the figures in
   components/sections/dive.css. */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";
import { HELMET_34 } from "../lib/hero/helmet34";
import state from "../lib/hero/theatre-state.json";
import { CHROMIUM_ARGS } from "./lib/serve";
import type { Still } from "./render/dive-entry";

const CACHE = resolve(".cache", "render-dive");
const PUBLIC = resolve("public");
const OUT = join(PUBLIC, "img", "dive");
const YAW = Math.max(...state.sheetsById.deepDive.sequence.tracksByObject.camera.trackData["cam-yaw"].keyframes.map((k) => k.value));
/* helmet34.ts's box, the margin round the helmet in it, and the scale. */
const REST = { w: HELMET_34.w, h: HELMET_34.h, pad: 18, k: 1.5 };
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };

type Box = { left: number; top: number; width: number; height: number };

async function alphaBox(png: Buffer, min = 24): Promise<Box> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > min) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

async function main() {
  const only = process.argv.slice(2);
  const want = (name: string) => only.length === 0 || only.includes(name);
  mkdirSync(CACHE, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  await build({
    entryPoints: [resolve("scripts", "render", "dive-entry.ts")],
    outfile: join(CACHE, "bundle.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    tsconfig: resolve("tsconfig.json"),
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "warning",
  });
  writeFileSync(join(CACHE, "index.html"), `<!doctype html><meta charset="utf-8"><script type="module" src="/bundle.js"></script>`);
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    for (const dir of [CACHE, PUBLIC]) {
      const file = normalize(join(dir, path));
      if (file.startsWith(dir) && existsSync(file) && statSync(file).isFile()) {
        res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
        res.end(readFileSync(file));
        return;
      }
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("[page]", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("[page]", m.text().slice(0, 400)));
  await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  await page.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60_000 });
  const still = async (s: Still) => Buffer.from((await page.evaluate((spec) => window.renderStill(spec), s)).split(",")[1], "base64");
  const save = async (name: string, png: Buffer, quality: number) => {
    const img = sharp(png);
    await img.clone().avif({ quality, effort: 8 }).toFile(join(OUT, `${name}.avif`));
    await img.clone().webp({ quality: quality + 14, alphaQuality: 88, effort: 6 }).toFile(join(OUT, `${name}.webp`));
    const kb = (ext: string) => (statSync(join(OUT, `${name}.${ext}`)).size / 1024).toFixed(1);
    console.log(`[render-dive] ${name}: avif ${kb("avif")} KB, webp ${kb("webp")} KB`);
  };
  /* A layer's alpha from the same picture over black and over white. */
  const cut = async (s: Still) => {
    const [a, b] = await Promise.all([still({ ...s, backdrop: 0 }), still({ ...s, backdrop: 1 })].map(async (p) => sharp(await p).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
    const out = Buffer.from(a.data);
    for (let i = 0; i < out.length; i += 4) {
      const alpha = Math.max(0, Math.min(255, 255 - (b.data[i + 1] - a.data[i + 1])));
      for (let k = 0; k < 3; k++) out[i + k] = alpha ? Math.min(255, Math.round((a.data[i + k] * 255) / alpha)) : 0;
      out[i + 3] = alpha;
    }
    return sharp(out, { raw: { width: a.info.width, height: a.info.height, channels: 4 } }).png().toBuffer();
  };

  try {
    for (const [name, lit] of [["rest", false], ["rest-lit", true]] as const) {
      if (!want(name)) continue;
      /* Both crop to the dark one's outline, so they lie exactly over each other. */
      const spec: Still = { width: 1600, height: 1360, what: "helmet", yaw: YAW, set: { Travel: 5 } };
      const box = await alphaBox(await still(spec));
      /* A phone is seen in daylight: the dark one is lifted a little. */
      const helmet = await sharp(await still({ ...spec, lit })).extract(box).modulate({ brightness: lit ? 1 : 1.3 }).resize(Math.round((REST.w - 2 * REST.pad) * REST.k), Math.round((REST.h - 2 * REST.pad) * REST.k), { fit: "fill" }).toBuffer();
      await save(
        name,
        await sharp({ create: { width: Math.round(REST.w * REST.k), height: Math.round(REST.h * REST.k), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
          .composite([{ input: helmet, left: REST.pad * REST.k, top: REST.pad * REST.k }])
          .png()
          .toBuffer(),
        lit ? 56 : 50,
      );
    }

    if (want("front") || want("glass")) {
      const spec: Still = { width: 1500, height: 1500, what: "helmet", lit: true, zoom: 0.92 };
      const png = await still(spec);
      const mask = await still({ ...spec, what: "mask" });
      const box = await alphaBox(png);
      const lens = await alphaBox(mask, 128);
      /* The glass comes out, just inside its own edge. */
      const hole = await sharp(mask).extractChannel(3).raw().toBuffer();
      const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < hole.length; i++) data[i * 4 + 3] = Math.round((data[i * 4 + 3] * (255 - hole[i])) / 255);
      const front = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
      await save("front", await sharp(front).extract(box).resize({ width: 900 }).png().toBuffer(), 54);
      const grow = 6;
      const edge = { left: lens.left - grow, top: lens.top - grow, width: lens.width + grow * 2, height: lens.height + grow * 2 };
      const lit = await still({ ...spec, what: "glass", set: { Focus: 0.9, Travel: 9.4 } });
      await save("glass", await sharp(lit).extract(edge).resize({ width: 900 }).png().toBuffer(), 52);
      const pc = (n: number, of: number) => ((n / of) * 100).toFixed(2);
      console.log(
        `[render-dive] front is ${box.width}:${box.height}; its glass at left ${pc(edge.left - box.left, box.width)}%, top ${pc(edge.top - box.top, box.height)}%, ` +
          `width ${pc(edge.width, box.width)}%, height ${pc(edge.height, box.height)}%`,
      );
      writeFileSync(join(CACHE, "glass-lamps.png"), await sharp(await still({ ...spec, what: "glass", set: { Focus: 0.9, Travel: 9.4, Lamps: 5 } })).extract(edge).resize({ width: 900 }).png().toBuffer());
    }

    for (const ring of ["pad", "seal"] as const) {
      if (!want(ring)) continue;
      await save(ring, await cut({ width: 1400, height: 560, what: "ring", ring, set: { Clear: 1, Travel: 14 } }), 46);
    }

    for (const [shape, width, height] of [["tall", 720, 1558], ["wide", 1440, 900]] as const) {
      if (want(`view-${shape}`)) await save(`view-${shape}`, await sharp(await still({ width, height, what: "view", set: { Focus: 1, Travel: 62.6, Cockpit: 1, Land: 1, Port: 1 } })).removeAlpha().png().toBuffer(), 46);
      if (want(`rush-${shape}`)) await save(`rush-${shape}`, await sharp(await still({ width, height, what: "view", set: { Focus: 1, Travel: 46, Rush: 1, Land: 1 } })).removeAlpha().png().toBuffer(), 44);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
