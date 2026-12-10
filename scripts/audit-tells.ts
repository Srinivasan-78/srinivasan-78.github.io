/* The tell audit (PROMPT.md §7, §17). Reads the built site in out/ and
   fails on anything that would make it read as generated or break a hard
   rule:

     npm run build && npm run audit

   CSS (every stylesheet in the build):
     fonts other than the two families · easings outside the pair ·
     :hover outside (hover: hover) and (pointer: fine) · will-change left in
     static CSS · scale(0) starts · UI transitions over 300 ms · animated
     layout properties · gradient text · glows outside the start lights ·
     font sizes and spacing outside the tokens · 100vh
   HTML (the rendered <body> of every page, with <script>, <style> and
   <head> removed, so serialised data never matches):
     emoji and flag code points · em dashes · straight quotes · banned
     words · href="#" and empty links · a sentence of 8+ words twice on one
     page · third-party scripts, styles, fonts, images or frames · more
     than the three eyebrow uses
   Project:
     banned dependencies · the full `echarts` import · analytics strings ·
     storage keys outside the five s78-* keys

   Not covered here because they need a browser: computed font weights,
   centred paragraphs over three lines, per-viewport accent area and
   contrast. scripts/scroll-audit.ts covers those.

   The verbatim recommendation (any <blockquote>) and <code> are exempt
   from the copy checks: a quotation is never edited (rule 1).

   Writes .cache/audit-tells.json for the pit wall and exits 1 on a tell. */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

const OUT = "out";
if (!existsSync(OUT)) {
  console.error("audit-tells: out/ is missing; run the build first");
  process.exit(1);
}

const tells: { rule: string; where: string; what: string }[] = [];
const tell = (rule: string, where: string, what: string) =>
  tells.push({ rule, where, what: what.replace(/\s+/g, " ").slice(0, 160) });

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
const files = walk(OUT);

/* ------------------------------------------------------------------
   CSS
   ------------------------------------------------------------------ */
type Decl = {
  prop: string;
  value: string;
  selector: string;
  context: string[];
};

/* A small recursive parser: enough for minified, comment-free build CSS.
   Returns every declaration with its selector and the at-rules around it. */
function parse(css: string): Decl[] {
  const decls: Decl[] = [];
  const block = (text: string, selector: string, context: string[]) => {
    let i = 0;
    let start = 0;
    let quote = "";
    let paren = 0;
    while (i < text.length) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = "";
      } else if (c === '"' || c === "'") quote = c;
      else if (c === "(") paren++;
      else if (c === ")") paren--;
      else if (c === ";" && !paren) {
        declaration(text.slice(start, i), selector, context);
        start = i + 1;
      } else if (c === "{" && !paren) {
        const prelude = text.slice(start, i).trim();
        let depth = 1;
        let j = i + 1;
        for (; j < text.length && depth; j++) {
          if (text[j] === "{") depth++;
          else if (text[j] === "}") depth--;
        }
        const body = text.slice(i + 1, j - 1);
        if (prelude.startsWith("@"))
          block(body, selector, [...context, prelude]);
        else
          block(body, selector ? `${selector} ${prelude}` : prelude, context);
        i = j - 1;
        start = j;
      }
      i++;
    }
    declaration(text.slice(start), selector, context);
  };
  const declaration = (raw: string, selector: string, context: string[]) => {
    const at = raw.indexOf(":");
    if (at < 0 || !selector) return;
    const prop = raw.slice(0, at).trim().toLowerCase();
    if (!/^[-a-z]+$/.test(prop)) return;
    decls.push({ prop, value: raw.slice(at + 1).trim(), selector, context });
  };
  block(css.replace(/\/\*[\s\S]*?\*\//g, ""), "", []);
  return decls;
}

const css = files
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(f, "utf8"));
const decls = css.flatMap(parse);
/* Tailwind's preflight and theme layers ship defaults for elements and
   utilities the site never uses; only the site's own rules are judged. */
