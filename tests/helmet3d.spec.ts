import { expect, type Locator, type Page, test } from "@playwright/test";

/* The helmets turn in 3D (components/helmet): a still until a hover, a
   sideways drag or keyboard focus, then one live canvas over it, and the
   still again afterwards. */

/** Counts the WebGL contexts the viewer's engine creates (the site's own
    Stage makes one too, and may make it again when its tier drops). */
async function countContexts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: number };
    w.__gl = 0;
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: Parameters<typeof real>) {
      const c = real.apply(this, a);
      if (c && String(a[0]).startsWith("webgl") && new Error().stack?.includes("createEngine")) {
        const mark = this as HTMLCanvasElement & { __seen?: boolean };
        if (!mark.__seen) w.__gl++;
        mark.__seen = true;
      }
      return c;
    } as typeof real;
  });
}

async function garage(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/garage/", { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 });
  const cards = page.locator(".lcard__btn");
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.first().locator("img")).toHaveJSProperty("complete", true);
  return { cards, errors };
}

/** Only where the browser gives out a WebGL context: Firefox on a CI server
    has no GPU, and there the stills stay (tests/no-webgl.spec.ts). */
async function needsWebGL(page: Page) {
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "no WebGL here");
}

const live = (page: Page) => page.locator("[data-h3d-live] .h3d__gl");
const LIVE = { timeout: 20_000 };

/** A hash of the live canvas's pixels, to see that the helmet turned. */
const pixels = (canvas: Locator) => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL().length + c.toDataURL().slice(2000, 4000));

async function centre(card: Locator) {
  const b = (await card.locator("[data-h3d-art]").boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
}

test.describe("with a mouse", () => {
  test.skip(({ isMobile }) => isMobile, "a mouse");

  test("hover turns one helmet, and leaving brings the still back", async ({ page, browserName }) => {
    await countContexts(page);
    const { cards, errors } = await garage(page);
    await needsWebGL(page);
    await expect(page.locator(".h3d__gl")).toHaveCount(0);
    for (const i of [0, 1, 0]) {
      await cards.nth(i).hover();
      await expect(cards.nth(i).locator("[data-h3d-live] .h3d__gl")).toHaveCount(1, LIVE);
      await expect(live(page)).toHaveCount(1, LIVE);
    }
    await page.mouse.move(2, 2);
    await expect(page.locator(".h3d__gl")).toHaveCount(0, LIVE);
    await expect(cards.first().locator("img")).toHaveCSS("opacity", "1");
    /* Counted from the call stack, which only Chromium spells out in full. */
    if (browserName === "chromium") expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(1);
    expect(errors).toEqual([]);
  });

  test("a drag turns the helmet without opening it; a click opens it", async ({ page }) => {
    const { cards } = await garage(page);
    await needsWebGL(page);
    const card = cards.first();
    await card.hover();
    await expect(live(page)).toHaveCount(1, LIVE);
    const c = await centre(card);
    await page.mouse.move(c.x, c.y);
    await page.waitForTimeout(1500);
    const before = await pixels(live(page));
    await page.mouse.down();
    await page.mouse.move(c.x + c.w * 0.4, c.y, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await pixels(live(page))).not.toBe(before);
    await page.mouse.click(c.x, c.y);
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});

test("the arrow keys turn the focused helmet; Enter opens it", async ({ page }) => {
  const { cards, errors } = await garage(page);
  await needsWebGL(page);
  const card = cards.first();
  await card.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(card).toBeFocused();
  await expect(live(page)).toHaveCount(1, LIVE);
  const before = await pixels(live(page));
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => pixels(live(page)), LIVE).not.toBe(before);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("by touch", () => {
  test.skip(({ isMobile, browserName }) => !isMobile || browserName !== "chromium", "a touch screen, driven over CDP");

  test("a sideways drag turns the helmet; a tap opens it", async ({ page }) => {
    await countContexts(page);
    const { cards } = await garage(page);
    const card = cards.first();
    const c = await centre(card);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, x: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: c.y }] } as never);
    await touch("touchStart", c.x - 60);
    await page.waitForTimeout(400);
    for (let dx = -50; dx <= 60; dx += 10) {
      await touch("touchMove", c.x + dx);
      await page.waitForTimeout(50);
    }
    await expect(live(page)).toHaveCount(1, LIVE);
    await touch("touchEnd", 0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".h3d__gl")).toHaveCount(0, LIVE);
    expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(1);
    await card.tap();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the helmet stays still and the callouts fade in", async ({ page }) => {
    await countContexts(page);
    const { cards } = await garage(page);
    const card = cards.first();
    await card.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(card.locator(".h3d__call[data-on]").first()).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(800);
    await expect(page.locator(".h3d__gl")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __gl: number }).__gl)).toBe(0);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});
