/* Generates the code-drawn assets (PROMPT.md §13). Deterministic: the same
   data always gives the same files, so the outputs are committed.

   Run: npx tsx scripts/assets.ts

   - public/img/helmets/<slug>.svg    one livery per project (lib/livery.ts)
   - public/img/diagrams/<slug>.svg   one diagram per project, or
     <slug>-1.svg, <slug>-2.svg when it is split (lib/diagram.ts)
   - public/img/signature-<variant>.svg   three variants (PLACEHOLDER)

   The signature is a placeholder. The brief asks for the public-domain
   Hershey Script glyphs joined into one stroke; that glyph data is not in
   this repo and nothing is downloaded on the Part A laptop, so this draws
   one continuous stroke of script-like loops, one loop per letter, the
   same shape DrawSVG needs. Part B replaces it with the Hershey version. */

import { mkdirSync, writeFileSync } from "node:fs";
import { diagramParts, diagramSvg } from "../lib/diagram";
import { helmetSvg } from "../lib/livery";
import { PROJECTS } from "../lib/projects";

for (const dir of ["public/img/helmets", "public/img/diagrams"]) mkdirSync(dir, { recursive: true });

let files = 0;
const write = (path: string, body: string) => {
  writeFileSync(path, body.endsWith("\n") ? body : `${body}\n`);
  files += 1;
};

for (const project of PROJECTS) {
  write(`public/img/helmets/${project.slug}.svg`, helmetSvg(project));
  const parts = diagramParts(project.architecture);
  parts.forEach((_, i) => {
    const name = parts.length > 1 ? `${project.slug}-${i + 1}` : project.slug;
    /* As a standalone file there is no page colour to inherit. */
    write(`public/img/diagrams/${name}.svg`, diagramSvg(project, i).replace("<svg ", '<svg color="#0e1116" '));
  });
}

/* One continuous stroke: a lead-in, then a loop per letter with a height
   that varies by character, then a closing flourish. */
export function signaturePath(text: string): { d: string; width: number } {
  const letters = text.replace(/\s+/g, " ");
  const step = 800 / (letters.length + 2);
  let x = step;
  let d = `M${x.toFixed(1)} 120`;
  for (const ch of letters) {
    if (ch === " ") {
      d += ` q${(step / 2).toFixed(1)} 16 ${step.toFixed(1)} 0`;
    } else {
      const code = ch.charCodeAt(0);
      const tall = ch === ch.toUpperCase() ? 84 : 28 + (code % 5) * 9;
      const lean = step * 0.45;
      d += ` c${(lean * 0.6).toFixed(1)} ${-tall} ${(lean * 1.6).toFixed(1)} ${-tall} ${lean.toFixed(1)} ${(-tall * 0.35).toFixed(1)}`;
      d += ` s${(-lean * 0.2).toFixed(1)} ${(tall * 0.5).toFixed(1)} ${(step - lean).toFixed(1)} ${(tall * 0.35).toFixed(1)}`;
    }
    x += step;
  }
  d += ` q${step.toFixed(1)} 22 ${(-(x - step) * 0.55).toFixed(1)} 30`;
  return { d, width: 800 };
}

const VARIANTS = { srini: "Srini", srinivasan: "Srinivasan", full: "Srinivasan Vijayaraghavan" } as const;
for (const [key, text] of Object.entries(VARIANTS)) {
  const { d } = signaturePath(text);
  write(
    `public/img/signature-${key}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 180" fill="none" role="img" aria-label="Signature placeholder: ${text}"><path d="${d}" stroke="#0e1116" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );
}

console.log(`assets: ${files} files written`);
