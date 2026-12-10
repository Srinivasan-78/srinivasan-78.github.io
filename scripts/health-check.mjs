/* Post-deploy health check (PROMPT.md §17). Plain Node, no dependencies:

     node scripts/health-check.mjs https://srinidevops.com

   Expects 200 from this site's routes (every project page is read from the
   deployed sitemap), from the redirect stubs and from the paths other
   repositories serve on this domain, and a 404 carrying the site's own
   "Track limits exceeded" page for an unknown URL. Exits 1 on any miss, and
   prints which kind it was: a miss on this site's routes means roll back;
   a miss only on another repo's path means this deploy is not the cause
   unless it introduced a route collision. */
const base = (process.argv[2] ?? "https://srinidevops.com").replace(/\/$/, "");

const OWN = ["/", "/work/", "/garage/", "/season/", "/crew/", "/pit-wall/", "/thank-you/", "/privacy/", "/terms/", "/sitemap.xml", "/robots.txt", "/resume.pdf", "/pit-wall.json", "/projects/", "/certifications/", "/hobby/", "/contact/", "/on-track/", "/off-track/", "/calendar/", "/partners/"];
const ELSEWHERE = [
  "/devshed/",
  "/devshed/self-healing-deployment/dashboard/",
  "/devshed/browser-pdf-tools/",
  "/devshed/doc2md-action/site/",
  "/devshed/panels/multicloud.html",
  "/devshed/panels/brainrot.html",
  "/devshed/panels/minecraft.html",
];

async function status(path) {
  try {
    const res = await fetch(base + path, { redirect: "follow", signal: AbortSignal.timeout(20_000), headers: { "cache-control": "no-cache" } });
    return { code: res.status, text: res.headers.get("content-type")?.includes("text/html") ? await res.text() : "" };
  } catch (error) {
    return { code: 0, text: String(error) };
  }
}

const failures = { own: [], elsewhere: [] };
let xml = "";
try {
  xml = await (await fetch(`${base}/sitemap.xml`, { signal: AbortSignal.timeout(20_000) })).text();
} catch {
  /* Reported below as a missing sitemap. */
}
const projects = [...xml.matchAll(/<loc>[^<]*?(\/projects\/[^<]+)<\/loc>/g)].map((m) => m[1]);
if (!projects.length) failures.own.push("/sitemap.xml lists no project pages");

for (const path of [...OWN, ...projects]) {
  const { code } = await status(path);
  console.log(`${code === 200 ? "ok  " : "FAIL"} ${code} ${path}`);
  if (code !== 200) failures.own.push(`${path} → ${code}`);
}
const lost = await status("/this-page-does-not-exist-78/");
const lostOk = lost.code === 404 && /Track limits exceeded/.test(lost.text);
console.log(`${lostOk ? "ok  " : "FAIL"} ${lost.code} unknown URL shows the 404 page`);
if (!lostOk) failures.own.push(`unknown URL → ${lost.code}${lost.code === 404 ? " without the site's 404 page" : ""}`);
for (const path of ELSEWHERE) {
  const { code } = await status(path);
  console.log(`${code === 200 ? "ok  " : "FAIL"} ${code} ${path} (another repository)`);
  if (code !== 200) failures.elsewhere.push(`${path} → ${code}`);
}

if (failures.own.length) console.error(`\nThis site's routes failed: roll back.\n  ${failures.own.join("\n  ")}`);
if (failures.elsewhere.length) console.error(`\nPaths served by other repositories failed. Check for a route collision from this deploy; otherwise rolling back will not fix them.\n  ${failures.elsewhere.join("\n  ")}`);
if (process.env.GITHUB_OUTPUT) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(process.env.GITHUB_OUTPUT, `own_failed=${failures.own.length > 0}\n`);
}
process.exit(failures.own.length || failures.elsewhere.length ? 1 : 0);
