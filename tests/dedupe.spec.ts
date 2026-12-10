import { expect, test } from "@playwright/test";

/* One home per fact (PROMPT.md v15): between Work, Garage, Season and Crew
   nothing repeats. Reads the built HTML, so it needs no browser state. */

test("season is the timeline only: one linked line per round", async ({ page }) => {
  await page.goto("/season/");
  const rounds = page.locator(".round");
  const n = await rounds.count();
  expect(n).toBeGreaterThanOrEqual(12);
  for (let i = 1; i <= n; i++) {
    const round = page.locator(`#round-${String(i).padStart(2, "0")}`);
    await expect(round.getByRole("link")).toHaveCount(1);
    await expect(round.locator("ul, ol")).toHaveCount(0);
  }
  await expect(page.locator('.round[aria-current="step"]')).toHaveCount(1);
  const uses = await page.locator(".round use").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(new Set(uses).size).toBe(Math.min(n, 12));
});

test("season rounds link to anchors that exist on work, crew and the projects", async ({ page, request }) => {
  await page.goto("/season/");
  const hrefs = await page.locator(".round__link").evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
  for (const href of new Set(hrefs)) {
    const [path, hash] = href.split("#");
    const html = await (await request.get(path)).text();
    if (hash) expect(html, href).toContain(`id="${hash}"`);
    else expect(html, href).toContain("<h1");
  }
});

test("work, garage and crew each hold their own facts", async ({ request }) => {
  const main = async (path: string) => /<main[\s\S]*<\/main>/.exec(await (await request.get(path)).text())?.[0] ?? "";
  const [work, garage, season, crew] = await Promise.all(["/work/", "/garage/", "/season/", "/crew/"].map(main));
  const homes: [string, string][] = [
    ['class="cert"', "work"],
    ['class="school__award"', "work"],
    ['class="company__roles"', "work"],
    ['id="telemetry"', "work"],
    ['class="tower__list"', "garage"],
    ["Vikram Bhat", "crew"],
    ["fix(net): honor movement lock", "crew"],
    ["WiX toolset configuration", "crew"],
    ["Red Hat Certified Engineer", "work"],
  ];
  const pages: Record<string, string> = { work, garage, season, crew };
  for (const [fact, home] of homes) {
    const found = Object.keys(pages).filter((name) => pages[name].includes(fact));
    expect(found, fact).toEqual([home]);
  }
});
