/* Captures every live demo (PROMPT.md §13): each project's `demo` link at
   1440×900 and 390×844, after the page settles. Run on demand, not on every
   build:  npx tsx scripts/shoot-tools.ts

   Raw PNGs go to .cache/shots/ (git-ignored). scripts/prep-images.ts turns
   them into the committed AVIF/WebP set. A demo that fails to load is
   reported and skipped; prep-images then leaves that image out. */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { PROJECTS } from "../lib/projects";

const OUT = ".cache/shots";
const SIZES = [
  { name: "desktop", width: 1440, height: 900, mobile: false },
  { name: "phone", width: 390, height: 844, mobile: true },
] as const;

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  let failed = 0;
  for (const project of PROJECTS.filter((p) => p.demo)) {
    for (const size of SIZES) {
      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: size.mobile ? 2 : 1,
        isMobile: size.mobile,
        hasTouch: size.mobile,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      try {
        await page.goto(project.demo!, { waitUntil: "networkidle", timeout: 45_000 });
        await page.waitForTimeout(1200);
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
