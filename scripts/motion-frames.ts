/* Motion frames (PROMPT.md §6, motion-craft §6): plays one interaction or
   one scroll range on a virtual clock at 60 fps and keeps every frame, so
   motion is judged by looking, not by reading code.

     npm run motion-frames -- menu                  open, hold, close (Esc)
     npm run motion-frames -- drawer                livery drawer, /garage/
     npm run motion-frames -- hero                  home, scroll 0 → 1.5 viewports
     npm run motion-frames -- scroll --route /season/ --from 0 --to 1800
     npm run motion-frames -- nav --route /season/ --link /crew/
                                                    the visor wipe and the
                                                    page head's entrance
   nav: a /projects/<slug>/ link not on the page opens that card's drawer
   first; --back then goes back and keeps the frames of the return. The
   helmet morph (a view transition) does not survive the fake clock:
   Chrome aborts it after 4 s of held rendering, so this shows the
   navigation without it; seek its animations in real time instead.
   MOTION_DIR sets the output folder.
   Options: --route /path/   --viewport 1440x900 | phone   --px 12 (scroll
   pixels per frame)   --frames 60 (per phase)   --open 700 --close 450 (ms
   captured per phase).

   The clock: Playwright's fake clock drives requestAnimationFrame,
   performance.now and timers (GSAP, Lenis, R3F), advanced 1/60 s per
   frame. CSS transitions and Web Animations run on the document timeline,
   so that is stopped and each one is set to the same virtual time.

   Writes to .cache/motion/: <name>-sheet.png (every frame; red border on a
   pop), <name>-plot.png (change per frame; red bars are pops, the grey
   bands dead stretches) and <name>.json. It flags:
   - a pop: a frame that changes a lot between two still frames (a flash,
     a jump, an element that snaps instead of moving)
   - a dead stretch: 6 or more still frames (100 ms) inside a phase's
     motion, before the last change of that phase
   - a late start: no change in the first 100 ms after the trigger.
   Exits 1 when it flags anything. Runs out/ through scripts/lib/serve.ts;
   build first. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { CHROMIUM_ARGS, serve } from "./lib/serve";

const DIR = process.env.MOTION_DIR ?? join(".cache", "motion");
const FRAME = 1000 / 60;
const TILE_W = 192;
const COLS = 10;
/** A frame is still below this share of changed pixels. */
const STILL = 0.0015;
/** A pop moves at least this share of the frame… */
const POP = 0.02;
/** …and at least this many times its neighbours' change. */
const POP_RATIO = 6;
const DEAD_RUN = 6;

type Args = { kind: string; link: string; back: boolean; route: string; viewport: { width: number; height: number }; mobile: boolean; from: number; to: number; px: number; open: number; close: number };

function args(): Args {
  const argv = process.argv.slice(2);
  const flag = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const kind = argv.find((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--")) ?? "menu";
  if (!["menu", "drawer", "hero", "scroll", "nav"].includes(kind)) throw new Error(`unknown interaction "${kind}": menu, drawer, hero, scroll or nav`);
  const vp = flag("viewport") ?? "1440x900";
  const mobile = vp === "phone";
  const [width, height] = mobile ? [390, 844] : vp.split("x").map(Number);
  if (!width || !height) throw new Error(`bad --viewport "${vp}": WxH or phone`);
  const route = flag("route") ?? (kind === "drawer" ? "/garage/" : "/");
  const from = Number(flag("from") ?? 0);
  const to = Number(flag("to") ?? (kind === "hero" ? Math.round(height * 1.5) : height * 2));
  return { kind, link: flag("link") ?? "/crew/", back: argv.includes("--back"), route, viewport: { width, height }, mobile, from, to, px: Number(flag("px") ?? 12), open: Number(flag("open") ?? 700), close: Number(flag("close") ?? 450) };
}

/* Runs in the page each frame: set every CSS transition and Web Animation
   to the virtual time since it was first seen. The document timeline is
   stopped over CDP (playback rate 0), so nothing advances on real time
   while a screenshot is taken. A string, so tsx's name helpers stay out. */
const SYNC = `(() => {
  const now = performance.now();
  const seen = (window.__mfSeen ??= new WeakMap());
  for (const a of document.getAnimations()) {
    if (!seen.has(a)) seen.set(a, now);
    /* Scroll- and view-timeline animations follow the scroll position, not
       time: setting currentTime on them throws. */
    if (a.playState !== "idle" && a.timeline instanceof DocumentTimeline) a.currentTime = now - seen.get(a);
  }
})()`;

type Frame = { t: number; phase: string; png: Buffer; small: Buffer; change: number };

async function grab(page: Page) {
  await page.evaluate(SYNC);
  const png = await page.screenshot({ type: "png", animations: "allow", caret: "initial" });
  const small = await sharp(png).resize({ width: 240 }).greyscale().raw().toBuffer();
  return { png, small };
}

function changed(a: Buffer, b: Buffer) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 6) n++;
  return n / a.length;
}

