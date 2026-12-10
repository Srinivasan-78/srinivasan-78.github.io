import { existsSync, readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

/* The built site's contract (PROMPT.md §17): every route renders, the old
   URLs still land, the 404 is the site's own, the form validates, the
   phone platform rules hold, lite mode works and the reaction test opens
   and closes. Runs against out/ (see playwright.config.ts). */

const ROUTES = ["/", "/work/", "/garage/", "/season/", "/crew/", "/pit-wall/", "/privacy/", "/terms/", "/thank-you/"];
const PROJECTS = readdirSync("out/projects", { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`out/projects/${d.name}/index.html`))
  .map((d) => `/projects/${d.name}/`);
const STUBS: [string, string][] = [
  ["/projects/", "/garage/"],
  ["/certifications/", "/work/#certifications"],
  ["/hobby/", "/garage/#hobbies"],
  ["/contact/", "/#contact"],
  /* v14 renames: the F1-reference route names still land. */
  ["/on-track/", "/work/"],
  ["/off-track/", "/garage/"],
  ["/calendar/", "/season/"],
  ["/partners/", "/crew/"],
];
/* An old link with an anchor keeps it across the move. */
const ANCHORED: [string, string][] = [
  ["/on-track/#certifications", "/work/#certifications"],
  ["/off-track/#hobbies", "/garage/#hobbies"],
  ["/certifications/#certifications", "/work/#certifications"],
];

async function ready(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 });
  return response;
}

test("the loader completes and the home page is usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page, "/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("#app")).not.toHaveAttribute("inert", "");
  expect(errors).toEqual([]);
});

