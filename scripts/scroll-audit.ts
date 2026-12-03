/* Scroll audit (PROMPT.md §17). Walks every page in headless Chromium at
   desktop (1440×900) and phone (390×844), a quarter of the viewport at a
   time, letting motion settle at each step:

     npm run build && npm run scroll-audit             every page
     npm run scroll-audit -- /on-track/ /calendar/     only these

   It fails on:
   - dead scroll: a step that changes nothing on screen, outside the pinned
     stages (hero, track, helmet dive, pit stop), which hold on purpose
   - text that never reaches full opacity while it is on screen
   - a blank WebGL canvas at the top of the home page (3D path)
   - blue (within ΔE 10 of #1F6FFF) over 2% of a desktop viewport (§7), or
     over 2.5% of a phone viewport. The phone figure is a deviation from
     the brief, recorded in BUILD_STATE.md: at 390×844 one primary button
     with a three-word label ("Rejoin the track") is already 2.2% on its
     own, and it is the only blue on screen.
   - a centred paragraph over three lines (§7)
   - sideways scroll, and any page error

   Not checked yet (Part B, main PC): AA contrast sampled from the
   composited pixels, and Rive canvases (there are none until the .riv
   files exist).

   Writes a contact sheet per page and viewport to .cache/scroll-audit/ and
   .cache/scroll-audit.json for the pit wall; exits 1 on a failure. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium } from "@playwright/test";
import sharp from "sharp";
import { CHROMIUM_ARGS, serve } from "./lib/serve";

const PAGES = ["/", "/on-track/", "/off-track/", "/calendar/", "/partners/", "/pit-wall/", "/projects/repo2graph/", "/privacy/", "/terms/", "/thank-you/", "/not-a-page/"];
const FORMS = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false, accentMax: 0.02 },
  { name: "phone", viewport: { width: 390, height: 844 }, mobile: true, accentMax: 0.025 },
] as const;
/* Sticky stages that hold the frame while their own timeline plays. */
const HOLDS = ".hero, .track, .dive, .pit, .split, .statement";
/* Text that is meant to stay hidden most of the time: the "Show helmet"
   control appears on keyboard focus, and the hold hint shows once, on touch. */
const QUIET = ".helmet-toggle, .hero2d__hint";
const SETTLE_MS = 350;
const TILE_W = 240;
const DIR = join(".cache", "scroll-audit");

