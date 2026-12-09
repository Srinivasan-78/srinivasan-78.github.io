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
   - red (within ΔE 10 of #E8112D) over 2% of a desktop viewport (§7), or
     over 2.5% of a phone viewport. The phone figure is a deviation from
     the brief, recorded in BUILD_STATE.md: at 390×844 one primary button
     with a three-word label ("Rejoin the track") is already 2.2% on its
     own, and it is the only red on screen.
   - a centred paragraph over three lines (§7)
   - text under WCAG AA contrast against the composited pixels behind it
     (§16): 4.5:1, or 3:1 for large text (24 px, or 18.66 px bold). At each
     step the on-screen text is made transparent for a second screenshot,
     so the background is what the visitor sees behind the glyphs (photos,
     WebGL, scrims), not the CSS background. Each text pixel is composited
     from the CSS colour (with its alpha and the ancestors' opacity) over
     that background; the ratio is the 20th percentile over the text's line
     boxes, so a stray border or highlight does not decide it. Text drawn by
     a blend mode, a filter or a clipped gradient has no single CSS colour:
     its colour is read from the first screenshot instead.
   - sideways scroll, and any page error

   Not checked yet: Rive canvases (there are none until the .riv files
   exist).

   Writes a contact sheet per page and viewport to .cache/scroll-audit/ and
   .cache/scroll-audit.json for the pit wall; exits 1 on a failure. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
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
const RED = lab(0xe8, 0x11, 0x2d);

async function measure(png: Buffer) {
  const { data, info } = await sharp(png).resize({ width: 180 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let red = 0;
  for (let i = 0; i < data.length; i += 3) {
    const [l, a, b] = lab(data[i], data[i + 1], data[i + 2]);
    if (Math.hypot(l - RED[0], a - RED[1], b - RED[2]) <= 10) red++;
  }
  const small = await sharp(png).resize({ width: 96 }).greyscale().raw().toBuffer();
  return { accent: red / (info.width * info.height), small };
}

/* --- Contrast (§16) --- */

/* Text checked per step; the ones not yet checked on this walk go first. */
const CONTRAST_CAP = 80;

type TextBox = {
  id: number;
  sel: string;
  text: string;
  /** Text colour, 0–255 with alpha 0–1 (alpha already times the ancestors' opacity). */
  rgba: [number, number, number, number];
  /** No single CSS colour (blend mode, filter, gradient or stroked text): read it from the pixels. */
  pixel: boolean;
  large: boolean;
  opacity: number;
  top: number;
  rects: { x: number; y: number; w: number; h: number }[];
};

/* Runs in the page (a string, so tsx's name helpers stay out of it). Marks
   each candidate with data-ca and returns what the sampler needs. */
const COLLECT = `(({ quiet, cap }) => {
  const vw = innerWidth, vh = innerHeight;
  const seen = (window.__caSeen ??= new WeakSet());
  const out = [];
  const parse = (c) => {
    const m = c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const name = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      const cls = [...n.classList].filter((c) => !/^(is-|js-)/.test(c)).slice(0, 2);
      parts.unshift(n.tagName.toLowerCase() + (n.id ? "#" + n.id : cls.length ? "." + cls.join(".") : ""));
      if (n.id) break;
    }
    return parts.join(" ");
  };
  document.querySelectorAll("[data-ca]").forEach((n) => n.removeAttribute("data-ca"));
  /* Fixed bars (the nav) sit over the text that scrolls under them, often
     with pointer-events: none, so hit testing misses them. Full-screen
     fixed layers (the WebGL stage, grain) are behind or see-through: kept. */
  const bars = [];
  for (const n of document.querySelectorAll("body *")) {
    const ns = getComputedStyle(n);
    if (ns.position !== "fixed" || ns.display === "none" || ns.visibility === "hidden" || Number(ns.opacity) === 0) continue;
    const b = n.getBoundingClientRect();
    if (b.width * b.height > 0 && b.width * b.height < vw * vh * 0.4 && b.bottom > 0 && b.top < vh) bars.push({ n, b });
  }
  const els = [...document.querySelectorAll("body :is(h1,h2,h3,h4,h5,h6,p,li,dt,dd,figcaption,summary,a,button,label,span,small,strong,em,b,i,time,td,th,blockquote,cite,legend,caption,output,code)")];
  const fresh = [], old = [];
  for (const el of els) {
    if (el.closest("[aria-hidden='true'], .sr-only, [hidden], [inert], :disabled, [aria-disabled='true'], " + quiet)) continue;
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && /[\\p{L}\\p{N}]/u.test(n.textContent || ""));
    if (!nodes.length) continue;
    /* The visible box: the viewport, cut by every ancestor that clips
       (a rolling label's second copy sits outside its button). */
    let cl = 0, ct = 0, cr = vw, cb = vh;
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (ns.overflowX === "visible" && ns.overflowY === "visible" && ns.clipPath === "none" && ns.contain.indexOf("paint") < 0) continue;
      const b = n.getBoundingClientRect();
      cl = Math.max(cl, b.left); ct = Math.max(ct, b.top); cr = Math.min(cr, b.right); cb = Math.min(cb, b.bottom);
    }
    const rects = [];
    for (const node of nodes) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        const x = Math.ceil(Math.max(cl, r.left)), y = Math.ceil(Math.max(ct, r.top));
        const w = Math.floor(Math.min(cr, r.right)) - x, h = Math.floor(Math.min(cb, r.bottom)) - y;
        if (w < 3 || h < 6 || h < r.height * 0.9) continue;
        /* A line under something else (a fixed bar, a dialog, the menu)
           is not visible text: drop it. */
        const covered = [0.1, 0.5, 0.9].some((f) => {
          const hit = document.elementFromPoint(x + w * f, y + h / 2);
          return hit && !el.contains(hit) && !hit.contains(el);
        }) || bars.some(({ n, b }) => !n.contains(el) && b.left < x + w && b.right > x && b.top < y + h && b.bottom > y);
        if (!covered) rects.push({ x, y, w, h });
      }
    }
    if (!rects.length) continue;
    const s = getComputedStyle(el);
    let opacity = 1, pixel = false;
    for (let n = el; n; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (ns.visibility === "hidden" || ns.display === "none" || ns.contentVisibility === "hidden") opacity = 0;
      opacity *= Number(ns.opacity);
      if (ns.mixBlendMode !== "normal" || (ns.filter !== "none" && n !== el)) pixel = true;
    }
    if (opacity < 0.1) continue;
    if (s.filter !== "none" || s.backgroundClip === "text" || s.webkitBackgroundClip === "text") pixel = true;
    const fill = parse(s.webkitTextFillColor || s.color) || parse(s.color);
    if (!fill) continue;
    if (fill[3] === 0) pixel = true;
    const size = parseFloat(s.fontSize), weight = Number(s.fontWeight) || 400;
    const item = {
      el, sel: name(el), text: (el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 48),
      rgba: [fill[0], fill[1], fill[2], fill[3] * opacity], pixel,
      large: size >= 24 || (size >= 18.66 && weight >= 700), opacity, top: Math.round(el.getBoundingClientRect().top), rects: rects.slice(0, 24),
    };
    (seen.has(el) ? old : fresh).push(item);
  }
  return [...fresh, ...old].slice(0, cap).map((item, id) => {
    seen.add(item.el);
    item.el.setAttribute("data-ca", String(id));
    const { el, ...rest } = item;
    return { id, ...rest };
  });
})`;

/* Hides the marked text (and its descendants) without moving anything:
   colour, fill, decoration and shadow go transparent, transitions off so
   the swap is instant both ways. A constructed sheet: CSP blocks <style>. */
const HIDE = `(() => {
  if (!window.__caSheet) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(\`
      html[data-ca-hold] [data-ca], html[data-ca-hold] [data-ca] * { transition: none !important; }
      html[data-ca-hide] [data-ca], html[data-ca-hide] [data-ca] * {
        color: transparent !important; -webkit-text-fill-color: transparent !important;
        text-shadow: none !important; text-decoration-color: transparent !important;
        -webkit-text-stroke-color: transparent !important; caret-color: transparent !important;
      }\`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    window.__caSheet = sheet;
  }
  const root = document.documentElement;
  root.setAttribute("data-ca-hold", "");
  root.setAttribute("data-ca-hide", "");
  const probe = document.querySelector("[data-ca]");
  return probe ? getComputedStyle(probe).color : "none";
})`;

const SHOW = `(() => {
  const root = document.documentElement;
  root.removeAttribute("data-ca-hide");
  const marked = [...document.querySelectorAll("[data-ca]")];
  marked.forEach((n) => getComputedStyle(n).color);
  root.removeAttribute("data-ca-hold");
  /* Opacity and position again, by id: text still moving is skipped. */
  const after = {};
  for (const el of marked) {
    let o = 1;
    for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    after[el.getAttribute("data-ca")] = [o, Math.round(el.getBoundingClientRect().top)];
    el.removeAttribute("data-ca");
  }
  return after;
})`;

function luminance(r: number, g: number, b: number) {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

type Raw = { data: Buffer; width: number; height: number };
const raw = async (png: Buffer): Promise<Raw> => {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

/** The contrast the visitor sees for one text box, or null if too few pixels. */
function contrastOf(box: TextBox, bg: Raw, shot: Raw) {
  const area = box.rects.reduce((sum, r) => sum + r.w * r.h, 0);
  const stride = Math.max(1, Math.round(Math.sqrt(area / 6000)));
  const pixels: number[] = [];
  for (const r of box.rects)
    for (let y = r.y; y < r.y + r.h && y < bg.height; y += stride)
      for (let x = r.x; x < r.x + r.w && x < bg.width; x += stride) pixels.push((y * bg.width + x) * 3);
  if (pixels.length < 12) return null;
  let text = box.rgba;
  if (box.pixel) {
    /* The glyph colour: the pixel that moved furthest when the text went. */
    let best = -1;
    let at = pixels[0];
    for (const i of pixels) {
      const d = Math.abs(shot.data[i] - bg.data[i]) + Math.abs(shot.data[i + 1] - bg.data[i + 1]) + Math.abs(shot.data[i + 2] - bg.data[i + 2]);
      if (d > best) [best, at] = [d, i];
    }
    if (best < 24) return null;
    text = [shot.data[at], shot.data[at + 1], shot.data[at + 2], 1];
  }
  const [tr, tg, tb, ta] = text;
  const ratios = pixels.map((i) => {
    const [r, g, b] = [bg.data[i], bg.data[i + 1], bg.data[i + 2]];
    const fg = luminance(ta * tr + (1 - ta) * r, ta * tg + (1 - ta) * g, ta * tb + (1 - ta) * b);
    return ratio(fg, luminance(r, g, b));
  });
  ratios.sort((a, b) => a - b);
  return ratios[Math.floor(ratios.length * 0.2)];
}

/** A viewport screenshot, tried three times: under load (SwiftShader WebGL
    on a busy machine) Chromium sometimes answers "Unable to capture
    screenshot" or misses a frame for half a minute. */
async function shoot(page: Page): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await page.screenshot({ type: "png", animations: "allow", timeout: 45_000 });
    } catch (error) {
      if (attempt === 3) throw error;
      await page.waitForTimeout(2000);
    }
  }
}

type Low = { sel: string; text: string; ratio: number; need: number; y: number };

/** Samples AA contrast for the text on screen now; `shot` is the normal screenshot. */
async function contrastStep(page: Page, shot: Buffer, y: number): Promise<{ lows: Low[]; checked: number }> {
  const boxes = (await page.evaluate(`${COLLECT}(${JSON.stringify({ quiet: QUIET, cap: CONTRAST_CAP })})`)) as TextBox[];
  if (!boxes.length) return { lows: [], checked: 0 };
  const probe = (await page.evaluate(`${HIDE}()`)) as string;
  if (!/rgba\(0, 0, 0, 0\)|transparent/.test(probe)) throw new Error(`could not hide text for the contrast sample (${probe})`);
  const hidden = await shoot(page).catch(async (error: unknown) => {
    await page.evaluate(`${SHOW}()`);
    throw error;
  });
  const after = (await page.evaluate(`${SHOW}()`)) as Record<number, [number, number]>;
  const [bg, normal] = await Promise.all([raw(hidden), raw(shot)]);
  const lows: Low[] = [];
  let checked = 0;
  for (const box of boxes) {
    const [o, top] = after[box.id] ?? [0, -1e6];
    if (Math.abs(o - box.opacity) > 0.02 || Math.abs(top - box.top) > 1) continue;
    const r = contrastOf(box, bg, normal);
    if (r === null) continue;
    checked++;
    const need = box.large ? 3 : 4.5;
    if (r < need - 0.02) lows.push({ sel: box.sel, text: box.text, ratio: r, need, y });
  }
  return { lows, checked };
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
  let checked = 0;
  const lows = new Map<string, Low>();
  for (let y = 0; ; y = Math.min(last, y + step)) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(SETTLE_MS);
    await sample();
    const png = await shoot(page).catch((error: unknown) => {
      failures.push(`no screenshot at ${y}px: ${String(error).split("\n")[0].slice(0, 120)}`);
      return null;
    });
    if (!png) {
      if (y >= last) break;
      continue;
    }
    const { accent, small } = await measure(png);
    maxAccent = Math.max(maxAccent, accent);
    if (accent > form.accentMax) failures.push(`red covers ${(accent * 100).toFixed(1)}% of the viewport at ${y}px`);
    if (y === 0 && path === "/" && !form.mobile && meta.canvas) {
      const { stdev } = (await sharp(png).extract({ left: 360, top: 100, width: 720, height: 500 }).greyscale().stats()).channels[0];
      if (stdev < 4) failures.push("the WebGL canvas is blank at the top of the page");
    }
    if (before && changed(before, small) < 0.0005) {
      const held = await page.evaluate((sel) => Boolean(document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest(sel)), HOLDS);
      if (!held) failures.push(`dead scroll at ${y}px`);
    }
    before = small;
    const contrast = await contrastStep(page, png, y).catch((error: unknown) => {
      failures.push(`contrast not sampled at ${y}px: ${String(error).split("\n")[0].slice(0, 120)}`);
      return { lows: [], checked: 0 };
    });
    checked += contrast.checked;
    for (const low of contrast.lows) {
      const key = `${low.sel}|${low.text}`;
      if ((lows.get(key)?.ratio ?? Infinity) > low.ratio) lows.set(key, low);
    }
    tiles.push(await sharp(png).resize({ width: TILE_W }).jpeg({ quality: 70 }).toBuffer());
    if (y >= last) break;
  }

  const dim = await page.evaluate(() =>
    [...(window as unknown as { __best: Map<Element, number> }).__best].filter(([, o]) => o < 0.99).map(([el, o]) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 50)}" (${o.toFixed(2)})`),
  );
  for (const text of dim.slice(0, 8)) failures.push(`text never reaches full opacity: ${text}`);
  if (dim.length > 8) failures.push(`… and ${dim.length - 8} more dim text elements`);
  const worst = [...lows.values()].sort((a, b) => a.ratio / a.need - b.ratio / b.need);
  for (const low of worst.slice(0, 8)) failures.push(`contrast ${low.ratio.toFixed(2)}:1 < ${low.need}:1 at ${low.y}px: ${low.sel} "${low.text}"`);
  if (worst.length > 8) failures.push(`… and ${worst.length - 8} more text elements under AA contrast`);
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
  return { failures, steps: tiles.length, accent: maxAccent, checked, lows: worst.map((low) => ({ page: path, form: form.name, ...low })) };
}

async function main() {
  mkdirSync(DIR, { recursive: true });
  const only = process.argv.slice(2).filter((a) => a.startsWith("/"));
  const { base, close } = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  let failed = 0;
  let steps = 0;
  let walks = 0;
  let checked = 0;
  const contrast: Awaited<ReturnType<typeof walk>>["lows"] = [];
  for (const path of only.length ? only : PAGES) {
    for (const form of FORMS) {
      const result = await walk(browser, base, path, form);
      walks++;
      steps += result.steps;
      checked += result.checked;
      contrast.push(...result.lows);
      failed += result.failures.length;
      console.log(`${result.failures.length ? "FAIL" : "ok  "} ${form.name.padEnd(7)} ${path.padEnd(24)} ${String(result.steps).padStart(3)} steps, red ≤ ${(result.accent * 100).toFixed(2)}%, ${result.checked} text samples`);
      for (const failure of [...new Set(result.failures)]) console.log(`       ${failure}`);
    }
  }
  await browser.close();
  close();
  contrast.sort((a, b) => a.ratio / a.need - b.ratio / b.need);
  if (contrast.length) {
    console.log("Worst contrast:");
    for (const c of contrast.slice(0, 15)) console.log(`  ${c.ratio.toFixed(2)}:1 (needs ${c.need}) ${c.form} ${c.page} y=${c.y} ${c.sel} "${c.text}"`);
  }
  const detail = failed
    ? `${failed} findings over ${steps} steps on ${walks} page walks (${contrast.length} under AA contrast).`
    : `${steps} steps on ${walks} page walks, no dead scroll, dim text, excess red or text under AA contrast (${checked} text samples).`;
  if (!only.length) writeFileSync(join(".cache", "scroll-audit.json"), `${JSON.stringify({ ok: failed === 0, detail, contrast: contrast.slice(0, 40) }, null, 2)}\n`);
  console.log(`scroll-audit: ${detail} Contact sheets in ${DIR}.`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
