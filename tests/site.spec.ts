import { existsSync, readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

/* The built site's contract (PROMPT.md §17): every route renders, the old
   URLs still land, the 404 is the site's own, the form validates, the
   phone platform rules hold, lite mode works and the reaction test opens
   and closes. Runs against out/ (see playwright.config.ts). */

const ROUTES = ["/", "/on-track/", "/off-track/", "/calendar/", "/partners/", "/pit-wall/", "/privacy/", "/terms/", "/thank-you/"];
const PROJECTS = readdirSync("out/projects", { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`out/projects/${d.name}/index.html`))
  .map((d) => `/projects/${d.name}/`);
const STUBS: [string, string][] = [
  ["/projects/", "/off-track/"],
  ["/certifications/", "/on-track/#certifications"],
  ["/hobby/", "/off-track/#hobbies"],
  ["/contact/", "/#contact"],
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
    expect(html, path).toContain('href="/off-track/"');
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
      buttonsWithoutManipulation: [...document.querySelectorAll("button, .btn")].filter((el) => getComputedStyle(el).touchAction !== "manipulation").map((el) => el.className || el.textContent),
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
  await page.goto("/on-track/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".report").first()).toBeVisible();
  await expect(page.locator("#certifications .cert").first()).toBeVisible();
  await context.close();
});

test("the reaction test opens on boxbox and closes with Escape", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "keyboard trigger");
  await ready(page, "/partners/");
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
  expect(new URL(page.url()).pathname).toBe("/partners/");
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