const own = decls.filter(
  (d) =>
    !d.context.some((c) =>
      /^@layer (base|theme|properties|utilities)\b/.test(c),
    ) &&
    !d.context.some((c) => c.startsWith("@font-face")) &&
    !d.context.some((c) => c.startsWith("@property")),
);
const inPrint = (d: Decl) =>
  d.context.some((c) => /^@media[^{]*\bprint\b/.test(c));
const inHover = (d: Decl) =>
  d.context.some((c) => /hover:\s*hover/.test(c) && /pointer:\s*fine/.test(c));
const at = (d: Decl) =>
  `${d.selector}${d.context.length ? `  [${d.context.join(" > ")}]` : ""}`;

const FONT_OK =
  /^(var\(--font-[a-z-]+(,.*)?\)|inherit|initial|unset|titillium web|titillium web fallback|mona|mona fallback|mona sans|system-ui|sans-serif|-apple-system|blinkmacsystemfont)$/i;
const TIMING_PROPS = new Set([
  "transition",
  "transition-timing-function",
  "animation",
  "animation-timing-function",
]);
const LAYOUT_PROPS =
  /(?<![-\w])(width|height|top|left|right|bottom|margin|padding|inset)(?![-\w])/;
const SPACING_PROPS =
  /^(margin|padding|gap|row-gap|column-gap)(-(top|right|bottom|left|block|inline|block-start|block-end|inline-start|inline-end))?$/;
/* Hairlines, optical nudges and the browser's own units are not spacing
   tokens: 0, 1px, 2px, em, %, and anything computed from a token. */
const SPACING_OK =
  /^(0|auto|1px|2px|-1px|-2px|[\d.]+em|-?[\d.]+%|inherit|initial|unset)$/;
/* Deliberate exceptions, each with its reason. */
const ALLOW = {
  /* §7: the one permitted layout animation, disclosure height to auto. */
  layout: /::details-content|\.drawer|\.pit-detail|\.field__error/,
  /* A constant-speed loop cannot ease. */
  linear: /\.marquee/,
  /* §7: the only glows on the site are light sources (the start lights). */
  glow: /\.gantry|\.loader|\.egg/,
  /* §12: form controls compute to at least 16 px so iOS never zooms. */
  fontSize: /^input,select,textarea$/,
};

for (const d of own) {
  const where = at(d);
  if (d.prop === "font-family" || d.prop === "font") {
    const families =
      d.prop === "font"
        ? []
        : d.value.split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""));
    for (const family of families)
      if (!FONT_OK.test(family))
        tell("font outside the two families", where, d.value);
  }
  if (TIMING_PROPS.has(d.prop)) {
    const bare = d.value
      .replace(/var\([^)]*\)/g, "")
      .replace(/cubic-bezier\([^)]*\)|steps\([^)]*\)/g, "");
    const keyword = bare.match(
      /(?<![-\w])(ease-in-out|ease-in|ease-out|ease|linear)(?![-\w(])/,
    );
    if (keyword && !(keyword[1] === "linear" && ALLOW.linear.test(d.selector)))
      tell("easing outside the pair", where, `${d.prop}: ${d.value}`);
    if (/cubic-bezier\(/.test(d.value))
      tell(
        "easing outside the pair",
        where,
        `${d.prop}: ${d.value} (use the --ease tokens)`,
      );
  }
  if (d.prop === "transition" || d.prop === "transition-duration") {
    for (const m of d.value.matchAll(/(?<![\w.-])([\d.]+)(ms|s)\b/g)) {
      const ms = Number(m[1]) * (m[2] === "s" ? 1000 : 1);
      if (ms > 300)
        tell("UI transition over 300 ms", where, `${d.prop}: ${d.value}`);
    }
  }
  if (
    (d.prop === "transition" || d.prop === "transition-property") &&
    !ALLOW.layout.test(d.selector)
  ) {
    const named = d.value.replace(/var\([^)]*\)|cubic-bezier\([^)]*\)/g, "");
    if (LAYOUT_PROPS.test(named) || /(?<![-\w])all(?![-\w])/.test(named))
      tell("animated layout property", where, `${d.prop}: ${d.value}`);
  }
  if (/:hover/.test(d.selector) && !inHover(d))
    tell(
      ":hover outside the hover media query",
      where,
      `${d.prop}: ${d.value}`,
    );
  if (d.prop === "will-change")
    tell("will-change in static CSS", where, d.value);
  if (
    /scale\(\s*0\s*\)|(?:^|\s)scale:\s*0\b/.test(`${d.prop}: ${d.value}`) &&
    (d.prop === "transform" || d.prop === "scale")
  )
    tell("scale(0) start", where, `${d.prop}: ${d.value}`);
  if (
    (d.prop === "background-clip" || d.prop === "-webkit-background-clip") &&
    /text/.test(d.value)
  )
    tell("gradient text", where, d.value);
  if (
    /blur\(/.test(d.value) &&
    (d.prop === "filter" || d.prop === "backdrop-filter") &&
    !ALLOW.glow.test(d.selector)
  )
    tell("blur outside the start lights", where, `${d.prop}: ${d.value}`);
  /* A drop shadow in the shadow token is a shadow; any other colour is a glow. */
  if (
    /drop-shadow\(/.test(d.value) &&
    !/var\(--shadow\)/.test(d.value) &&
    !ALLOW.glow.test(d.selector)
  )
    tell("glow outside the start lights", where, `${d.prop}: ${d.value}`);
  if (/(?<![\w.])100vh\b/.test(d.value))
    tell("100vh (use svh or dvh)", where, `${d.prop}: ${d.value}`);
  if (inPrint(d)) continue;
  if (
    d.prop === "font-size" &&
    !ALLOW.fontSize.test(d.selector) &&
    /(?<![\w.-])[\d.]+(px|rem|pt)\b/.test(d.value.replace(/var\([^)]*\)/g, ""))
  )
    tell("font size outside the tokens", where, d.value);
  if (SPACING_PROPS.test(d.prop)) {
    const literal = d.value
      .replace(/(var|env|calc|max|min|clamp)\((?:[^()]|\([^()]*\))*\)/g, "")
      .split(/\s+/)
      .filter((v) => v && v !== "!important" && !SPACING_OK.test(v));
    if (literal.length)
      tell("spacing outside the tokens", where, `${d.prop}: ${d.value}`);
  }
}

