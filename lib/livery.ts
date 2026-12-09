/* Deterministic helmet liveries (PROMPT.md §13). One SVG per project, drawn
   in code from the project's seed: a base tone and pattern from a curated
   palette, "78" on the side, and the red brand stripe every
   helmet shares. A new project gets a livery automatically.

   The same function feeds scripts/assets.ts (files in public/img/helmets/)
   and the pages (inline SVG). The helmet outline here is the Part A
   placeholder: Part B traces it from the fitted helmet's silhouette and
   scripts/render-helmets.ts replaces these with WebP renders. */

/* Type-only: a runtime import of ./projects would carry the whole project
   list and data/github.json into the 3D stage's client chunk. */
import type { LIVERY_PALETTE_COUNT, Project } from "./projects";

/* Every tone is a neutral charcoal or white; red stays the only
   saturated colour. base / pattern / ink ("78" and outlines). */
const PALETTES = [
  ["#f5f5f4", "#cfcfcf", "#0f0f10"],
  ["#0f0f10", "#2d2d30", "#f5f5f4"],
  ["#dadada", "#f5f5f4", "#0f0f10"],
  ["#2d2d30", "#48484c", "#f5f5f4"],
  ["#b0b0b2", "#dadada", "#0f0f10"],
  ["#1a1a1c", "#3e3e42", "#f5f5f4"],
  ["#e8e8e8", "#b0b0b2", "#1a1a1c"],
  ["#626266", "#2d2d30", "#f5f5f4"],
] as const satisfies readonly (readonly [string, string, string])[] & { length: typeof LIVERY_PALETTE_COUNT };
/* (The `satisfies` above fails the build if the two fall out of step.) */

/** A project's base tone, pattern tone and ink ("78"). */
export function liveryColours(project: Pick<Project, "livery">) {
  const [base, tone, ink] = PALETTES[project.livery.palette % PALETTES.length];
  return { base, tone, ink };
}

export const RED = "#e8112d";
export const HELMET_VIEW = { w: 400, h: 340 } as const;
/* Side view, facing right. */
export const HELMET_SHELL =
  "M40 196C40 96 112 28 206 28c92 0 158 62 158 150 0 22-6 38-16 52l-22 62c-4 12-14 20-28 20H150c-62 0-110-48-110-116Z";
export const HELMET_VISOR = "M214 132h142c6 14 8 30 8 46 0 8-1 16-3 22H236c-22 0-40-16-40-36 0-18 6-32 18-32Z";

export function rng(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    return h / 0xffffffff;
  };
}

const PATTERNS = ["stripes", "chevrons", "grid", "circuit", "discs"] as const;

function pattern(kind: (typeof PATTERNS)[number], color: string, rand: () => number): string {
  const out: string[] = [];
  if (kind === "stripes") {
    const step = 28 + Math.floor(rand() * 5) * 4;
    for (let x = -340; x < 400; x += step) out.push(`<path d="M${x} 340 ${x + 340} 0" stroke="${color}" stroke-width="${step / 2}"/>`);
  } else if (kind === "chevrons") {
    const step = 40 + Math.floor(rand() * 4) * 4;
    for (let x = -80; x < 440; x += step) out.push(`<path d="M${x} 20 ${x + 90} 170 ${x} 320" fill="none" stroke="${color}" stroke-width="${step / 3}"/>`);
  } else if (kind === "grid") {
    const step = 24 + Math.floor(rand() * 4) * 4;
    for (let x = 0; x < 400; x += step) out.push(`<path d="M${x} 0V340" stroke="${color}" stroke-width="2"/>`);
    for (let y = 0; y < 340; y += step) out.push(`<path d="M0 ${y}H400" stroke="${color}" stroke-width="2"/>`);
  } else if (kind === "circuit") {
    for (let i = 0; i < 9; i++) {
      const y = 40 + i * 32;
      const x1 = Math.floor(rand() * 10) * 16;
      const x2 = x1 + 64 + Math.floor(rand() * 8) * 16;
      out.push(`<path d="M${x1} ${y}H${x2}l16 16h48" fill="none" stroke="${color}" stroke-width="4"/><circle cx="${x1}" cy="${y}" r="6" fill="${color}"/>`);
    }
  } else {
    for (let i = 0; i < 7; i++) out.push(`<circle cx="${Math.floor(rand() * 25) * 16}" cy="${Math.floor(rand() * 20) * 16}" r="${24 + Math.floor(rand() * 6) * 8}" fill="${color}"/>`);
  }
  return out.join("");
}

/** The SVG for one project's helmet. `id` must be unique on the page. */
export function helmetSvg(
  project: Pick<Project, "slug" | "title" | "livery">,
  id = project.slug,
  /** Decorative copies (a card whose title is already text) carry no label. */
  decorative = false,
): string {
  const [base, tone, ink] = PALETTES[project.livery.palette % PALETTES.length];
  const rand = rng(project.livery.seed);
  const kind = PATTERNS[Math.floor(rand() * PATTERNS.length)];
  const clip = `helmet-${id}-clip`;
  return [
    decorative
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HELMET_VIEW.w} ${HELMET_VIEW.h}" aria-hidden="true" focusable="false">`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HELMET_VIEW.w} ${HELMET_VIEW.h}" role="img" aria-labelledby="helmet-${id}-title"><title id="helmet-${id}-title">${project.title}: helmet livery</title>`,
    `<defs><clipPath id="${clip}"><path d="${HELMET_SHELL}"/></clipPath></defs>`,
    `<g clip-path="url(#${clip})">`,
    `<rect width="${HELMET_VIEW.w}" height="${HELMET_VIEW.h}" fill="${base}"/>`,
    pattern(kind, tone, rand),
    /* The brand stripe, over the crown. */
    `<path d="M150 20C230 20 300 70 320 140" fill="none" stroke="${RED}" stroke-width="14"/>`,
    /* "78", drawn as strokes so no font is needed. */
    `<g fill="none" stroke="${ink}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"><path d="M84 214h44l-28 68"/><path d="M168 248c-16 0-22-8-22-17s8-17 22-17 22 8 22 17-6 17-22 17Zm0 0c-18 0-26 8-26 18s10 18 26 18 26-8 26-18-8-18-26-18Z"/></g>`,
    `</g>`,
    `<path d="${HELMET_VISOR}" fill="#080808"/>`,
    `</svg>`,
  ].join("");
}

