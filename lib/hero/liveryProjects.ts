/* Project liveries (v14; being replaced in round 2). Imported by
   scripts/assets.ts, the render harness and lib/hero/liveryTexture.ts,
   never by the home page's own chunks. */

import { HELMET_SHELL, HELMET_VIEW, HELMET_VISOR, RED, rng } from "../livery";
import type { Project } from "../projects";

/* Interim (round 2): the slugs in lib/projects.ts order, so this file no
   longer imports the 90 KB project list and can load in a client chunk. */
const PROJECTS = [
  "self-healing-deployment", "pdf-tools", "vfactor-solutions", "multi-cloud-free-tier-platform", "multi-ai-toolkit",
  "repo2graph", "tokenmiser", "pennywright", "authormark-watch", "cairn", "zim-assistant", "simple-actions",
  "doc2md-action", "wix-installer-template", "brainrot-study", "minecraft-server-setup", "pi-image-tools",
  "matter-test-harness-image-builder", "imgautomation", "azure-pipeline-trigger", "pi-image-shrink",
  "local-photo-browser", "speedtestdd",
].map((slug) => ({ slug, livery: { seed: slug, palette: 0 } }));


/* v14 (PROMPT.md top block): every project helmet has its own livery and
   number placement, so no two read alike at thumbnail size. A livery is a
   spec: a base tone, one side pattern, a crown stripe system, a red brand
   mark, the "78" (position, size, style), a small project glyph and a visor
   tint. The featured projects (the home wall) are tuned by hand; any other
   project's spec is derived from its seed, skipping a base and pattern pair
   another helmet already wears.

   Palette: off-white, silver, charcoal and graphite (neutral greys only),
   with red #E8112D only on the livery's brand stripe, which takes one form
   per helmet (crown stripe, twin crown pins, a pinline on the pattern's
   edge, a chin bar or a rear stripe) and stays a thin line (§7, §14).

   The same spec draws the flat side view (public/img/helmets/<slug>.svg)
   and the 3D helmet: the side view is projected on both cheeks
   (lib/hero/liveryTexture.ts) and the crown stripes, base tone and visor
   tint go to the shader (celHelmet's options), so the two always agree. */

export type BaseKey = "white" | "silver" | "charcoal" | "graphite";
export type PatternKind =
  | "sash"
  | "twin"
  | "chevrons"
  | "pinstripes"
  | "halftone"
  | "checker"
  | "split"
  | "swoosh"
  | "blocks"
  | "carbon"
  | "scan"
  | "circuit"
  | "speed"
  | "rings";
export type RedKind = "crown" | "crown-twin" | "pin" | "chin" | "rear";
export type NumberAt = "cheek" | "big" | "high" | "mid" | "chin" | "rear";
export type NumberStyle = "solid" | "slim" | "outline" | "plate";
export type GlyphKind = keyof typeof GLYPHS;

type Tones = { base: string; ink: string; tone: string; soft: string };
const BASES: Record<BaseKey, Tones> = {
  white: { base: "#f5f5f4", ink: "#0f0f10", tone: "#1a1a1c", soft: "#b0b0b2" },
  silver: { base: "#b0b0b2", ink: "#0f0f10", tone: "#1a1a1c", soft: "#f5f5f4" },
  charcoal: { base: "#3e3e42", ink: "#f5f5f4", tone: "#f5f5f4", soft: "#1a1a1c" },
  graphite: { base: "#1a1a1c", ink: "#f5f5f4", tone: "#f5f5f4", soft: "#48484c" },
};
const VISORS = { dark: "#080808", graphite: "#1f1f22", smoke: "#3a3a3e" } as const;

export type LiverySpec = {
  base: BaseKey;
  pattern: PatternKind;
  /** Use the soft tone for the pattern instead of the strong one. */
  softPattern?: boolean;
  red: RedKind;
  /** A non-red stripe over the crown, in the pattern tone. */
  crownTone?: boolean;
  number: { at: NumberAt; style: NumberStyle };
  glyph: GlyphKind;
  visor: keyof typeof VISORS;
};

/* The home wall's helmets, tuned by hand: fourteen patterns, four bases,
   six number positions, no pair alike. */