/** Stops the clock a little ahead of the page's time: a pauseAt in the
    past (the clock kept running during the round trip, or a busy page
    answered late) throws, so it tries further ahead. */
async function pause(page: Page) {
  for (let ahead = 1000; ; ahead *= 2) {
    try {
      await page.clock.pauseAt(Math.max(Date.now(), await page.evaluate(() => Date.now())) + ahead);
      return;
    } catch (error) {
      if (ahead > 16_000 || !String(error).includes("past")) throw error;
    }
  }
}
async function settle(page: Page, ms: number) {
  await page.clock.resume();
  await page.waitForTimeout(ms);
  await pause(page);
}

async function capture(page: Page, a: Args) {
  const frames: Frame[] = [];
  let prev: Buffer | null = null;
  let t = 0;
  const shoot = async (phase: string, count: number, before?: (i: number) => Promise<void>) => {
    for (let i = 0; i < count; i++) {
      if (before) await before(i);
      await page.clock.runFor(FRAME);
      t += FRAME;
      const { png, small } = await grab(page);
      frames.push({ t, phase, png, small, change: prev ? changed(prev, small) : 0 });
      prev = small;
    }
  };
  const still = async (count: number) => shoot("hold", count);
  const click = (sel: string) => page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.click(), sel);
  const n = (ms: number) => Math.ceil(ms / FRAME);

  if (a.kind === "menu") {
    if (!(await page.$('button[aria-controls="menu"]'))) throw new Error("no menu button on this page");
    await still(4);
    await click('button[aria-controls="menu"]');
    await shoot("open", n(a.open));
    await still(4);
    await page.keyboard.press("Escape");
    await shoot("close", n(a.close));
  } else if (a.kind === "drawer") {
    const card = ".lcard:not([style*='display: none']) .lcard__btn";
    if (!(await page.$(card))) throw new Error("no livery card on this page");
    await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "center" }), card);
    await settle(page, 1200);
    await still(4);
    /* A synthetic click has detail 0, the keyboard path: it opens at once
       (a first pointer tap only turns the card to its diagram). */
    await click(card);
    await shoot("open", n(a.open));
    await still(4);
    await page.keyboard.press("Escape");
    await shoot("close", n(a.close));
  } else if (a.kind === "nav") {
    /* A route change: hover first, so the page is prefetched as it is
       for a visitor, then click and keep the frames through the arrival. */
    let link = `#app a[href="${a.link}"]`;
    /* A project page's link that lives in the livery drawer: open that
       project's drawer first (the helmet morph starts from its thumb). */
    const slug = /^\/projects\/([^/]+)\/$/.exec(a.link)?.[1];
    if (!(await page.$(link)) && slug && (await page.$(`.lcard[data-flip-id="${slug}"] .lcard__btn`))) {
      await page.evaluate((s) => document.querySelector(`.lcard[data-flip-id="${s}"]`)?.scrollIntoView({ block: "center" }), slug);
      await settle(page, 1200);
      await click(`.lcard[data-flip-id="${slug}"] .lcard__btn`);
      await settle(page, 1500);
      link = `.drawer a[href="${a.link}"]`;
    }
    if (!(await page.$(link))) throw new Error(`no link to ${a.link} on this page`);
    await page.evaluate((s) => document.querySelector(s)?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })), link);
    await settle(page, 1500);
    await still(4);
    await click(link);
    await shoot("open", n(a.open + 300));
    if (a.back) {
      await settle(page, 1500);
      await still(4);
      await page.evaluate(() => window.history.back());
      await shoot("back", n(a.open + 300));
    }
  } else {
    await page.evaluate((y) => window.scrollTo(0, y), a.from);
    await settle(page, 800);
    await still(4);
    const steps = Math.max(1, Math.ceil(Math.abs(a.to - a.from) / a.px));
    const dir = Math.sign(a.to - a.from) || 1;
    await shoot("scroll", steps, (i) => page.evaluate((y) => window.scrollTo(0, y), a.from + dir * Math.min(Math.abs(a.to - a.from), (i + 1) * a.px)).then(() => undefined));
    await shoot("settle", n(500));
  }
  return frames;
}

