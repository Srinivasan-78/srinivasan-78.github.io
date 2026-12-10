/* QR codes for the print "classification sheet", built at BUILD time only:
   server components call this while the static export renders, and
   scripts/qr.ts calls it to write the /garage code into app/print.css.
   qrcode-generator is a devDependency and never reaches a client bundle.

   One <path> per code (a run of dark modules per row is one rectangle),
   near-black on white, error correction M, a 4-module quiet zone as the
   spec asks. */
import qrcode from "qrcode-generator";

export function qrSvg(text: string, { label }: { label?: string } = {}): string {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 4;
  const size = n + quiet * 2;
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; ) {
      if (!qr.isDark(r, c)) {
        c++;
        continue;
      }
      let run = 1;
      while (c + run < n && qr.isDark(r, c + run)) run++;
      d += `M${c + quiet} ${r + quiet}h${run}v1h-${run}z`;
      c += run;
    }
  }
  const a11y = label ? `role="img" aria-label="${label.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" ${a11y}><rect width="${size}" height="${size}" fill="#fff"/><path fill="#111" d="${d}"/></svg>`;
}
