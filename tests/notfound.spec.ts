import { expect, test, type Page } from "@playwright/test";

/* The 404's stewards' note (components/pages/DidYouMean.tsx): a typo of a
   real address suggests that address; nonsense suggests nothing and the
   page keeps its three routes back. PW_BASE_URL points the test at another
   build snapshot (e.g. OUT_DIR=.cache/out-x npx tsx scripts/serve-out.ts). */
if (process.env.PW_BASE_URL) test.use({ baseURL: process.env.PW_BASE_URL });

function errorsOn(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    /* The document's own 404 is logged as a failed load; nothing else may be. */
    if (m.type() === "error" && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

const TYPOS: [string, string][] = [
  ["/garge/", "/garage/"],
  ["/projects/repo2grph/", "/projects/repo2graph/"],
  ["/on-trak/", "/work/"],
  ["/project/tokenmiser", "/projects/tokenmiser/"],
];

for (const [typed, meant] of TYPOS) {
  test(`${typed} suggests ${meant}`, async ({ page }) => {
    const errors = errorsOn(page);
    const response = await page.goto(typed, { waitUntil: "load" });
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("Track limits exceeded.");
    const note = page.locator(".lost__note");
    await expect(note).toContainText(`${typed} is not on the circuit`);
    const link = note.getByRole("link", { name: meant });
    await expect(link).toHaveAttribute("href", meant);
    await expect(page.getByRole("link", { name: "Rejoin the track" })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("a nonsense address suggests nothing", async ({ page }) => {
  const errors = errorsOn(page);
  const response = await page.goto("/zzz/", { waitUntil: "load" });
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Rejoin the track" })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator(".lost__note")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the suggestion leads to the page", async ({ page }) => {
  await page.goto("/garge/", { waitUntil: "load" });
  await page.locator(".lost__note").getByRole("link", { name: "/garage/" }).click();
  await page.waitForURL((url) => url.pathname === "/garage/");
  await expect(page.locator("h1")).toContainText(/garage/i);
});
