/* Review shots for a pull request (PROMPT.md §17). Serves out/, then
   captures what the owner approves from his phone:

   - every section of the home page, and the top of every other page, at
     desktop (1440×900) and phone (390×844)
   - a 390×844 scroll-through video of the home page (Playwright records
     WebM; ffmpeg turns it into H.264 MP4, ≤ 10 MB)
   - the scroll audit's contact sheets, when .cache/scroll-audit/ has them

     npm run build && npx tsx scripts/ci-shots.ts

   Everything lands in .cache/ci-shots/, with comment.md: the PR comment
   body, whose image links point at the orphan branch `ci-shots` under
   pr-<n>/<short-sha>/. The workflow pushes the folder and posts the
   comment; this script never touches git or the network, so it runs the
   same way locally (PR_NUMBER and SHORT_SHA default to "local"). */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium } from "@playwright/test";
import { CHROMIUM_ARGS, serve } from "./lib/serve";

const DIR = join(".cache", "ci-shots");
const PAGES = ["/on-track/", "/off-track/", "/calendar/", "/partners/", "/pit-wall/", "/projects/repo2graph/", "/not-a-page/"];
const FORMS = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, mobile: true, scale: 2 },
] as const;
const MARKER = "<!-- ci-shots -->";
const VIDEO_MAX = 10 * 1024 * 1024;

const PR = process.env.PR_NUMBER ?? "local";
const SHA = process.env.SHORT_SHA ?? "local";
const REPO = process.env.GITHUB_REPOSITORY ?? "Srinivasan-78/srinivasan-78.github.io";
const RAW = `https://raw.githubusercontent.com/${REPO}/ci-shots/pr-${PR}/${SHA}/`;
const TREE = `https://github.com/${REPO}/blob/ci-shots/pr-${PR}/${SHA}/`;

const slug = (path: string) => (path === "/" ? "home" : path.replaceAll("/", " ").trim().replaceAll(" ", "_"));

async function open(browser: Browser, base: string, path: string, form: (typeof FORMS)[number], video?: string) {
  const context = await browser.newContext({
    viewport: form.viewport,
    deviceScaleFactor: video ? 1 : form.scale,
    isMobile: form.mobile,
    hasTouch: form.mobile,
    ...(video ? { recordVideo: { dir: video, size: form.viewport } } : {}),
  });
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-loading"), null, { timeout: 30_000 }).catch(() => console.log(`  ${path}: the loader never finished`));
  await page.waitForTimeout(1200);
  return { context, page };
}

/** One viewport shot per home section, scrolled to the section's top. */
async function sections(browser: Browser, base: string, form: (typeof FORMS)[number]) {
  const { context, page } = await open(browser, base, "/", form);
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll("main > section, main section[aria-labelledby]")]
      .filter((s, i, all) => all.indexOf(s) === i && !s.parentElement?.closest("section"))
      .map((s) => ({ top: s.getBoundingClientRect().top + window.scrollY, name: s.classList[0] ?? "section" })),
  );
  const files: string[] = [];
  for (const [i, { top, name }] of ids.entries()) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(top));
    await page.waitForTimeout(700);
    const file = `home-${String(i + 1).padStart(2, "0")}-${name}-${form.name}.jpg`;
    await page.screenshot({ path: join(DIR, file), type: "jpeg", quality: 78 });
    files.push(file);
  }
  await context.close();
  return files;
}

async function tops(browser: Browser, base: string, form: (typeof FORMS)[number]) {
  const files: string[] = [];
  for (const path of PAGES) {
    const { context, page } = await open(browser, base, path, form);
    const file = `${slug(path)}-${form.name}.jpg`;
    await page.screenshot({ path: join(DIR, file), type: "jpeg", quality: 78 });
    files.push(file);
    await context.close();
  }
  return files;
}

/** The home page at 390×844, scrolled top to bottom in about 25 seconds. */
async function video(browser: Browser, base: string) {
  const raw = join(DIR, "raw");
  const { context, page } = await open(browser, base, "/", FORMS[1], raw);
  const height = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const steps = 250;
  for (let i = 1; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((height * i) / steps));
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(800);
  const webm = await page.video()?.path();
  await context.close();
  if (!webm) return null;
  const mp4 = join(DIR, "home-phone.mp4");
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4]);
  } catch (error) {
    /* CI installs ffmpeg, so a failure there is real, not a missing tool. */
    if (process.env.CI) throw error;
    /* No ffmpeg (a laptop without it): keep the WebM so the run still proves the capture. */
    renameSync(webm, join(DIR, "home-phone.webm"));
    rmSync(raw, { recursive: true, force: true });
    console.log("  ffmpeg not found: kept the WebM, no MP4");
    return "home-phone.webm";
  }
  rmSync(raw, { recursive: true, force: true });
  const size = statSync(mp4).size;
  if (size > VIDEO_MAX) throw new Error(`home-phone.mp4 is ${(size / 1048576).toFixed(1)} MB, over the 10 MB limit`);
  return "home-phone.mp4";
}

function comment(shots: Record<string, string[]>, clip: string | null, sheets: string[]) {
  const img = (file: string, width: number) => `<a href="${TREE}${file}"><img src="${RAW}${file}" width="${width}" alt="${file}"></a>`;
  const lines = [
    MARKER,
    `### Review shots for ${SHA}`,
    "",
    clip ? `**Scroll-through video (home, 390×844):** [${clip}](${RAW}${clip})` : "No video this run.",
    "",
    "<details open><summary><b>Phone 390×844</b></summary>",
    "",
    shots.phone.map((f) => img(f, 130)).join(" "),
    "",
    "</details>",
    "",
    "<details><summary><b>Desktop 1440×900</b></summary>",
    "",
    shots.desktop.map((f) => img(f, 360)).join(" "),
    "",
    "</details>",
  ];
  if (sheets.length) {
    lines.push("", "<details><summary><b>Scroll-audit contact sheets</b></summary>", "", sheets.map((f) => `- [${f}](${RAW}sheets/${f})`).join("\n"), "", "</details>");
  }
  lines.push("", `<sub>Files: [ci-shots/pr-${PR}/${SHA}](https://github.com/${REPO}/tree/ci-shots/pr-${PR}/${SHA}). This comment is updated on every push.</sub>`, "");
  return lines.join("\n");
}

async function main() {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const { base, close } = await serve();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  const shots: Record<string, string[]> = {};
  for (const form of FORMS) {
    shots[form.name] = [...(await sections(browser, base, form)), ...(await tops(browser, base, form))];
    console.log(`${form.name.padEnd(7)} ${shots[form.name].length} shots`);
  }
  const clip = await video(browser, base);
  console.log(`video   ${clip ?? "none"}`);
  await browser.close();
  close();

  const from = join(".cache", "scroll-audit");
  const sheets = existsSync(from) ? readdirSync(from).filter((f) => f.endsWith(".jpg")) : [];
  if (sheets.length) {
    mkdirSync(join(DIR, "sheets"), { recursive: true });
    for (const f of sheets) copyFileSync(join(from, f), join(DIR, "sheets", f));
  }
  writeFileSync(join(DIR, "comment.md"), comment(shots, clip, sheets));
  console.log(`ci-shots: ${shots.desktop.length + shots.phone.length} shots, ${sheets.length} contact sheets in ${DIR}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