/* ------------------------------------------------------------------
   HTML
   ------------------------------------------------------------------ */
const BANNED =
  /\b(delv(e|es|ed|ing)|leverag(e|es|ed|ing)|seamless(ly)?|robust(ly|ness)?|supercharg(e|es|ed|ing)|unlock(s|ed|ing)?|elevat(e|es|ed|ing)|in today[’']s fast-paced world)\b/i;
const EMOJI = /\p{Emoji_Presentation}|[\u{1F1E6}-\u{1F1FF}]|️/u;
const ORIGIN = "https://srinidevops.com";
/* Strip until nothing changes, so a removal can't join two halves into a
   new match (CodeQL js/incomplete-multi-character-sanitization). */
const strip = (s: string, re: RegExp, by = "") => {
  for (let prev = ""; prev !== s; ) {
    prev = s;
    s = s.replace(re, by);
  }
  return s;
};
const TAG = /<[^>]*>/g;
/* &amp; last, so "&amp;lt;" decodes to "&lt;" and not "<". */
const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&amp;/g, "&");
const sameOrigin = (url: string) => {
  try {
    return new URL(url).origin === ORIGIN;
  } catch {
    return false;
  }
};

const pages = files.filter((f) => f.endsWith(".html"));
let eyebrowKinds = new Set<string>();
for (const file of pages) {
  const where = `/${relative(OUT, file).replaceAll("\\", "/")}`;
  const html = readFileSync(file, "utf8");
  const body = strip(
    html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? "",
    /<(script|style|noscript|template)\b[\s\S]*?<\/\1\b[^>]*>/gi,
  );

  for (const m of html.matchAll(
    /<(script|img|iframe|link|source|video|audio)\b[^>]*?\b(?:src|href|srcset)="(https?:\/\/[^"]+)"[^>]*>/g,
  )) {
    const [tag, kind, url] = m;
    if (sameOrigin(url)) continue;
    if (
      kind === "link" &&
      !/rel="(stylesheet|preload|preconnect|dns-prefetch|modulepreload|prefetch)"/.test(
        tag,
      )
    )
      continue;
    tell("third-party request", where, `<${kind}> ${url}`);
  }
  for (const m of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const [, attrs, inner] = m;
    if (/\bhref="#?"/.test(attrs) || !/\bhref=/.test(attrs))
      tell('href="#" or missing href', where, `<a${attrs}>`);
    const label = decode(strip(inner, TAG)).trim();
    if (
      !label &&
      !/aria-label="[^"]+"/.test(attrs) &&
      !/<img[^>]+alt="[^"]+"/.test(inner)
    )
      tell("empty link", where, `<a${attrs}>`);
  }
  for (const m of body.matchAll(/class="([^"]*\beyebrow\b[^"]*)"/g))
    eyebrowKinds.add(
      m[1]
        .split(/\s+/)
        .filter((c) => c !== "eyebrow")
        .sort()
        .join(".") || "(bare)",
    );

  /* Copy: the visible text, without quotations and code. */
  const copy = body
    .replace(
      /<blockquote[\s\S]*?<\/blockquote>|<code[\s\S]*?<\/code>|<svg[\s\S]*?<\/svg>/g,
      " ",
    )
    .replace(
      /<(p|li|h[1-6]|dt|dd|td|th|figcaption|summary|div|section|br|label|button|caption)\b[^>]*>/g,
      "\n",
    );
  const text = decode(strip(copy, TAG));
  const lines = text
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  for (const line of lines) {
    if (EMOJI.test(line)) tell("emoji or flag", where, line);
    if (line.includes("—")) tell("em dash", where, line);
    if (/["']/.test(line) && !/TODO\(srini\)/.test(line))
      tell("straight quote", where, line);
    const banned = line.match(BANNED);
    if (banned) tell(`banned word "${banned[0]}"`, where, line);
  }
  const seen = new Map<string, number>();
  for (const line of lines) {
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      if (sentence.split(/\s+/).length < 8) continue;
      seen.set(sentence, (seen.get(sentence) ?? 0) + 1);
    }
  }
  for (const [sentence, count] of seen)
    if (count > 1)
      tell("sentence repeated on one page", where, `${count}× ${sentence}`);
}
/* §7: only three eyebrows on the site: the hero eyebrow, "Latest ship" and
   the image captions. */
