/* Runs after `next build` (chained in package.json).

   1. Writes out/.nojekyll, so GitHub Pages serves the _next folder.
   2. Flattens the per-segment prefetch files. Next 16.4 exports a nested
      route's segment data as folders (on-track/__next.on-track/__PAGE__.txt)
      but the client router requests it with dots
      (on-track/__next.on-track.__PAGE__.txt). On a static host that is a 404
      on every hover prefetch, followed by a fallback to the full payload.
      Copying each file to the dotted name makes the prefetch hit. Remove
      this step when Next exports the dotted name itself. */
import { copyFileSync, existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
if (!existsSync(OUT)) {
  console.error("postbuild: out/ is missing; run next build first");
  process.exit(1);
}
writeFileSync(join(OUT, ".nojekyll"), "");

let copied = 0;
function flatten(dir, prefix, target) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) flatten(full, `${prefix}.${name}`, target);
    else {
      copyFileSync(full, join(target, `${prefix}.${name}`));
      copied += 1;
    }
  }
}
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (!statSync(full).isDirectory() || name === "_next") continue;
    if (name.startsWith("__next.")) flatten(full, name, dir);
    else walk(full);
  }
}
walk(OUT);
console.log(`postbuild: .nojekyll written, ${copied} segment prefetch files flattened`);