for (const path of ROUTES) {
  test(`${path} renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const response = await ready(page, path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("every project page renders with its title and a way back", async ({ request }) => {
  expect(PROJECTS.length).toBeGreaterThan(20);
  for (const path of PROJECTS) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).toMatch(/<h1[^>]*class="project-head__title"/);
    expect(html, path).toContain('href="/garage/"');
  }
});

for (const [from, to] of STUBS) {
  test(`${from} lands on ${to}`, async ({ page }) => {
    await page.goto(from);
    await page.waitForURL((url) => url.pathname + url.hash === to, { timeout: 15_000 });
  });
  test(`${from} redirects without JavaScript too`, async ({ request }) => {
    const html = await (await request.get(from)).text();
    expect(html).toContain(`content="0; url=${to}"`);
    expect(html).toMatch(/<link rel="canonical"/);
    expect(html).toMatch(/<meta name="robots" content="noindex/);
  });
}

for (const [from, to] of ANCHORED) {
  test(`${from} keeps its anchor on ${to}`, async ({ page }) => {
    await page.goto(from);
    await page.waitForURL((url) => url.pathname + url.hash === to, { timeout: 15_000 });
  });
}

test("an unknown URL shows the site's 404", async ({ page }) => {
  const response = await page.goto("/ran-wide-into-the-gravel/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Track limits exceeded.");
  await expect(page.getByRole("link", { name: "Rejoin the track" })).toBeVisible();
});

test("the contact form validates before it sends anything", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1")) sent.push(r.url());
  });
  await ready(page, "/");
  const form = page.locator("#contact form");
  await form.scrollIntoViewIfNeeded();
  await expect(form.locator('input[name="email"]')).toHaveAttribute("type", "email");
  await form.getByRole("button", { name: "Send" }).click();
  await expect(form.locator("[aria-invalid='true']")).toHaveCount(3);
  expect(sent, "no third-party request before a valid submit").toEqual([]);
});

test("phone platform rules", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "phone projects only");
  await ready(page, "/");
  const report = await page.evaluate(() => {
    const px = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
    return {
      smallControls: [...document.querySelectorAll("input, select, textarea")].filter((el) => px(el) < 16).map((el) => el.getAttribute("name")),
      /* A helmet that turns under a sideways swipe takes pan-y, which also
         rules out double-tap zoom. */
      buttonsWithoutManipulation: [...document.querySelectorAll("button, .btn")].filter((el) => getComputedStyle(el).touchAction !== (el.matches("[data-h3d-host], :has([data-h3d-art])") ? "pan-y" : "manipulation")).map((el) => el.className || el.textContent),
      /* getPropertyValue, not the camelCase property: WebKit has no
         overscrollBehaviorY on CSSStyleDeclaration. Engines without the
         property have nothing to contain, so they are not checked. */
      dialogsWithoutContain: CSS.supports("overscroll-behavior", "contain")
        ? [...document.querySelectorAll("[role=dialog]")]
            .filter((el) => !getComputedStyle(el).getPropertyValue("overscroll-behavior-y").includes("contain"))
            .map((el) => el.id || el.className)
        : [],
      smallTargets: [...document.querySelectorAll("#nav a, #nav button")].filter((el) => el.getBoundingClientRect().height < 44).map((el) => el.className),
    };
  });
  expect(report).toEqual({ smallControls: [], buttonsWithoutManipulation: [], dialogsWithoutContain: [], smallTargets: [] });
});

test("lite mode keeps the page and drops the 3D canvas", async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem("s78-lite", "1"));
  await ready(page, "/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".stage canvas")).toHaveCount(0);
});

test("the page works with JavaScript off", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/work/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".report").first()).toBeVisible();
  await expect(page.locator("#certifications .cert").first()).toBeVisible();
  await context.close();
});

/* §18: the Telemetry charts are SVG drawn at build time, so they are there
   with JavaScript off, load no script of their own, and each one is an
   image with a name plus a data table (or the visible TODO when the build
   has no data for it). */
test("the telemetry charts render without JavaScript, each with a data table", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/work/");
  const charts = page.locator(".charts .chart");
  await expect(charts).toHaveCount(2);
  let drawn = 0;
  for (const chart of await charts.all()) {
    if (await chart.locator(".chart__todo").count()) continue;
    await expect(chart.getByRole("img")).toHaveCount(1);
    await expect(chart.getByRole("img")).toHaveAccessibleName(/\S/);
    await expect(chart.locator("table tbody tr").first()).toBeAttached();
    drawn++;
  }
  expect(drawn).toBeGreaterThan(0);
  await context.close();
});

test("the reaction test opens on boxbox and closes with Escape", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "keyboard trigger");
  await ready(page, "/crew/");
  await page.waitForTimeout(500);
  await page.keyboard.type("boxbox");
  const game = page.getByRole("dialog", { name: "Reaction test." });
  await expect(game).toBeVisible();
  await page.keyboard.press("Space");
  await page.waitForTimeout(400);
  await page.keyboard.press("Space");
  await expect(game.locator(".egg__status")).toHaveText("Jump start. Drive-through penalty.");
  await page.keyboard.press("Escape");
  await expect(game).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe("/crew/");
});

test("only the five storage keys are ever written", async ({ page }) => {
  await ready(page, "/");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
  for (const key of keys) expect(key).toMatch(/^s78-(mute|best|lite|visit|hint)$/);
  expect(await page.evaluate(() => document.cookie)).toBe("");
});

/* Regression: the stage remounts when the perf tier changes, and the rig
   used to lose its head frames and helmet on remount (the AssetManager
   ignores a task id it has seen), so the head vanished after the first
   page. Software WebGL here drops the tier within seconds, which is what
   makes this test meaningful. */
test("the head is still drawn in section 2 after the stage can remount", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the 3D path on desktop");
  await ready(page, "/");
  test.skip((await page.locator(".stage canvas").count()) === 0, "no WebGL: the 2D path draws the head");
  await page.waitForTimeout(3000);
  const slot = page.locator("#head-slot");
  await slot.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const box = await slot.boundingBox();
  expect(box).not.toBeNull();
  const png = await page.screenshot({ clip: box! });
  const { default: sharp } = await import("sharp");
  const { channels } = await sharp(png).stats();
  /* Flat graphite with film grain has a deviation of a few units; the
     drawn head (hair, skin, the suit's patches) is far above that. */
  const spread = Math.max(...channels.slice(0, 3).map((c) => c.stdev));
  expect(spread).toBeGreaterThan(20);
});

/* --- §16b, §18: clean consoles, overlays, WebGL fallbacks --- */

/* Console errors and CSP violations on a page. The 404 page's own document
   404 is expected; /pit-wall.json exists only after `npm run pit-wall`
   (CI runs it last), so a 404 for that one file is tolerated. The pit
   radio's console.info is not an error and is not collected. */
async function watch(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const where = m.location().url ?? "";
    if (/pit-wall\.json/.test(where) || /pit-wall\.json/.test(m.text())) return;
    errors.push(`${m.text()} (${where})`);
  });
  return {
    errors,
    csp: () => page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []),
  };
}

const CLEAN_ROUTES = [...ROUTES, ...PROJECTS.slice(0, 1)];

for (const path of CLEAN_ROUTES) {
  test(`${path} has no console errors, no CSP violations and no sideways scroll`, { tag: "@viewports" }, async ({ page }) => {
    const seen = await watch(page);
    await ready(page, path);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1000);
    const overflow = await page.evaluate(() => ({ scroll: document.scrollingElement!.scrollWidth, inner: window.innerWidth }));
    expect(overflow.scroll, `scrollWidth ${overflow.scroll} > innerWidth ${overflow.inner}`).toBeLessThanOrEqual(overflow.inner);
    expect(seen.errors).toEqual([]);
    expect(await seen.csp()).toEqual([]);
  });
}

test("the 404 page has no console errors beyond its own 404", { tag: "@viewports" }, async ({ page }) => {
  const seen = await watch(page);
  const response = await page.goto("/ran-wide-into-the-gravel/", { waitUntil: "load" });
  expect(response?.status()).toBe(404);
  await page.waitForTimeout(1000);
  const overflow = await page.evaluate(() => ({ scroll: document.scrollingElement!.scrollWidth, inner: window.innerWidth }));
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.inner);
  /* The document's own 404 is logged as a failed resource load. */
  expect(seen.errors.filter((e) => !/status of 404/.test(e) || !e.includes("ran-wide-into-the-gravel"))).toEqual([]);
  expect(await seen.csp()).toEqual([]);
});

test("a lost WebGL context leaves home readable", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop" && info.project.name !== "desktop-firefox", "the 3D path on desktop");
  const seen = await watch(page);
  await ready(page, "/");
  const canvas = page.locator(".stage canvas");
  test.skip((await canvas.count()) === 0, "no WebGL here: nothing to lose");
  const lost = await canvas.evaluate((c: HTMLCanvasElement) => {
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_lose_context");
    if (!ext) return false;
    ext.loseContext();
    return true;
  });
  expect(lost).toBe(true);
  await expect(page.locator("html")).toHaveClass(/\bpath-2d\b/);
  await page.waitForTimeout(800);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".hero .lockup")).toBeVisible();
  await expect(page.locator("main").first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
  await page.waitForTimeout(500);
  await expect(page.locator("#contact")).toBeAttached();
  /* The lost context itself may log a WebGL warning; only uncaught errors count. */
  expect(seen.errors.filter((e) => e.startsWith("pageerror"))).toEqual([]);
});

test("the phone takes the 2D path and creates no WebGL context", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "390×844 projects only");
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: string[] };
    w.__gl = [];
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) w.__gl.push(type);
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof orig;
    if (typeof OffscreenCanvas !== "undefined") {
      const off = OffscreenCanvas.prototype.getContext;
      OffscreenCanvas.prototype.getContext = function (this: OffscreenCanvas, type: string, ...rest: unknown[]) {
        if (/webgl/i.test(type)) w.__gl.push(`offscreen ${type}`);
        return (off as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof off;
    }
  });
  await ready(page, "/");
  await page.waitForTimeout(1500);
  await expect(page.locator("html")).toHaveClass(/\bpath-2d\b/);
  await expect(page.locator(".stage canvas")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __gl: string[] }).__gl)).toEqual([]);
});

async function openDrawer(page: Page) {
  const card = page.locator(".lcard__btn").first();
  await card.scrollIntoViewIfNeeded();
  await card.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog").filter({ has: page.locator("#drawer-title") });
  await expect(drawer).toBeVisible();
  return { card, drawer };
}

test("Back closes the menu without leaving the page", async ({ page }) => {
  await ready(page, "/");
  const button = page.getByRole("button", { name: "Menu", exact: true });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.goBack();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.locator("#app")).not.toHaveAttribute("inert", "");
});

test("Back closes the livery drawer without leaving the page", async ({ page }) => {
  await ready(page, "/");
  const { drawer } = await openDrawer(page);
  await page.goBack();
  await expect(drawer).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.locator("#app")).not.toHaveAttribute("inert", "");
});

test("the livery drawer closes with Escape and returns focus to its card", async ({ page }) => {
  await ready(page, "/");
  const { card, drawer } = await openDrawer(page);
  await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(card).toBeFocused();
  expect(new URL(page.url()).pathname).toBe("/");
});
