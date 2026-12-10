/* Generates the code-drawn assets (PROMPT.md §13). Deterministic: the same
   data always gives the same files, so the outputs are committed.

   Run: npx tsx scripts/assets.ts

   - public/img/helmets/<slug>.svg    one flat livery per project
     (lib/hero/liveryArt.ts, drawn by scripts/lib/flat-livery.ts)
   - public/img/diagrams/<slug>.svg   one diagram per project, or
     <slug>-1.svg, <slug>-2.svg when it is split (lib/diagram.ts)
   - public/img/signature-<variant>.svg   three variants (lib/signature.ts)

   The signature is the public-domain Hershey Script 1-stroke glyphs joined
   into one stroke (lib/signature.ts, credited in CREDITS.md). Which of the
   three variants the site uses is the owner's call at Checkpoint 1. */

import { mkdirSync, writeFileSync } from "node:fs";
import { diagramParts, diagramSvg } from "../lib/diagram";
import { ARTS } from "../lib/hero/liveryArt";
import { PROJECTS } from "../lib/projects";
import { SIGNATURE_VARIANTS, signaturePath } from "../lib/signature";
import { flatLiveries } from "./lib/flat-livery";
import { SIDE } from "./lib/helmet-side";

for (const dir of ["public/img/helmets", "public/img/diagrams"]) mkdirSync(dir, { recursive: true });

let files = 0;
const write = (path: string, body: string) => {
  writeFileSync(path, body.endsWith("\n") ? body : `${body}\n`);
  files += 1;
};

async function main() {
  const flat = await flatLiveries();
  for (const project of PROJECTS) {
    const art = ARTS[project.slug];
    if (!art) throw new Error(`assets: no livery for ${project.slug} in lib/hero/liveryArt.ts`);
    write(`public/img/helmets/${project.slug}.svg`, flat(project.title, art));
    const parts = diagramParts(project.architecture);
    parts.forEach((_, i) => {
      const name = parts.length > 1 ? `${project.slug}-${i + 1}` : project.slug;
      /* As a standalone file there is no page colour to inherit. */
      write(`public/img/diagrams/${name}.svg`, diagramSvg(project, i).replace("<svg ", '<svg color="#0f0f10" '));
    });
  }

  /* The helmet's silhouette, as a mask. */
  write("public/img/helmet-mask.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 340"><path d="${SIDE.shell}"/></svg>`);

  for (const [key, text] of Object.entries(SIGNATURE_VARIANTS)) {
    const { d } = signaturePath(text);
    write(
      `public/img/signature-${key}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 180" fill="none" role="img" aria-label="Signature: ${text}"><path d="${d}" stroke="#0f0f10" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    );
  }

  console.log(`assets: ${files} files written`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