if (eyebrowKinds.size > 3)
  tell("more than three eyebrow uses", "site", [...eyebrowKinds].join(" | "));

/* ------------------------------------------------------------------
   Project
   ------------------------------------------------------------------ */
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
for (const name of ["animejs", "motion", "framer-motion"])
  if (pkg.dependencies?.[name] || pkg.devDependencies?.[name])
    tell("banned dependency", "package.json", name);

const source = ["app", "components", "lib"]
  .flatMap(walk)
  .filter((f) => /\.(ts|tsx)$/.test(f));
for (const file of source) {
  const code = readFileSync(file, "utf8");
  if (/from\s+["']echarts["']|import\(\s*["']echarts["']\s*\)/.test(code))
    tell("full echarts import", file, 'import from "echarts"');
  for (const m of code.matchAll(
    /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*["'`]([^"'`]+)["'`]/g,
  )) {
    if (!/^s78-(mute|best|lite|visit|hint)$/.test(m[1]))
      tell("storage key outside the five", file, m[1]);
  }
  if (/document\.cookie/.test(code))
    tell("cookie access", file, "document.cookie");
}
const scripts = files.filter((f) => f.endsWith(".js") && !f.endsWith("sw.js"));
for (const file of [...scripts, ...pages]) {
  const hit = readFileSync(file, "utf8").match(
    /plausible\.io|googletagmanager|google-analytics|gtag\(|hotjar|segment\.com\/analytics|clarity\.ms/i,
  );
  if (hit)
    tell("analytics", `/${relative(OUT, file).replaceAll("\\", "/")}`, hit[0]);
}

/* ------------------------------------------------------------------
   Report
   ------------------------------------------------------------------ */
const byRule = new Map<string, typeof tells>();
for (const t of tells) byRule.set(t.rule, [...(byRule.get(t.rule) ?? []), t]);
for (const [rule, list] of byRule) {
  console.log(`\n${rule} (${list.length})`);
  for (const t of list.slice(0, 12))
    console.log(`  ${t.where}\n      ${t.what}`);
  if (list.length > 12) console.log(`  … ${list.length - 12} more`);
}
const detail = tells.length
  ? `${tells.length} tells across ${byRule.size} rules.`
  : `0 tells in ${pages.length} pages and ${css.length} stylesheets.`;
mkdirSync(".cache", { recursive: true });
writeFileSync(
  join(".cache", "audit-tells.json"),
  `${JSON.stringify({ ok: tells.length === 0, detail }, null, 2)}\n`,
);
console.log(`\naudit-tells: ${detail}`);
process.exit(tells.length ? 1 : 0);