const FEATURED: Record<string, LiverySpec> = {
  repo2graph: { base: "white", pattern: "circuit", red: "crown", number: { at: "cheek", style: "solid" }, glyph: "graph", visor: "dark" },
  "self-healing-deployment": { base: "graphite", pattern: "sash", red: "pin", number: { at: "high", style: "outline" }, glyph: "loop", visor: "smoke" },
  "doc2md-action": { base: "white", pattern: "split", red: "pin", number: { at: "big", style: "outline" }, glyph: "doc", visor: "dark" },
  cairn: { base: "silver", pattern: "rings", red: "crown-twin", number: { at: "mid", style: "solid" }, glyph: "cairn", visor: "graphite" },
  pennywright: { base: "charcoal", pattern: "halftone", red: "rear", number: { at: "chin", style: "solid" }, glyph: "coin", visor: "dark" },
  tokenmiser: { base: "white", pattern: "scan", red: "chin", crownTone: true, number: { at: "big", style: "slim" }, glyph: "token", visor: "graphite" },
  "authormark-watch": { base: "graphite", pattern: "pinstripes", softPattern: true, red: "crown", number: { at: "mid", style: "plate" }, glyph: "eye", visor: "dark" },
  "multi-cloud-free-tier-platform": { base: "silver", pattern: "swoosh", red: "pin", number: { at: "high", style: "solid" }, glyph: "cloud", visor: "dark" },
  "vfactor-solutions": { base: "white", pattern: "chevrons", red: "pin", number: { at: "chin", style: "solid" }, glyph: "vee", visor: "smoke" },
  "pdf-tools": { base: "charcoal", pattern: "blocks", red: "crown", number: { at: "cheek", style: "solid" }, glyph: "pages", visor: "dark" },
  "minecraft-server-setup": { base: "silver", pattern: "checker", red: "chin", crownTone: true, number: { at: "rear", style: "plate" }, glyph: "grid", visor: "dark" },
  "brainrot-study": { base: "graphite", pattern: "speed", red: "pin", number: { at: "cheek", style: "slim" }, glyph: "wave", visor: "graphite" },
  "multi-ai-toolkit": { base: "white", pattern: "twin", red: "pin", number: { at: "high", style: "plate" }, glyph: "tiles", visor: "dark" },
  "azure-pipeline-trigger": { base: "charcoal", pattern: "carbon", red: "chin", number: { at: "big", style: "outline" }, glyph: "bolt", visor: "smoke" },
};

/* One simple glyph per project, tied to what it does; never a real logo. */
const PROJECT_GLYPHS: Record<string, GlyphKind> = {
  "zim-assistant": "book",
  "simple-actions": "play",
  "wix-installer-template": "box",
  "pi-image-tools": "card",
  "matter-test-harness-image-builder": "flask",
  imgautomation: "frame",
  "pi-image-shrink": "shrink",
  "local-photo-browser": "camera",
  speedtestdd: "gauge",
};

const PATTERN_KINDS: readonly PatternKind[] = [
  "sash", "twin", "chevrons", "pinstripes", "halftone", "checker", "split",
  "swoosh", "blocks", "carbon", "scan", "circuit", "speed", "rings",
];
const BASE_KEYS: readonly BaseKey[] = ["white", "silver", "charcoal", "graphite"];
const NUMBER_ATS: readonly NumberAt[] = ["cheek", "big", "high", "mid", "chin", "rear"];
const NUMBER_STYLES: readonly NumberStyle[] = ["solid", "slim", "outline", "plate"];
/* Patterns with an edge a red pinline can follow. */
const PINNED = new Set<PatternKind>(["sash", "twin", "chevrons", "split", "swoosh", "speed"]);

let specs: Map<string, LiverySpec> | null = null;

/** Every project's spec: the featured ones as tuned, the rest derived in
    project order, each from its own seed. */
function allSpecs(): Map<string, LiverySpec> {
  if (specs) return specs;
  const map = new Map<string, LiverySpec>();
  for (const p of PROJECTS) if (FEATURED[p.slug]) map.set(p.slug, FEATURED[p.slug]);
  for (const p of PROJECTS) if (!map.has(p.slug)) map.set(p.slug, derive(p, [...map.values()]));
  specs = map;
  return map;
}

