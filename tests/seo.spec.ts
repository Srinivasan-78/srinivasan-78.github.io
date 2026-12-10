import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

/* SEO contract for the built site (PROMPT.md §6, §17): the sitemap lists
   the v14 routes and no stub, every indexable page has its own canonical
   and an existing social card, the stubs and the thank-you page are
   noindex, and the JSON-LD parses with no phone and only the country.
   Plain requests: no browser needed. */

const BASE = "https://srinidevops.com";
const INDEXED = ["/", "/work/", "/garage/", "/season/", "/crew/", "/pit-wall/", "/privacy/", "/terms/"];
const PROJECTS = readdirSync("out/projects", { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`out/projects/${d.name}/index.html`))
  .map((d) => `/projects/${d.name}/`);
const STUBS = ["/projects/", "/certifications/", "/hobby/", "/contact/", "/on-track/", "/off-track/", "/calendar/", "/partners/"];

const attr = (html: string, re: RegExp) => re.exec(html)?.[1] ?? null;
const canonicalOf = (html: string) => attr(html, /<link rel="canonical" href="([^"]+)"/);

test("seo: the sitemap lists every indexed route and no stub", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBe(new Set(locs).size);
  for (const path of [...INDEXED, ...PROJECTS]) expect(locs, path).toContain(`${BASE}${path}`);
  for (const path of [...STUBS, "/thank-you/"]) expect(locs, path).not.toContain(`${BASE}${path}`);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${BASE}/sitemap.xml`);
  expect(robots).not.toMatch(/Disallow: \/\s*$/m);
});

test("seo: indexed pages have their own canonical, a description and a social card that exists", async ({ request }) => {
  for (const path of [...INDEXED, ...PROJECTS]) {
    const html = await (await request.get(path)).text();
    expect(canonicalOf(html), path).toBe(`${BASE}${path}`);
    expect(html, path).not.toMatch(/<meta name="robots" content="noindex/);
    expect(attr(html, /<meta name="description" content="([^"]+)"/)?.length ?? 0, path).toBeGreaterThan(20);
    const image = attr(html, /<meta property="og:image" content="([^"]+)"/);
    expect(image, path).toMatch(new RegExp(`^${BASE}/`));
    expect((await request.get(image!.slice(BASE.length))).status(), `${path} ${image}`).toBe(200);
    expect(attr(html, /<meta name="twitter:image" content="([^"]+)"/), path).toBe(image);
  }
});

test("seo: stubs, thank-you and the 404 are noindex", async ({ request }) => {
  for (const path of [...STUBS, "/thank-you/"]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toMatch(/<meta name="robots" content="noindex/);
  }
  const lost = await request.get("/no-such-page-for-seo/");
  expect(lost.status()).toBe(404);
  const html = await lost.text();
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(canonicalOf(html)).toBeNull();
});

test("seo: the JSON-LD parses, points at this site and holds no phone or city", async ({ request }) => {
  for (const path of ["/", "/work/", PROJECTS[0]]) {
    const html = await (await request.get(path)).text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(blocks.length, path).toBeGreaterThan(0);
    for (const block of blocks) {
      const data = JSON.parse(block) as { "@graph": Record<string, unknown>[] };
      const text = JSON.stringify(data);
      expect(text, path).not.toMatch(/telephone|nationality|addressLocality|addressRegion|streetAddress|postalCode/i);
      const person = data["@graph"].find((n) => n["@type"] === "Person") as { url: string; address?: { addressCountry: string } };
      expect(person.url).toBe(`${BASE}/`);
      expect(person.address?.addressCountry).toBe("IN");
      for (const url of text.match(/https:\/\/srinidevops\.com[^"]*/g) ?? []) {
        expect(url, path).not.toMatch(/\/(on-track|off-track|calendar|partners)\//);
      }
    }
  }
});
