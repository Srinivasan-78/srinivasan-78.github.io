/* Circuit outlines for the Season rounds (PROMPT.md v14 owner decisions):
     npx tsx scripts/circuits.ts [path/to/f1-circuits.geojson]

   Source: bacinger/f1-circuits (MIT, © 2019-2025 Tomislav Bacinger), the
   circuits as GeoJSON LineStrings traced from open map data. Not official
   track artwork, not endorsed by Formula One Licensing B.V. (see CREDITS.md).

   - With a path, the circuits listed below are copied unchanged from the
     full dataset into data/circuits.geojson (the vendored subset; nothing
     else of the dataset is committed). Without one, the vendored subset is
     reused, so a rerun needs no network.
   - data/circuits.json and the sprite public/img/tracks.svg: each outline projected (equirectangular, longitude
     scaled by cos of the circuit's mean latitude, north up), simplified
     (Douglas-Peucker), fitted into a 100 × 100 box and written as an SVG
     path, with a short tick across the line's first point, where the
     dataset's line starts.

   The order below is the fallback order lib/data/timeline.ts walks when no
   listed circuit held its first Grand Prix in a round's year. */
import { readFileSync, writeFileSync } from "node:fs";

const IDS = [
  "jp-1962", // Suzuka: the figure of eight
  "sa-2021", // Jeddah, first GP 2021
  "qa-2004", // Losail, first GP 2021
  "us-2023", // Las Vegas, first GP 2023
  "mc-1929", // Monaco
  "it-1922", // Monza
  "be-1925", // Spa-Francorchamps
  "es-2026", // Madring, first GP 2026
  "gb-1948", // Silverstone
  "br-1940", // Interlagos
  "us-2012", // Circuit of the Americas
  "az-2016", // Baku
];

const BOX = 100;
const PAD = 8;

type Feature = {
  type: "Feature";
  properties: { id: string; Location: string; Name: string; firstgp: number; [k: string]: unknown };
  geometry: { type: "LineString"; coordinates: [number, number][] };
};

const src = process.argv[2];
if (src) {
  const all = JSON.parse(readFileSync(src, "utf8")) as { features: Feature[] };
  const features = IDS.map((id) => {
    const f = all.features.find((x) => x.properties.id === id);
    if (!f) throw new Error(`[circuits] ${id} not in ${src}`);
    return f;
  });
  writeFileSync("data/circuits.geojson", JSON.stringify({ type: "FeatureCollection", features }) + "\n");
}
const vendored = JSON.parse(readFileSync("data/circuits.geojson", "utf8")) as { features: Feature[] };

type P = [number, number];

function douglasPeucker(pts: P[], tol: number): P[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  let best = -1, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len === 0 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > best) [best, at] = [d, i];
  }
  if (best <= tol) return [a, b];
  return [...douglasPeucker(pts.slice(0, at + 1), tol).slice(0, -1), ...douglasPeucker(pts.slice(at), tol)];
}

const f1 = (v: number) => String(Math.round(v * 10) / 10);

const out = vendored.features.map((f) => {
  const ll = f.geometry.coordinates;
  const lat0 = (ll.reduce((s, c) => s + c[1], 0) / ll.length) * (Math.PI / 180);
  const raw: P[] = ll.map(([lon, lat]) => [lon * Math.cos(lat0), -lat]);
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = (BOX - PAD * 2) / Math.max(maxX - minX, maxY - minY);
  const ox = (BOX - (maxX - minX) * scale) / 2, oy = (BOX - (maxY - minY) * scale) / 2;
  const fit: P[] = raw.map(([x, y]) => [ox + (x - minX) * scale, oy + (y - minY) * scale]);
  const closed = Math.hypot(fit[0][0] - fit[fit.length - 1][0], fit[0][1] - fit[fit.length - 1][1]) < 2;
  const pts = douglasPeucker(fit, 0.35);
  if (closed) pts.pop();
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("") + (closed ? "Z" : "");
  /* Start tick: across the line at its first point, 7 units long. */
  const [p0, p1] = [fit[0], fit.find((p) => Math.hypot(p[0] - fit[0][0], p[1] - fit[0][1]) > 1) ?? fit[1]];
  const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const [nx, ny] = [-(p1[1] - p0[1]) / l, (p1[0] - p0[0]) / l];
  const tick = `M${f1(p0[0] - nx * 3.5)} ${f1(p0[1] - ny * 3.5)}l${f1(nx * 7)} ${f1(ny * 7)}`;
  const p = f.properties;
  return { id: p.id, name: p.Name, location: p.Location, firstgp: p.firstgp, d, tick };
});

writeFileSync("data/circuits.json", JSON.stringify(out, null, 2) + "\n");

/* The sprite components/rive/TrackGlyph.tsx draws from (<use href="#tN">),
   so no outline ships in a JS bundle. The paths carry no stroke of their
   own: colour, width and the draw-on dash are inherited from the page's
   <svg>. The line is pathLength 1 for the dash; the tick never dashes. */
const symbols = out
  .map((c, i) => `<symbol id="t${i}" viewBox="0 0 ${BOX} ${BOX}"><path d="${c.d}" pathLength="1"/><path d="${c.tick}" stroke-dasharray="none"/></symbol>`)
  .join("");
writeFileSync("public/img/tracks.svg", `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`);

const glyph = readFileSync("components/rive/TrackGlyph.tsx", "utf8");
const count = Number(/TRACK_OUTLINE_COUNT = (\d+)/.exec(glyph)?.[1]);
if (count !== out.length) console.warn(`[circuits] set TRACK_OUTLINE_COUNT in components/rive/TrackGlyph.tsx to ${out.length} (it is ${count})`);
for (const c of out) console.log(`[circuits] ${c.id.padEnd(8)} ${String(c.d.length).padStart(5)} chars  ${c.name}`);