type Flag = { kind: "pop" | "dead" | "late"; phase: string; from: number; to: number; note: string };

function analyse(frames: Frame[], scroll: boolean) {
  const flags: Flag[] = [];
  const c = frames.map((f) => f.change);
  for (let i = 1; i < frames.length - 1; i++) {
    const around = Math.max(c[i - 1], c[i + 1]);
    if (c[i] >= POP && c[i] >= POP_RATIO * Math.max(around, STILL)) flags.push({ kind: "pop", phase: frames[i].phase, from: i, to: i, note: `${(c[i] * 100).toFixed(1)}% of the frame changes at ${Math.round(frames[i].t)} ms, ${(around * 100).toFixed(2)}% around it` });
  }
  /* Per phase: response time, and still runs inside the motion. */
  const phases = [...new Set(frames.map((f) => f.phase))].filter((p) => p !== "hold");
  for (const phase of phases) {
    const idx = frames.map((f, i) => (f.phase === phase ? i : -1)).filter((i) => i >= 0);
    const moving = idx.filter((i) => c[i] >= STILL);
    if (!moving.length) {
      flags.push({ kind: "dead", phase, from: idx[0], to: idx[idx.length - 1], note: "nothing moves in this phase" });
      continue;
    }
    if (!scroll && moving[0] - idx[0] >= DEAD_RUN) flags.push({ kind: "late", phase, from: idx[0], to: moving[0], note: `first change ${Math.round((moving[0] - idx[0] + 1) * FRAME)} ms after the trigger` });
    let run = 0;
    for (let i = moving[0]; i <= moving[moving.length - 1]; i++) {
      if (c[i] < STILL) run++;
      else {
        if (run >= DEAD_RUN) flags.push({ kind: "dead", phase, from: i - run, to: i - 1, note: `${run} still frames (${Math.round(run * FRAME)} ms) mid-motion` });
        run = 0;
      }
    }
  }
  return flags;
}

async function sheet(frames: Frame[], flags: Flag[], file: string) {
  const first = await sharp(frames[0].png).metadata();
  const tileH = Math.round((TILE_W * (first.height ?? 900)) / (first.width ?? 1440));
  const popped = new Set(flags.filter((f) => f.kind === "pop").map((f) => f.from));
  const tiles = await Promise.all(
    frames.map(async (f, i) => {
      const label = Buffer.from(
        `<svg width="${TILE_W - 4}" height="18" xmlns="http://www.w3.org/2000/svg"><rect width="${TILE_W - 4}" height="18" fill="#000" fill-opacity="0.7"/><text x="4" y="13" font-family="sans-serif" font-size="11" fill="#fff">#${i} ${Math.round(f.t)}ms ${f.phase} ${(f.change * 100).toFixed(2)}%</text></svg>`,
      );
      const img = await sharp(f.png).resize({ width: TILE_W - 4, height: tileH - 4, fit: "fill" }).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer();
      return sharp({ create: { width: TILE_W, height: tileH, channels: 3, background: popped.has(i) ? "#E8112D" : "#333333" } })
        .composite([{ input: img, left: 2, top: 2 }])
        .png()
        .toBuffer();
    }),
  );
  const rows = Math.ceil(tiles.length / COLS);
  await sharp({ create: { width: COLS * TILE_W, height: rows * tileH, channels: 3, background: "#222222" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % COLS) * TILE_W, top: Math.floor(i / COLS) * tileH })))
    .png()
    .toFile(file);
}

