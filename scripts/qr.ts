/* Build-time QR codes for print.

   Run: npx tsx scripts/qr.ts

   Project pages draw their own code while the static export renders
   (components/project/qr.ts via PrintSheet). /garage's page is not this
   script's to edit, so its code goes into app/print.css instead: an SVG
   data URI between the `qr:garage` markers, shown by a print-only
   pseudo-element. Re-run after the canonical host or the route changes.
   Deterministic: the same URL always writes the same bytes. */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { qrSvg } from "../components/project/qr";
import { NAV_ITEMS, SITE_URL } from "../lib/nav";

const CSS = resolve(__dirname, "..", "app", "print.css");
const START = "/* qr:garage:start (scripts/qr.ts) */";
const END = "/* qr:garage:end */";

const garage = NAV_ITEMS.find((n) => n.label === "Garage");
if (!garage) throw new Error("qr: no Garage entry in lib/nav NAV_ITEMS");
const url = `${SITE_URL}${garage.href}`;

/* Sized in the SVG itself: a pseudo-element's content image prints at its intrinsic size. */
const svg = qrSvg(url).replace("<svg ", '<svg width="24mm" height="24mm" ');
const uri = `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27")}`;
const rule = `${START}\n  .page--garage::before {\n    content: url("${uri}");\n  }\n  /* ${url} */\n  ${END}`;

const css = readFileSync(CSS, "utf8");
const a = css.indexOf(START);
const b = css.indexOf(END);
if (a < 0 || b < a) throw new Error(`qr: markers not found in ${CSS}`);
writeFileSync(CSS, css.slice(0, a) + rule + css.slice(b + END.length));
console.log(`qr: wrote the /garage code (${url}) into app/print.css`);
