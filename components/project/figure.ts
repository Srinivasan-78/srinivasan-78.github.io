/* FIG. plates for the project spec sheet: the architecture diagram of
   lib/diagram.ts (same steps, same parts, same node language) drawn with
   leader-line callouts, like a figure in a technical regulation.

   The callouts name real components only: an item of the project's `stack`
   whose name appears, as a whole word, in a step's label or body. A stack
   item is never placed on a step that does not mention it, and nothing is
   written that is not in lib/projects.ts. Budget (diagram-craft §3): at
   most two callouts a figure, one in the band above the first row and one
   in the band below the last, so a leader never crosses a connector or
   passes behind a box. Each stack item is called out once per page.

   Built at BUILD time as an SVG string. Two layouts per part, with the
   same callouts: three columns for wide screens and print, one column for
   phones (the leaders then leave each box's free right edge). */
import { diagramParts } from "@/lib/diagram";
import type { Project } from "@/lib/projects";

const NODE_W = 168;
const NODE_H = 72;
const GAP = 32;
const PAD = 16;
/* Room for a callout: the leader's rise plus a 12 px label. */
const BAND = 40;
const CHAR_W = 7;

type Step = Project["architecture"][number];
export type Callout = { step: number; text: string; side: "top" | "bottom" };

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function wrap(text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && (line + " " + word).length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = kept[max - 1].replace(/.{0,2}$/, "…");
    return kept;
  }
  return lines;
}

/** The names a stack item may appear under in prose: "Neo4j / Cypher" → Neo4j, Cypher; "MCP (stdio + HTTP)" → MCP. */
function aliases(item: string): string[] {
  return item
    .replace(/\([^)]*\)/g, "")
    .split(/\s*\/\s*/)
    .map((s) => s.replace(/\s+\d[\d.+x]*$/, "").trim())
    .filter((s) => s.length >= 3);
}

/* A whole-word mention that is not negated ("needs no LLM" names no component). */
function mentions(step: Step, item: string): boolean {
  const text = `${step.label} ${step.body}`;
  return aliases(item).some((a) => {
    const word = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const found = [...text.matchAll(new RegExp(`(^|[^\\w-])${word}(?=$|[^\\w-])`, "gi"))];
    return found.some((m) => !/\b(no|not|without|non)[\s-]+$/i.test(text.slice(0, m.index + m[1].length)));
  });
}

/** Pick the callouts for every part: ≤ 2 per part (one top, one bottom), each stack item once. */
export function planCallouts(project: Pick<Project, "architecture" | "stack">, columns = 3): Callout[][] {
  const used = new Set<string>();
  const parts = diagramParts(project.architecture);
  let offset = 0;
  return parts.map((steps) => {
    const cols = Math.max(1, Math.min(columns, steps.length));
    const rows = Math.ceil(steps.length / cols);
    const top = steps.map((_, i) => i).filter((i) => Math.floor(i / cols) === 0);
    const bottom = steps.map((_, i) => i).filter((i) => Math.floor(i / cols) === rows - 1);
    const out: Callout[] = [];
    const pick = (candidates: number[], side: Callout["side"], skipStep?: number) => {
      for (const i of candidates) {
        if (i === skipStep) continue;
        const item = project.stack.find((s) => !used.has(s) && mentions(steps[i], s));
        if (item) {
          used.add(item);
          out.push({ step: offset + i, text: item, side });
          return i;
        }
      }
      return undefined;
    };
    const t = pick(top, "top");
    pick(bottom.slice().reverse(), "bottom", t);
    offset += steps.length;
    return out;
  });
}

