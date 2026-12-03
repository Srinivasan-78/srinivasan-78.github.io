/* Architecture diagrams (PROMPT.md §13, diagram-craft): one SVG per project,
   generated only from its `architecture: {label, body}[]` steps. Nothing is
   invented from READMEs.

   Layout: a left-to-right flow of numbered nodes on a 4 px grid, 1.5 px
   strokes in the text colour at 60%, orthogonal connectors, labels in Mona
   Sans at 12 px, 8 px corners, no shadows, blue on the first and last node
   only (the two focal nodes). Budget: 9 nodes. A project over the budget is
   split into parts shown one after the other; the type never shrinks.

   The SVG holds the step labels. The step bodies are rendered as visible
   text beside it by the page (the resting frame shows every fact). */

import type { Project } from "./projects";

export const DIAGRAM_BUDGET = 9;
const NODE_W = 168;
const NODE_H = 72;
const GAP = 32;
const PAD = 16;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Greedy wrap to at most `max` lines of about `width` characters. */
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

/** Split the steps into parts of at most the budget, as evenly as possible. */
export function diagramParts<T>(steps: T[]): T[][] {
  if (steps.length <= DIAGRAM_BUDGET) return [steps];
  const count = Math.ceil(steps.length / DIAGRAM_BUDGET);
  const size = Math.ceil(steps.length / count);
  return Array.from({ length: count }, (_, i) => steps.slice(i * size, (i + 1) * size));
}

export type DiagramOptions = {
  /** Nodes per row. Default: all in one row. 1 gives the top-to-bottom phone layout. */
  columns?: number;
  /** Suffix for the SVG's ids when the same diagram is on the page twice. */
  idSuffix?: string;
};

export function diagramSvg(
  project: Pick<Project, "slug" | "title" | "architecture">,
  part = 0,
  { columns, idSuffix = "" }: DiagramOptions = {},
): string {
  const parts = diagramParts(project.architecture);
  const steps = parts[part] ?? [];
  const offset = parts.slice(0, part).reduce((n, p) => n + p.length, 0);
  const total = project.architecture.length;
  const cols = Math.max(1, Math.min(columns ?? steps.length, steps.length));
  const rows = Math.ceil(steps.length / cols);
  const width = PAD * 2 + cols * NODE_W + (cols - 1) * GAP;
  const height = PAD * 2 + rows * NODE_H + (rows - 1) * GAP;
  const id = `diagram-${project.slug}-${part + 1}${idSuffix}`;
  const suffix = parts.length > 1 ? `, part ${part + 1} of ${parts.length}` : "";
  const line = 'fill="none" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.5"';
  const body: string[] = [];
  steps.forEach((step, i) => {
    const n = offset + i + 1;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = PAD + col * (NODE_W + GAP);
    const y = PAD + row * (NODE_H + GAP);
    const focal = n === 1 || n === total;
    if (i > 0 && col > 0) {
      /* Same row: a straight connector into the node's left edge. */
      const cy = y + NODE_H / 2;
      body.push(`<path d="M${x - GAP} ${cy}H${x - 6}" ${line}/><path d="M${x - 10} ${cy - 4}l4 4-4 4" ${line}/>`);
    } else if (i > 0) {
      /* New row: orthogonal, out of the previous node's bottom and into this node's top. */
      const px = PAD + (cols - 1) * (NODE_W + GAP) + NODE_W / 2;
      const py = y - GAP;
      const tx = x + NODE_W / 2;
      const mid = py + GAP / 2;
      body.push(
        cols === 1
          ? `<path d="M${tx} ${py}V${y - 6}" ${line}/>`
          : `<path d="M${px} ${py}V${mid}H${tx}V${y - 6}" ${line}/>`,
        `<path d="M${tx - 4} ${y - 10}l4 4 4-4" ${line}/>`,
      );
    }
    body.push(`<rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="8" fill="none" stroke="${focal ? "#1f6fff" : "currentColor"}" stroke-opacity="${focal ? 1 : 0.6}" stroke-width="1.5"/>`);
    body.push(`<text x="${x + 12}" y="${y + 20}" font-size="12" font-weight="600" fill="currentColor" fill-opacity="0.72">${String(n).padStart(2, "0")}</text>`);
    wrap(step.label, 22, 2).forEach((text, j) => {
      body.push(`<text x="${x + 12}" y="${y + 40 + j * 16}" font-size="12" font-weight="500" fill="currentColor">${esc(text)}</text>`);
    });
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${id}-title ${id}-desc" font-family="'Mona Sans', system-ui, sans-serif" style="font-variant-numeric:tabular-nums">`,
    `<title id="${id}-title">${esc(project.title)}: how it is built${suffix}</title>`,
    `<desc id="${id}-desc">${esc(steps.map((s, i) => `${offset + i + 1}. ${s.label}`).join("; "))}</desc>`,
    ...body,
    `</svg>`,
  ].join("");
}
