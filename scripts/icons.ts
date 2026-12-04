/* Draws the S78 favicon set and the default social card (PROMPT.md §6):

     npm run build && npx tsx scripts/icons.ts

   The S78 mark is set in Titillium Web 900, the site's display face, so it
   is rendered in headless Chromium with the font files from the build in
   out/ (next/font downloads them at build time; they are not in the repo).
   The filenames are the ones the old set used, so nothing that links to
   them changes.

   public/og.png here is the typeset default card. The brief's final social
   images are renders of the #78 helmet, one per page, made on the main PC
   in Part B. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const GRAPHITE = "#0e1116";
const OFFWHITE = "#f2f4f7";
const BLUE = "#1f6fff";
const CHUNKS = join("out", "_next", "static", "chunks");

function fontFaces() {
  if (!existsSync(CHUNKS))
    throw new Error("icons: out/ is missing; run the build first");
  const css = readdirSync(CHUNKS)
    .filter((f) => f.endsWith(".css"))
    .map((f) => readFileSync(join(CHUNKS, f), "utf8"))
    .join("\n");
  const faces = [...css.matchAll(/@font-face\{[^}]*\}/g)]
    .map((m) => m[0])
    .filter((face) => /url\(/.test(face));
  /* Inline every font as a data: URL so the page needs no server. */
  return faces
    .map((face) =>
      face.replace(
        /url\(\.\.\/media\/([^)]+)\)/g,
        (_, file: string) =>
          `url(data:font/woff2;base64,${readFileSync(join("out", "_next", "static", "media", file)).toString("base64")})`,
      ),
    )
    .join("\n");
}

const icon = (
  size: number,
) => `<!doctype html><meta charset="utf-8"><style>${fontFaces()}
html,body{margin:0;width:${size}px;height:${size}px;background:${GRAPHITE}}
body{display:grid;place-content:center;justify-items:center;gap:${size * 0.05}px}
b{font:900 ${size * 0.4}px/0.8 "Titillium Web";letter-spacing:-0.02em;color:${OFFWHITE}}
i{width:${size * 0.58}px;height:${Math.max(2, size * 0.06)}px;background:${BLUE}}
</style><b>S78</b><i></i>`;

const card = `<!doctype html><meta charset="utf-8"><style>${fontFaces()}
html,body{margin:0;width:1200px;height:630px;background:${GRAPHITE};color:${OFFWHITE}}
body{box-sizing:border-box;display:grid;grid-template-rows:auto 1fr auto;padding:64px 72px}
.mark{font:900 40px/1 "Titillium Web";letter-spacing:-0.02em}
h1{align-self:end;margin:0;font:900 116px/0.88 "Titillium Web";letter-spacing:-0.02em;text-transform:uppercase}
p{display:flex;align-items:center;gap:20px;margin:28px 0 0;font:500 34px/1.2 mona;color:#aab1bd}
p::before{content:"";width:72px;height:8px;background:${BLUE}}
</style><div class="mark">S78</div><h1>Srinivasan<br>Vijayaraghavan</h1><p>Site Reliability &amp; AI Engineer</p>`;

/* An .ico that carries PNGs, which every current browser reads. */
function ico(images: { size: number; png: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

async function main() {
  const browser = await chromium.launch();
  const shoot = async (html: string, width: number, height: number) => {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: "png" });
    await page.close();
    return png;
  };
  const sizes = {
    16: "",
    32: "favicon-32.png",
    48: "",
    180: "apple-touch-icon.png",
    192: "icon-192.png",
    512: "icon-512.png",
  };
  const pngs = new Map<number, Buffer>();
  for (const [size, file] of Object.entries(sizes)) {
    const png = await shoot(icon(Number(size)), Number(size), Number(size));
    pngs.set(Number(size), png);
    if (file) writeFileSync(join("public", file), png);
  }
  writeFileSync(
    join("public", "favicon.ico"),
    ico([16, 32, 48].map((size) => ({ size, png: pngs.get(size)! }))),
  );
  writeFileSync(join("public", "og.png"), await shoot(card, 1200, 630));
  await browser.close();
  console.log(
    "icons: favicon.ico, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og.png",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