export function figureSvg(
  project: Pick<Project, "slug" | "title" | "architecture">,
  part: number,
  callouts: Callout[],
  { columns, idSuffix }: { columns: number; idSuffix: string },
): string {
  const parts = diagramParts(project.architecture);
  const steps = parts[part] ?? [];
  const offset = parts.slice(0, part).reduce((n, p) => n + p.length, 0);
  const total = project.architecture.length;
  const cols = Math.max(1, Math.min(columns, steps.length));
  const rows = Math.ceil(steps.length / cols);
  const gridW = PAD * 2 + cols * NODE_W + (cols - 1) * GAP;
  const gridH = rows * NODE_H + (rows - 1) * GAP;
  /* A band only on a side that carries a callout. */
  const bandTop = cols > 1 && callouts.some((c) => c.side === "top") ? BAND : 0;
  const bandBottom = cols > 1 && callouts.some((c) => c.side === "bottom") ? BAND : 0;
  const top = bandTop + PAD;
  const id = `fig-${project.slug}-${part + 1}${idSuffix}`;
  const line = 'fill="none" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.5"';
  const leader = 'fill="none" stroke="currentColor" stroke-opacity="0.5" stroke-width="1"';
  const pos = (i: number) => ({ x: PAD + (i % cols) * (NODE_W + GAP), y: top + Math.floor(i / cols) * (NODE_H + GAP) });

  /* Callouts first, so their extent sets the width. Wide: a leader rises
     (or drops) from the box's edge into the band and turns towards its
     label. One column: the side of every box is free, so the leader leaves
     the box's right edge and the label follows it. */
  let width = gridW;
  const marks: string[] = [];
  for (const c of callouts) {
    const i = c.step - offset;
    if (i < 0 || i >= steps.length) continue;
    const { x, y } = pos(i);
    const textW = c.text.length * CHAR_W;
    if (cols === 1) {
      const cy = y + NODE_H / 2;
      const ex = x + NODE_W;
      width = Math.max(width, ex + 22 + textW + PAD);
      marks.push(
        `<circle cx="${ex}" cy="${cy}" r="2.5" fill="currentColor" fill-opacity="0.8"/>`,
        `<path d="M${ex} ${cy}H${ex + 16}" ${leader}/>`,
        `<text x="${ex + 22}" y="${cy + 4}" font-size="12" font-weight="500" fill="currentColor" fill-opacity="0.8">${esc(c.text)}</text>`,
      );
      continue;
    }
    const up = c.side === "top";
    const lx = x + NODE_W - 28;
    const edge = up ? y : y + NODE_H;
    const end = up ? edge - BAND + 10 : edge + BAND - 10;
    /* The label runs right from the elbow unless it would leave the plate. */
    const right = lx + 12 + textW <= gridW - PAD;
    const tx = right ? lx + 12 : lx - 12;
    marks.push(
      `<circle cx="${lx}" cy="${edge}" r="2.5" fill="currentColor" fill-opacity="0.8"/>`,
      `<path d="M${lx} ${edge}V${end}H${right ? lx + 8 : lx - 8}" ${leader}/>`,
      `<text x="${tx}" y="${end + 4}" font-size="12" font-weight="500" fill="currentColor" fill-opacity="0.8"${right ? "" : ' text-anchor="end"'}>${esc(c.text)}</text>`,
    );
  }
  const height = top + gridH + PAD + bandBottom;

  const body: string[] = [];
  steps.forEach((step, i) => {
    const n = offset + i + 1;
    const col = i % cols;
    const { x, y } = pos(i);
    const focal = n === 1 || n === total;
    if (i > 0 && col > 0) {
      const cy = y + NODE_H / 2;
      body.push(`<path d="M${x - GAP} ${cy}H${x - 6}" ${line}/><path d="M${x - 10} ${cy - 4}l4 4-4 4" ${line}/>`);
    } else if (i > 0) {
      const px = PAD + (cols - 1) * (NODE_W + GAP) + NODE_W / 2;
      const py = y - GAP;
      const tx = x + NODE_W / 2;
      const mid = py + GAP / 2;
      body.push(
        cols === 1 ? `<path d="M${tx} ${py}V${y - 6}" ${line}/>` : `<path d="M${px} ${py}V${mid}H${tx}V${y - 6}" ${line}/>`,
        `<path d="M${tx - 4} ${y - 10}l4 4 4-4" ${line}/>`,
      );
    }
    body.push(
      `<rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="8" fill="none" stroke="${focal ? "#e8112d" : "currentColor"}" stroke-opacity="${focal ? 1 : 0.6}" stroke-width="1.5"/>`,
      `<text x="${x + 12}" y="${y + 20}" font-size="12" font-weight="600" fill="currentColor" fill-opacity="0.72">${String(n).padStart(2, "0")}</text>`,
    );
    wrap(step.label, 22, 2).forEach((text, j) => {
      body.push(`<text x="${x + 12}" y="${y + 40 + j * 16}" font-size="12" font-weight="500" fill="currentColor">${esc(text)}</text>`);
    });
  });

  const named = callouts.length ? ` Called out: ${callouts.map((c) => `${c.text} at step ${c.step + 1}`).join("; ")}.` : "";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${id}-t ${id}-d" font-family="'Mona Sans', system-ui, sans-serif" style="font-variant-numeric:tabular-nums">`,
    `<title id="${id}-t">${esc(project.title)}: how it is built${parts.length > 1 ? `, part ${part + 1} of ${parts.length}` : ""}</title>`,
    `<desc id="${id}-d">${esc(steps.map((s, i) => `${offset + i + 1}. ${s.label}`).join("; "))}.${esc(named)}</desc>`,
    ...body,
    ...marks,
    `</svg>`,
  ].join("");
}