function derive(project: Pick<Project, "slug" | "livery">, taken: LiverySpec[]): LiverySpec {
  const rand = rng(`${project.livery.seed}:v14`);
  const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const count = (f: (s: LiverySpec) => boolean) => taken.filter(f).length;
  /* A pattern used at most twice in all, and a second time only in the
     other lightness (a dark helmet reuses a light one's pattern, never a
     dark one's), so a reused pattern still reads as another helmet. */
  const dark = (b: BaseKey) => b === "charcoal" || b === "graphite";
  /* Fisher-Yates, never sort() with a random comparator: its result
     differs between engines, and Node (the SVGs) and Chromium (the
     renders) must agree. */
  const shuffle = <T>(list: readonly T[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const order = shuffle(PATTERN_KINDS);
  let pattern = order[0];
  let allowed: BaseKey[] = [...BASE_KEYS];
  for (const k of order) {
    const users = taken.filter((s) => s.pattern === k);
    const ok = BASE_KEYS.filter((b) => users.every((s) => dark(s.base) !== dark(b)));
    if (users.length < 2 && ok.length) {
      pattern = k;
      allowed = ok;
      break;
    }
  }
  /* Of those, the base least used so far (ties broken by the seed), so the
     tones stay balanced across the wall. */
  const tie = shuffle(allowed);
  const base = tie.reduce((best, k) => (count((s) => s.base === k) < count((s) => s.base === best) ? k : best));
  /* A number position and style pair no other helmet of this pattern or
     base uses; thin numerals only on a calm pattern. */
  const busy = new Set<PatternKind>(["pinstripes", "halftone", "checker", "scan", "speed", "carbon", "circuit"]);
  const styles = NUMBER_STYLES.filter((st) => !(busy.has(pattern) && st === "slim"));
  let at = pick(NUMBER_ATS);
  let style = pick(styles);
  for (let i = 0; i < 24 && taken.some((s) => s.number.at === at && (s.pattern === pattern || s.base === base) && s.number.style === style); i++) {
    at = pick(NUMBER_ATS);
    style = pick(styles);
  }
  /* The red mark never sits on the number. */
  const reds = (PINNED.has(pattern) ? (["pin", "crown", "chin"] as RedKind[]) : (["crown", "crown-twin", "chin", "rear"] as RedKind[])).filter(
    (k) => !(k === "chin" && at === "chin") && !(k === "rear" && at === "rear"),
  );
  return {
    base,
    pattern,
    softPattern: rand() < 0.25,
    red: pick(reds),
    crownTone: rand() < 0.4,
    number: { at, style },
    glyph: PROJECT_GLYPHS[project.slug] ?? "ring",
    visor: pick(Object.keys(VISORS) as (keyof typeof VISORS)[]),
  };
}

/** A project's livery spec (deterministic). */
export function liverySpec(project: Pick<Project, "slug" | "livery">): LiverySpec {
  return allSpecs().get(project.slug) ?? derive(project, [...allSpecs().values()]);
}

const RED_DARK = "#c8102e";

/** What the 3D shader needs beyond the side view: the shell's base tone,
    the visor tint and up to three crown stripes (helmet units: centre x
    and half width). */
export function liveryPaint(project: Pick<Project, "slug" | "livery">) {
  const spec = liverySpec(project);
  const t = BASES[spec.base];
  const tone = spec.softPattern ? t.soft : t.tone;
  const stripes: { x: number; w: number; colour: string }[] = [];
  if (spec.crownTone) stripes.push({ x: 0, w: 0.07, colour: tone });
  if (spec.red === "crown") stripes.push({ x: 0, w: spec.crownTone ? 0.014 : 0.028, colour: RED });
  if (spec.red === "crown-twin") stripes.push({ x: -0.055, w: 0.011, colour: RED }, { x: 0.055, w: 0.011, colour: RED });
  return { base: t.base, visor: VISORS[spec.visor], stripes };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- the "78" ---------- */

/* The "78" as strokes in a 110 × 70 box (no font needed). */
const NUM = '<path d="M0 0h44l-28 68"/><path d="M84 34c-16 0-22-8-22-17s8-17 22-17 22 8 22 17-6 17-22 17Zm0 0c-18 0-26 8-26 18s10 18 26 18 26-8 26-18-8-18-26-18Z"/>';
/** Centre and scale of the "78" per position, in the 400 × 340 side view
    (facing right: the back is x 40, the visor x 196 to 364, y 132 to 200).
    Kept off the faded front, back and crown so it reads on the 3D cheek. */
const NUMBER_BOX: Record<NumberAt, { x: number; y: number; s: number }> = {
  cheek: { x: 150, y: 250, s: 1 },
  big: { x: 150, y: 246, s: 1.3 },
  high: { x: 140, y: 112, s: 0.78 },
  mid: { x: 140, y: 172, s: 0.82 },
  chin: { x: 262, y: 252, s: 0.74 },
  rear: { x: 112, y: 176, s: 0.62 },
};
/* Where the glyph goes, clear of the number. */
const GLYPH_AT: Record<NumberAt, { x: number; y: number; s: number }> = {
  cheek: { x: 128, y: 120, s: 1.2 },
  big: { x: 128, y: 112, s: 1.2 },
  high: { x: 240, y: 256, s: 1.3 },
  mid: { x: 160, y: 262, s: 1.3 },
  chin: { x: 136, y: 150, s: 1.3 },
  rear: { x: 196, y: 258, s: 1.3 },
};

function numberMark(spec: LiverySpec, t: Tones, cx: number) {
  const b = NUMBER_BOX[spec.number.at];
  const tr = `translate(${r1(cx - 55 * b.s)} ${r1(b.y - 35 * b.s)}) scale(${b.s})`;
  const g = (stroke: string, width: number) => `<g stroke="${stroke}" stroke-width="${width}">${NUM}</g>`;
  const open = `<g transform="${tr}" fill="none" stroke-linejoin="round" stroke-linecap="round">`;
  switch (spec.number.style) {
    case "slim":
      return `${open}${g(t.base, 18)}${g(t.ink, 7)}</g>`;
    case "outline":
      return `${open}${g(t.base, 30)}${g(t.ink, 20)}${g(t.base, 8)}</g>`;
    case "plate":
      return `${open}<rect x="-24" y="-22" width="158" height="114" rx="28" fill="${t.ink}" stroke="${t.base}" stroke-width="8"/>${g(t.base, 12)}</g>`;
    default:
      return `${open}${g(t.base, 22)}${g(t.ink, 12)}</g>`;
  }
}

/* ---------- the glyphs (40 × 40, stroked; dots are filled) ---------- */

const GLYPHS = {
  graph: { d: "M8 31 20 9l13 17Z", dots: [[8, 31], [20, 9], [33, 26]] },
  loop: { d: "M33 22a13 13 0 1 1-5-11M29 4v8h-8", dots: [] },
  doc: { d: "M9 4h16l9 9v23H9ZM25 4v9h9M15 22h12M15 29h8", dots: [] },
  cairn: { d: "M6 33c0-6 28-6 28 0s-28 6-28 0ZM10 21c0-5 20-5 20 0s-20 5-20 0ZM14 10c0-4 12-4 12 0s-12 4-12 0Z", dots: [] },
  coin: { d: "M35 20a15 15 0 1 1-30 0 15 15 0 0 1 30 0ZM20 11v18M15 15h8a3 3 0 0 1 0 6h-6a3 3 0 0 0 0 6h8", dots: [] },
  token: { d: "M20 3 37 20 20 37 3 20ZM20 13l7 7-7 7-7-7Z", dots: [] },
  eye: { d: "M3 20c8-12 26-12 34 0-8 12-26 12-34 0Z", dots: [[20, 20]] },
  cloud: { d: "M11 31h19a7 7 0 0 0 1-14 10 10 0 0 0-19-3 8.5 8.5 0 0 0-1 17Z", dots: [] },
  vee: { d: "M5 7l15 27L35 7M13 7l7 13 7-13", dots: [] },
  pages: { d: "M12 4h20v26H12ZM8 10v26h20M17 12h10M17 18h10M17 24h6", dots: [] },
  grid: { d: "M6 6h28v28H6ZM15.3 6v28M24.7 6v28M6 15.3h28M6 24.7h28", dots: [] },
  wave: { d: "M3 20c3-9 6-9 8.5 0s5.5 9 8.5 0 6-9 8.5 0 5.5 9 8.5 0", dots: [] },
  tiles: { d: "M6 6h12v12H6ZM22 6h12v12H22ZM6 22h12v12H6ZM22 22h12v12H22Z", dots: [] },
  bolt: { d: "M23 3 9 22h10l-3 15 15-20H21Z", dots: [] },
  book: { d: "M20 11c-4-4-10-4-15-3v24c5-1 11-1 15 3 4-4 10-4 15-3V8c-5-1-11-1-15 3Zm0 0v24", dots: [] },
  play: { d: "M12 6l21 14-21 14Z", dots: [] },
  box: { d: "M20 3l15 8v18l-15 8-15-8V11ZM5 11l15 8 15-8M20 19v18", dots: [] },
  card: { d: "M11 4h13l6 6v26H11ZM16 4v6M20 4v6M24 6v4", dots: [] },
  flask: { d: "M15 4h10M17 4v11L7 35h26L23 15V4M11 27h18", dots: [] },
  frame: { d: "M4 8h32v24H4ZM4 29l10-10 8 8 5-5 9 9", dots: [[28, 15]] },
  shrink: { d: "M5 5l10 10M15 7v8H7M35 35 25 25M25 33v-8h8M35 5 25 15M25 7v8h8M5 35l10-10M7 25h8v8", dots: [] },
  camera: { d: "M4 13h8l3-5h10l3 5h8v20H4ZM26 22a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z", dots: [] },
  gauge: { d: "M5 31a15 15 0 1 1 30 0M20 31l8-11", dots: [[20, 31]] },
  ring: { d: "M34 20a14 14 0 1 1-28 0 14 14 0 0 1 28 0Z", dots: [[20, 20]] },
} satisfies Record<string, { d: string; dots: number[][] }>;

function glyphMark(spec: LiverySpec, t: Tones, cx: number) {
  const at = GLYPH_AT[spec.number.at];
  const g = GLYPHS[spec.glyph];
  const tr = `translate(${r1(cx - 20 * at.s)} ${r1(at.y - 20 * at.s)}) scale(${at.s})`;
  const dots = (fill: string, r: number) => g.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join("");
  return `<g transform="${tr}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${g.d}" stroke="${t.base}" stroke-width="10"/>${dots(t.base, 7.5)}<path d="${g.d}" stroke="${t.ink}" stroke-width="3.5"/>${dots(t.ink, 4)}</g>`;
}

/* ---------- the side patterns ---------- */

/** A straight band from (x1, y1) to (x2, y2), w wide, as a polygon. */
function band(x1: number, y1: number, x2: number, y2: number, w: number, offset = 0) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = (y2 - y1) / len;
  const ny = -(x2 - x1) / len;
  const a = offset - w / 2;
  const b = offset + w / 2;
  const p = (x: number, y: number, k: number) => `${r1(x + nx * k)} ${r1(y + ny * k)}`;
  return `M${p(x1, y1, a)} ${p(x2, y2, a)} ${p(x2, y2, b)} ${p(x1, y1, b)}Z`;
}

function sidePattern(spec: LiverySpec, t: Tones, rand: () => number, id: string): { art: string; pin: string } {
  const c = spec.softPattern ? t.soft : t.tone;
  const out: string[] = [];
  let pin = "";
  switch (spec.pattern) {
    case "sash": {
      out.push(`<path d="${band(60, 360, 300, 0, 84)}" fill="${c}"/>`);
      pin = `<path d="${band(60, 360, 300, 0, 8, -52)}" fill="${RED}"/>`;
      break;
    }
    case "twin": {
      const arc = (y: number) => `M20 ${y}C140 ${y - 12} 260 ${y - 10} 390 ${y + 6}`;
      out.push(`<path d="${arc(206)}" fill="none" stroke="${c}" stroke-width="20"/><path d="${arc(240)}" fill="none" stroke="${c}" stroke-width="20"/>`);
      pin = `<path d="${arc(223)}" fill="none" stroke="${RED}" stroke-width="5"/>`;
      break;
    }
    case "chevrons": {
      for (const x of [40, 92, 144]) out.push(`<path d="M${x} 40 ${x + 84} 190 ${x} 340" fill="none" stroke="${c}" stroke-width="22"/>`);
      pin = `<path d="M188 40 272 190 188 340" fill="none" stroke="${RED}" stroke-width="7"/>`;
      break;
    }
    case "pinstripes": {
      for (let y = 66; y < 340; y += 14) out.push(`M0 ${y}H400`);
      return { art: `<path d="${out.join("")}" stroke="${c}" stroke-width="4"/>`, pin };
    }
    case "halftone": {
      /* Dots that shrink from the back to nothing at the visor. */
      const step = 18;
      for (let row = 0, y = 30; y < 340; y += step * 0.87, row++) {
        for (let x = 30 + (row % 2) * (step / 2); x < 330; x += step) {
          const k = Math.min(1, Math.max(0, (300 - x) / 230));
          const rad = 7.6 * k;
          if (rad >= 1.2) out.push(`<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rad)}"/>`);
        }
      }
      return { art: `<g fill="${c}">${out.join("")}</g>`, pin };
    }
    case "checker": {
      /* A chequer that breaks up toward the front. */
      const s = 22;
      for (let j = 0; j * s < 340; j++) {
        for (let i = 0; i * s + 30 < 330; i++) {
          const x = 30 + i * s;
          const p = Math.min(1, Math.max(0, (290 - x) / 170));
          if ((i + j) % 2 === 0 && rand() < p) out.push(`M${x} ${j * s}h${s}v${s}h-${s}Z`);
        }
      }
      return { art: `<path d="${out.join("")}" fill="${c}"/>`, pin };
    }
    case "split": {
      const edge = "M0 214C120 210 260 194 400 182";
      out.push(`<path d="${edge}V340H0Z" fill="${c}"/>`);
      pin = `<path d="${edge}" fill="none" stroke="${RED}" stroke-width="7"/>`;
      break;
    }
    case "swoosh": {
      out.push(`<path d="M400 340H0V250C40 250 70 230 84 200 62 150 74 100 112 64 84 140 150 222 400 246Z" fill="${c}"/>`);
      pin = `<path d="M118 50C88 132 154 212 400 232" fill="none" stroke="${RED}" stroke-width="6"/>`;
      break;
    }
    case "blocks": {
      const blocks: [number, number, number, number, string][] = [
        [30, 196, 84, 150, t.tone],
        [124, 272, 96, 80, t.soft],
        [30, 40, 120, 60, t.soft],
        [230, 236, 70, 110, t.tone],
        [164, 62, 40, 40, t.tone],
      ];
      for (const [x, y, w, h, f] of blocks) out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`);
      break;
    }
    case "carbon": {
      /* A 2/2 twill weave over the lower shell, under a clean crown. */
      const p = `${id}-weave`;
      out.push(
        `<defs><pattern id="${p}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="scale(1.5)"><rect width="16" height="16" fill="${t.soft}"/><path d="M0 0h8v4H0ZM8 4h8v4H8ZM4 8h8v4H4ZM12 12h4v4h-4ZM0 12h4v4H0Z" fill="#626266"/></pattern></defs>`,
        `<path d="M0 340V150C100 136 260 120 400 112V340Z" fill="url(#${p})"/>`,
        `<path d="M0 150C100 136 260 120 400 112" fill="none" stroke="${t.ink}" stroke-width="6"/>`,
      );
      break;
    }
    case "scan": {
      /* Bands that thin out going up: a dither ramp. */
      for (let y = 334, k = 0; y > 70; y -= 16, k++) {
        const w = 12 * (1 - k / 17);
        if (w > 1.2) out.push(`<rect x="0" y="${r1(y - w)}" width="400" height="${r1(w)}"/>`);
      }
      return { art: `<g fill="${c}">${out.join("")}</g>`, pin };
    }
    case "circuit": {
      for (let i = 0; i < 8; i++) {
        const y = 60 + i * 34;
        const x1 = 40 + Math.floor(rand() * 6) * 16;
        const x2 = x1 + 64 + Math.floor(rand() * 6) * 16;
        const up = rand() < 0.5 ? -16 : 16;
        out.push(`<path d="M${x1} ${y}H${x2}l16 ${up}h40" fill="none" stroke="${c}" stroke-width="5"/><circle cx="${x1}" cy="${y}" r="8" fill="${c}"/><circle cx="${x2 + 56}" cy="${y + up}" r="5" fill="${c}"/>`);
      }
      break;
    }
    case "speed": {
      /* Streaks from the back, of differing lengths. */
      const ys = [96, 120, 144, 168, 192, 216, 240, 264, 288];
      ys.forEach((y, i) => {
        const len = 70 + Math.floor(rand() * 8) * 24;
        const red = i === 4;
        if (red) pin = `<path d="M20 ${y}H${20 + len + 30}" stroke="${RED}" stroke-width="7" stroke-linecap="round"/>`;
        else out.push(`<path d="M20 ${y}H${20 + len}" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`);
      });
      break;
    }
    case "rings": {
      for (let rad = 70; rad < 420; rad += 38) out.push(`<circle cx="10" cy="330" r="${rad}"/>`);
      return { art: `<g fill="none" stroke="${c}" stroke-width="11">${out.join("")}</g>`, pin };
    }
  }
  return { art: out.join(""), pin };
}

/* ---------- the red brand mark and the crown ---------- */

const CROWN_ARC = "M150 20C230 20 300 70 320 140";

function crownAndRed(spec: LiverySpec, t: Tones, pin: string) {
  const out: string[] = [];
  const tone = spec.softPattern ? t.soft : t.tone;
  if (spec.crownTone) out.push(`<path d="${CROWN_ARC}" fill="none" stroke="${tone}" stroke-width="34"/>`);
  switch (spec.red) {
    case "crown":
      out.push(`<path d="${CROWN_ARC}" fill="none" stroke="${RED}" stroke-width="${spec.crownTone ? 8 : 14}"/>`);
      break;
    case "crown-twin":
      out.push(`<path d="M146 14C230 12 306 64 328 136" fill="none" stroke="${RED}" stroke-width="6"/><path d="M152 38C222 38 284 80 304 142" fill="none" stroke="${RED}" stroke-width="6"/>`);
      break;
    case "pin":
      out.push(pin || `<path d="M232 214H332" stroke="${RED}" stroke-width="8" stroke-linecap="round"/>`);
      break;
    case "chin":
      out.push(`<path d="M232 214H334" stroke="${RED}" stroke-width="8" stroke-linecap="round"/><path d="M246 226H318" stroke="${RED_DARK}" stroke-width="4" stroke-linecap="round"/>`);
      break;
    case "rear":
      out.push(`<path d="M104 52C66 120 66 232 124 300" fill="none" stroke="${RED}" stroke-width="8"/>`);
      break;
  }
  return out.join("");
}

/** The side view's paint (everything inside the shell), as seen from the
    helmet's left (front to the right). `mirror` draws it as seen from the
    right, as a texture: the paint mirrored, the "78" and the glyph redrawn
    at the mirrored spot so they still read. */
function sidePaint(project: Pick<Project, "slug" | "livery">, id: string, mirror = false) {
  const spec = liverySpec(project);
  const t = BASES[spec.base];
  const rand = rng(`${project.livery.seed}:pattern`);
  const { art, pin } = sidePattern(spec, t, rand, id);
  const paint = `<rect width="${HELMET_VIEW.w}" height="${HELMET_VIEW.h}" fill="${t.base}"/>${art}${crownAndRed(spec, t, pin)}`;
  const marks = (cx: (x: number) => number) =>
    glyphMark(spec, t, cx(GLYPH_AT[spec.number.at].x)) + numberMark(spec, t, cx(NUMBER_BOX[spec.number.at].x));
  return mirror
    ? `<g transform="matrix(-1 0 0 1 ${HELMET_VIEW.w} 0)">${paint}</g>${marks((x) => HELMET_VIEW.w - x)}`
    : `${paint}${marks((x) => x)}`;
}

export function projectLiverySvg(project: Pick<Project, "slug" | "title" | "livery">, id: string, decorative: boolean): string {
  const spec = liverySpec(project);
  const clip = `helmet-${id}-clip`;
  return [
    decorative
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HELMET_VIEW.w} ${HELMET_VIEW.h}" aria-hidden="true" focusable="false">`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HELMET_VIEW.w} ${HELMET_VIEW.h}" role="img" aria-labelledby="helmet-${id}-title"><title id="helmet-${id}-title">${project.title}: helmet livery</title>`,
    `<defs><clipPath id="${clip}"><path d="${HELMET_SHELL}"/></clipPath></defs>`,
    `<g clip-path="url(#${clip})">${sidePaint(project, id)}</g>`,
    `<path d="${HELMET_VISOR}" fill="${VISORS[spec.visor]}"/>`,
    `</svg>`,
  ].join("");
}

/** The two side views for the 3D helmet's textures (unclipped, no visor:
    the shader draws the visor). `left` as drawn; `right` mirrored with the
    "78" and glyph reading the right way. */
export function liverySides(project: Pick<Project, "slug" | "livery">) {
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HELMET_VIEW.w} ${HELMET_VIEW.h}" width="${HELMET_VIEW.w}" height="${HELMET_VIEW.h}">`;
  return {
    left: `${open}${sidePaint(project, `${project.slug}-l`)}</svg>`,
    right: `${open}${sidePaint(project, `${project.slug}-r`, true)}</svg>`,
  };
}
