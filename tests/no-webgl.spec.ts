import { expect, test } from "@playwright/test";

/* A browser that knows WebGL 2 but refuses a context (a blocked GPU, or
   Firefox on a CI server): home takes the 2D path, with no errors and
   without downloading the 3D stage. */
test("home works when WebGL refuses a context", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/^(webgl2?|experimental-webgl)$/.test(type)) return null;
      return (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof real;
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/path-2d/);
  await expect(page.locator("html")).not.toHaveClass(/is-loading/, { timeout: 30_000 });
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".stage canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});
