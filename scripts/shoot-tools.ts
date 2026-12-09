/* Captures every live demo (PROMPT.md §13): each project's `demo` link at
   1440×900 and 390×844 CSS px, after the page settles, at device scale 2
   (desktop, 2880×1800) and 3 (phone, 1170×2532), so the served widths are
   real pixels: the tiles show at up to ~830 CSS px, and a 1× shot scaled
   up to that read soft. Run on demand, not on every build:
   npx tsx scripts/shoot-tools.ts

   Raw PNGs go to .cache/shots/ (git-ignored). scripts/prep-images.ts turns
   them into the committed AVIF/WebP set. A demo that fails to load is
   reported and skipped; prep-images then leaves that image out. */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { PROJECTS } from "../lib/projects";

const OUT = ".cache/shots";
const SIZES = [
  { name: "desktop", width: 1440, height: 900, mobile: false, scale: 2 },
  { name: "phone", width: 390, height: 844, mobile: true, scale: 3 },
] as const;

/* A consent banner must not ship in a screenshot: decline it (never accept,
   so no analytics load) and wait for it to leave. */
const DECLINE = /^(no thanks|decline|reject( all)?|only necessary)$/i;

async function declineConsent(page: Page) {
  const button = page.getByRole("button", { name: DECLINE }).first();
  if (!(await button.isVisible().catch(() => false))) return;
  await button.click();
  await button.waitFor({ state: "hidden", timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(600);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let failed = 0;
  for (const project of PROJECTS.filter((p) => p.demo)) {
    for (const size of SIZES) {
      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: size.scale,
        isMobile: size.mobile,
        hasTouch: size.mobile,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      try {
        await page.goto(project.demo!, { waitUntil: "networkidle", timeout: 45_000 });
        await page.waitForTimeout(1200);
        await declineConsent(page);
        await page.screenshot({ path: `${OUT}/${project.slug}-${size.name}.png` });
        console.log(`shot ${project.slug} ${size.name}`);
      } catch (error) {
        failed += 1;
        console.warn(`skip ${project.slug} ${size.name}: ${(error as Error).message.split("\n")[0]}`);
      }
      await context.close();
    }
  }
  await browser.close();
  console.log(`shoot-tools: done, ${failed} skipped`);
}
main();