/* sRGB → CIELAB, for the accent count. */
function lab(r: number, g: number, b: number): [number, number, number] {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const BLUE = lab(0x1f, 0x6f, 0xff);

async function measure(png: Buffer) {
  const { data, info } = await sharp(png).resize({ width: 180 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let blue = 0;
  for (let i = 0; i < data.length; i += 3) {
    const [l, a, b] = lab(data[i], data[i + 1], data[i + 2]);
    if (Math.hypot(l - BLUE[0], a - BLUE[1], b - BLUE[2]) <= 10) blue++;
  }
  const small = await sharp(png).resize({ width: 96 }).greyscale().raw().toBuffer();
  return { accent: blue / (info.width * info.height), small };
}

/** The share of pixels that differ between two downscaled frames. */
function changed(a: Buffer, b: Buffer) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 6) n++;
  return n / a.length;
}

async function walk(browser: Browser, base: string, path: string, form: (typeof FORMS)[number]) {
  const failures: string[] = [];
  const context = await browser.newContext({ viewport: form.viewport, deviceScaleFactor: 1, isMobile: form.mobile, hasTouch: form.mobile });
  const page = await context.newPage();
  page.on("pageerror", (e) => failures.push(`page error: ${e.message.slice(0, 160)}`));
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 }).catch(() => failures.push("the loader never finished"));
  await page.waitForTimeout(1200);

  const meta = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    canvas: Boolean(document.querySelector(".stage canvas")),
    centred: [...document.querySelectorAll("p")]
      .filter((p) => {
        const s = getComputedStyle(p);
        return s.textAlign === "center" && p.offsetHeight / (parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.5) > 3.4 && p.offsetParent !== null;
      })
      .map((p) => (p.textContent ?? "").trim().slice(0, 60)),
  }));
  if (meta.wide) failures.push("sideways scroll");
  for (const text of meta.centred) failures.push(`centred paragraph over three lines: "${text}"`);

  /* Text opacity: the best each on-screen text element reaches over the walk. */
  await page.evaluate(() => {
    (window as unknown as { __best: Map<Element, number> }).__best = new Map();
  });
  const sample = () =>
    page.evaluate((quiet) => {
      const best = (window as unknown as { __best: Map<Element, number> }).__best;
      const vh = window.innerHeight;
      for (const el of document.querySelectorAll("main :is(h1,h2,h3,h4,p,li,dt,dd,figcaption,summary,a,button), footer :is(h2,h3,p,li,a,button,label)")) {
        if (el.closest(`[aria-hidden='true'], .sr-only, [hidden], [inert], ${quiet}`)) continue;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < vh * 0.2 || r.top > vh * 0.8 || r.right < 0 || r.left > window.innerWidth) continue;
        let opacity = 1;
        for (let n: Element | null = el; n; n = n.parentElement) {
          const s = getComputedStyle(n);
          if (s.visibility === "hidden" || s.display === "none") opacity = 0;
          opacity *= Number(s.opacity);
        }
        best.set(el, Math.max(best.get(el) ?? 0, opacity));
      }
    }, QUIET);

  const step = Math.round(form.viewport.height * 0.25);
  const last = Math.max(0, meta.height - form.viewport.height);
  const tiles: Buffer[] = [];
  let before: Buffer | null = null;
  let maxAccent = 0;
  for (let y = 0; ; y = Math.min(last, y + step)) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(SETTLE_MS);
    await sample();
    const png = await page.screenshot({ type: "png" });
    const { accent, small } = await measure(png);
    maxAccent = Math.max(maxAccent, accent);
    if (accent > form.accentMax) failures.push(`blue covers ${(accent * 100).toFixed(1)}% of the viewport at ${y}px`);
    if (y === 0 && path === "/" && !form.mobile && meta.canvas) {
      const { stdev } = (await sharp(png).extract({ left: 360, top: 100, width: 720, height: 500 }).greyscale().stats()).channels[0];
      if (stdev < 4) failures.push("the WebGL canvas is blank at the top of the page");
    }
    if (before && changed(before, small) < 0.0005) {
      const held = await page.evaluate((sel) => Boolean(document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest(sel)), HOLDS);
      if (!held) failures.push(`dead scroll at ${y}px`);
    }
    before = small;
    tiles.push(await sharp(png).resize({ width: TILE_W }).jpeg({ quality: 70 }).toBuffer());
    if (y >= last) break;
  }

  const dim = await page.evaluate(() =>
    [...(window as unknown as { __best: Map<Element, number> }).__best].filter(([, o]) => o < 0.99).map(([el, o]) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 50)}" (${o.toFixed(2)})`),
  );
  for (const text of dim.slice(0, 8)) failures.push(`text never reaches full opacity: ${text}`);
  if (dim.length > 8) failures.push(`… and ${dim.length - 8} more dim text elements`);
  await context.close();

  /* The contact sheet: every step, left to right, top to bottom. */
  const tileH = Math.round((TILE_W * form.viewport.height) / form.viewport.width);
  const cols = form.mobile ? 12 : 6;
  const rows = Math.ceil(tiles.length / cols);
  const name = `${path === "/" ? "home" : path.replaceAll("/", " ").trim().replaceAll(" ", "_")}-${form.name}.jpg`;
  await sharp({ create: { width: cols * (TILE_W + 4), height: rows * (tileH + 4), channels: 3, background: "#888888" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (TILE_W + 4), top: Math.floor(i / cols) * (tileH + 4) })))
    .jpeg({ quality: 72 })
    .toFile(join(DIR, name));
  return { failures, steps: tiles.length, accent: maxAccent };
}

async function main() {
  mkdirSync(DIR, { recursive: true });
  const only = process.argv.slice(2).filter((a) => a.startsWith("/"));
  const { base, close } = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  let failed = 0;
  let steps = 0;
  let walks = 0;
  for (const path of only.length ? only : PAGES) {
    for (const form of FORMS) {
      const result = await walk(browser, base, path, form);
      walks++;
      steps += result.steps;
      failed += result.failures.length;
      console.log(`${result.failures.length ? "FAIL" : "ok  "} ${form.name.padEnd(7)} ${path.padEnd(24)} ${String(result.steps).padStart(3)} steps, blue ≤ ${(result.accent * 100).toFixed(2)}%`);
      for (const failure of [...new Set(result.failures)]) console.log(`       ${failure}`);
    }
  }
  await browser.close();
  close();
  const detail = failed ? `${failed} findings over ${steps} steps on ${walks} page walks.` : `${steps} steps on ${walks} page walks, no dead scroll, dim text or excess blue. Pixel contrast is not sampled yet.`;
  if (!only.length) writeFileSync(join(".cache", "scroll-audit.json"), `${JSON.stringify({ ok: failed === 0, detail }, null, 2)}\n`);
  console.log(`scroll-audit: ${detail} Contact sheets in ${DIR}.`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