async function plot(frames: Frame[], flags: Flag[], file: string) {
  const W = Math.max(640, frames.length * 8 + 60);
  const H = 260;
  const top = Math.max(0.01, ...frames.map((f) => f.change));
  const bw = (W - 60) / frames.length;
  const x = (i: number) => 50 + i * bw;
  const y = (v: number) => H - 30 - (v / top) * (H - 60);
  const pops = new Set(flags.filter((f) => f.kind === "pop").map((f) => f.from));
  const bands = flags
    .filter((f) => f.kind !== "pop")
    .map((f) => `<rect x="${x(f.from)}" y="20" width="${(f.to - f.from + 1) * bw}" height="${H - 50}" fill="#888" fill-opacity="0.25"/>`)
    .join("");
  const phases = frames
    .map((f, i) => (i === 0 || frames[i - 1].phase !== f.phase ? `<line x1="${x(i)}" x2="${x(i)}" y1="16" y2="${H - 30}" stroke="#666" stroke-dasharray="3 3"/><text x="${x(i) + 3}" y="14" font-size="11" fill="#ccc" font-family="sans-serif">${f.phase}</text>` : ""))
    .join("");
  const bars = frames.map((f, i) => `<rect x="${x(i) + 0.5}" y="${y(f.change)}" width="${Math.max(1, bw - 1)}" height="${H - 30 - y(f.change)}" fill="${pops.has(i) ? "#E8112D" : "#F5F5F4"}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#0F0F10"/>${bands}${phases}${bars}
    <line x1="50" x2="${W - 10}" y1="${y(STILL)}" y2="${y(STILL)}" stroke="#E8112D" stroke-opacity="0.5"/>
    <text x="4" y="${y(top) + 4}" font-size="11" fill="#ccc" font-family="sans-serif">${(top * 100).toFixed(1)}%</text>
    <text x="4" y="${H - 26}" font-size="11" fill="#ccc" font-family="sans-serif">0</text>
    <text x="50" y="${H - 10}" font-size="11" fill="#ccc" font-family="sans-serif">change per frame at 60 fps, ${frames.length} frames (${Math.round(frames.length * FRAME)} ms); red line: still threshold</text></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(file);
}

async function main() {
  const a = args();
  mkdirSync(DIR, { recursive: true });
  const { base, close } = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  try {
    const context = await browser.newContext({ viewport: a.viewport, deviceScaleFactor: 1, isMobile: a.mobile, hasTouch: a.mobile });
    await context.clock.install();
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
    await page.goto(base + a.route, { waitUntil: "load" });
    await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 }).catch(() => errors.push("the loader never finished"));
    await page.waitForTimeout(1500);
    await pause(page);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });

    const frames = await capture(page, a);
    await context.close();
    const flags = analyse(frames, a.kind === "hero" || a.kind === "scroll");
    const name = `${a.kind}${a.kind === "nav" ? `-to-${a.link.replaceAll("/", " ").trim().replaceAll(" ", "_")}${a.back ? "-back" : ""}` : ""}-${a.route === "/" ? "home" : a.route.replaceAll("/", " ").trim().replaceAll(" ", "_")}-${a.mobile ? "phone" : `${a.viewport.width}x${a.viewport.height}`}`;
    await sheet(frames, flags, join(DIR, `${name}-sheet.png`));
    await plot(frames, flags, join(DIR, `${name}-plot.png`));
    writeFileSync(
      join(DIR, `${name}.json`),
      `${JSON.stringify({ ...a, frames: frames.map((f) => ({ t: Math.round(f.t), phase: f.phase, change: Number(f.change.toFixed(5)) })), flags, errors }, null, 2)}\n`,
    );
    console.log(`motion-frames: ${a.kind} on ${a.route} at ${a.mobile ? "390x844 (phone)" : `${a.viewport.width}x${a.viewport.height}`}, ${frames.length} frames`);
    for (const phase of [...new Set(frames.map((f) => f.phase))].filter((p) => p !== "hold")) {
      const idx = frames.map((f, i) => (f.phase === phase ? i : -1)).filter((i) => i >= 0);
      const moving = idx.filter((i) => frames[i].change >= STILL);
      const span = moving.length ? `${Math.round((moving[0] - idx[0] + 1) * FRAME)}–${Math.round((moving[moving.length - 1] - idx[0] + 1) * FRAME)} ms` : "no motion";
      console.log(`  ${phase.padEnd(7)} moves ${span}, ${moving.length}/${idx.length} frames change`);
    }
    for (const f of flags) console.log(`  ${f.kind.toUpperCase().padEnd(5)} ${f.phase}: frames ${f.from}–${f.to}, ${f.note}`);
    for (const e of errors) console.log(`  page error: ${e}`);
    console.log(`  ${flags.length ? `${flags.length} flags` : "no pops, dead stretches or late starts"}. Sheet and plot in ${DIR}/${name}-*.png`);
    process.exitCode = flags.length || errors.length ? 1 : 0;
  } finally {
    await browser.close();
    close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
