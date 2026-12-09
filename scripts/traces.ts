/* Runtime traces against PROMPT.md §15:  npx tsx scripts/traces.ts
   (after `npm run build`; LH_MACHINE labels the run, e.g. "B1, laptop").

   On the real GPU (ANGLE D3D11 on Windows, or the platform default):
   - scroll frame times per home section during a wheel scroll, first pass
     and second pass (first-pass stalls are decode/upload work), against
     the 60 fps target and the p95 ≤ 18 ms floor on the reference laptop
   - the same scroll under the reference phone profile (4× CPU throttle,
     Fast 4G, 390×844), against ≥ 45 fps (p95 ≤ 22 ms)
   - INP: the worst interaction latency over the menu, the livery drawer
     and a hotspot, from the Event Timing API (≤ 200 ms)
   - LCP and CLS on load (≤ 2.5 s, < 0.05)
   Writes .cache/traces.json and prints a table. Lighthouse scores come from
   `npm run lighthouse`; this covers what Lighthouse does not. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { serve } from "./lib/serve";

const MACHINE = process.env.LH_MACHINE ?? "unlabelled";
const GPU_ARGS = process.platform === "win32" ? ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--enable-gpu", "--ignore-gpu-blocklist"];

type Frame = [number, number];

/* Injected as a string, not a function: tsx (esbuild keepNames) wraps
   named inner functions in a __name() helper that does not exist in the
   page, which silently killed this script and recorded no frames. */
const INSTRUMENT = `
  (() => {
    const w = window;
    window.addEventListener("s78:revealed", () => { w.__rev = 1; });
    w.__frames = [];
    let last = 0;
    requestAnimationFrame(function tick(t) {
      if (last) w.__frames.push([t - last, scrollY]);
      last = t;
      requestAnimationFrame(tick);
    });
    w.__lcp = 0; w.__cls = 0; w.__inp = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { w.__lcp = e.startTime; })).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) w.__cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => {
      if (!e.interactionId || e.duration <= w.__inp) return;
      w.__inp = e.duration;
      const t = e.target;
      w.__inpDetail = e.name + " on " + (t ? (t.getAttribute && (t.getAttribute("class") || t.tagName)) : "?") +
        ": input delay " + Math.round(e.processingStart - e.startTime) + " ms, processing " + Math.round(e.processingEnd - e.processingStart) +
        " ms, paint " + Math.round(e.startTime + e.duration - e.processingEnd) + " ms";
    })).observe({ type: "event", buffered: true, durationThreshold: 16 });
  })();
`;

async function instrument(page: Page) {
  await page.addInitScript({ content: INSTRUMENT });
}

const pct = (a: number[], q: number) => (a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] : 0);

async function sections(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("main section")].map((s) => [String(s.className).split(" ")[0], s.getBoundingClientRect().top + scrollY] as [string, number]),
  );
}

async function scrollPass(page: Page, step: number) {
  await page.evaluate(() => ((window as unknown as { __frames: Frame[] }).__frames.length = 0));
  for (let i = 0; i < 600; i++) {
    const done = await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4);
    if (done) break;
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(800);
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames.slice());
}

function bySection(frames: Frame[], secs: [string, number][], vh: number) {
  const out: Record<string, { n: number; p50: number; p95: number; max: number; over: number }> = {};
  const name = (y: number) => {
    let n = "top";
    for (const [c, t] of secs) if (y + vh / 2 >= t) n = c;
    return n;
  };
  const groups: Record<string, number[]> = {};
  for (const [dt, y] of frames) (groups[name(y)] ??= []).push(dt);
  for (const [k, a] of Object.entries(groups)) out[k] = { n: a.length, p50: pct(a, 0.5), p95: pct(a, 0.95), max: Math.max(...a), over: a.filter((d) => d > 20).length };
  return out;
}

async function run(base: string, profile: "laptop" | "phone") {
  const browser = await chromium.launch({ args: GPU_ARGS });
  const phone = profile === "phone";
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1,
  });
  const page = await context.newPage();
  if (phone) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 });
  }
  await instrument(page);
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.waitForFunction(() => (window as unknown as { __rev?: number }).__rev, null, { timeout: 120_000 });
  await page.waitForTimeout(2500);
  const gpu = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "none";
  });
  const secs = await sections(page);
  await page.mouse.move(phone ? 195 : 720, phone ? 420 : 450);
  /* A touch device scrolls with wheel events here too: Playwright has no
     native fling. The frame cost is what is measured, not the gesture. */
  const first = await scrollPass(page, 100);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1500);
  const second = await scrollPass(page, 100);
  /* Load vitals before the interactions below (a click can navigate). */
  const load = await page.evaluate(() => {
    const w = window as unknown as { __lcp?: number; __cls?: number };
    return { lcp: Math.round(w.__lcp ?? 0), cls: +(w.__cls ?? 0).toFixed(3) };
  });

  /* Interactions for INP: the menu, then back to the wall's first card. */
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(800);
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.count()) {
    await menu.click();
    await page.waitForTimeout(600);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
  }
  const card = page.locator(".lcard__btn").first();
  if (await card.count()) {
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await card.click();
    await page.waitForTimeout(800);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
  }
  const { inp, inpDetail } = await page.evaluate(() => {
    const w = window as unknown as { __inp?: number; __inpDetail?: string };
    return { inp: Math.round(w.__inp ?? 0), inpDetail: w.__inpDetail ?? "" };
  });
  const vitals = { ...load, inp, inpDetail };
  await browser.close();
  const all = (f: Frame[]) => f.map(([d]) => d);
  return {
    profile,
    gpu,
    vitals,
    first: { p50: pct(all(first), 0.5), p95: pct(all(first), 0.95), max: Math.max(...all(first)), sections: bySection(first, secs, phone ? 844 : 900) },
    second: { p50: pct(all(second), 0.5), p95: pct(all(second), 0.95), max: Math.max(...all(second)) },
  };
}

async function main() {
  const { base, close } = await serve(0);
  try {
    const results = [];
    for (const profile of ["laptop", "phone"] as const) results.push(await run(base, profile));
    mkdirSync(".cache", { recursive: true });
    writeFileSync(".cache/traces.json", `${JSON.stringify({ machine: MACHINE, date: new Date().toISOString(), results }, null, 2)}\n`);
    const target = { laptop: 18, phone: 22 } as const;
    console.log(`traces (${MACHINE})`);
    for (const r of results) {
      const t = target[r.profile];
      console.log(
        `  ${r.profile.padEnd(7)} GPU ${r.gpu.slice(0, 60)}\n` +
          `    scroll pass 1: p50 ${r.first.p50.toFixed(1)} ms, p95 ${r.first.p95.toFixed(1)} ms (≤ ${t}), worst ${r.first.max.toFixed(0)} ms\n` +
          `    scroll pass 2: p50 ${r.second.p50.toFixed(1)} ms, p95 ${r.second.p95.toFixed(1)} ms, worst ${r.second.max.toFixed(0)} ms\n` +
          `    LCP ${r.vitals.lcp} ms (≤ 2500) · CLS ${r.vitals.cls} (< 0.05) · INP ${r.vitals.inp} ms (≤ 200)` +
          (r.vitals.inpDetail ? `
      worst interaction: ${r.vitals.inpDetail}` : ""),
      );
      for (const [k, s] of Object.entries(r.first.sections))
        if (s.max > 34) console.log(`      ${k.padEnd(12)} worst ${s.max.toFixed(0)} ms, ${s.over} frames over 20 ms`);
    }
  } finally {
    close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
