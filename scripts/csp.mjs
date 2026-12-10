/* Production CSP (PROMPT.md §6). GitHub Pages cannot set response headers,
   so every page in out/ gets a <meta http-equiv="Content-Security-Policy">
   as the first child of <head>, with a SHA-256 hash for each inline script
   on that page (BootScript, JSON-LD, the RSC payload). No 'unsafe-inline'
   for scripts. The directives match public/_headers, minus frame-ancestors,
   which a meta tag cannot set. Fails the build if a page with scripts has
   no <head> to carry the policy. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const pages = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name !== "_next") walk(full);
    } else if (name.endsWith(".html")) pages.push(full);
  }
})(OUT);

const SCRIPT = /<script(\s[^>]*)?>([\s\S]*?)<\/script\b[^>]*>/gi;
let failed = 0;
for (const file of pages) {
  let html = readFileSync(file, "utf8");
  /* Idempotent: drop a policy from an earlier run. */
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/g, "");
  const hashes = new Set();
  for (const [, attrs = "", body] of html.matchAll(SCRIPT)) {
    if (/\ssrc=/.test(attrs) || !body) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://formspree.io",
    "form-action 'self' https://formspree.io",
    "worker-src 'self' blob:",
    "base-uri 'none'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
  if (!/<head[^>]*>/.test(html)) {
    /* A bare verification file (Google Search Console) has no head and no
       script. Anything else without a head is a build fault. */
    if (hashes.size || /<script/i.test(html)) {
      console.error(`csp: scripts but no <head> in ${file}`);
      failed += 1;
    }
    continue;
  }
  html = html.replace(/<head([^>]*)>/, `<head$1><meta http-equiv="Content-Security-Policy" content="${policy}">`);
  writeFileSync(file, html);
}
if (failed) process.exit(1);
console.log(`csp: policy written to ${pages.length} pages`);
