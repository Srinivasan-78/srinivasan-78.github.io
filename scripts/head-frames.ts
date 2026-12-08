/* The hero head as a frame sequence (PROMPT.md §13):  npx tsx scripts/head-frames.ts

   Source: assets-src/head/lookup.mp4 (git-ignored; the generator's
   watermark is still on it). Outputs are committed:
   - public/img/head/look-NN.{avif,webp}   desktop look-up, 1,000 px tall
   - public/img/head/hold.{avif,webp}      the hold frame on its own
   - public/img/hero-2d/look-NN.{avif,webp} phone set, 720×900, last = hold
   - lib/hero/headFrames.ts                 the manifest the site reads
   - .cache/head/contact-{dark,light}.png   contact sheets for the checkpoint

   Steps, in the brief's order:
   1. extract every frame, cropped to head, shoulders and upper chest. The
      crop ends above the sparkle watermark (lower right of the chest): it is
      cut off, never painted out.
   2. key the green: the key colour is sampled from the frame corners, then a
      green-difference matte with despill (see keyFrame for why not ffmpeg's
      chromakey), the alpha choked by 1 px and feathered by 1 px.
   3. a 48 px fade to transparent at the bottom edge (and where the shoulders
      leave the frame at the sides).
   4. upscale: Real-ESRGAN's anime model if `realesrgan-ncnn-vulkan` is on
      PATH; otherwise Lanczos (logged; rerun on a machine that has it).
   5. motion: the look-up starts at the first frame whose change from the
      previous one crosses START_T of the largest change; the hold frame is
      the first frame after the peak where the change stays under HOLD_T of
      it for 0.5 s.
      Frames after it are dropped, so the slow drift never shows.
   6. resample: 27 desktop frames over [start, hold) plus the hold frame;
      24 phone frames over [start, hold].
   7. write AVIF with alpha and WebP fallbacks, the manifest and the sheets.

   A new clip replaces the source file; rerun this, then refit the helmet. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp, { type Sharp } from "sharp";

const SRC = "assets-src/head/lookup.mp4";
const WORK = ".cache/head";
const OUT_DESKTOP = "public/img/head";
const OUT_PHONE = "public/img/hero-2d";
const MANIFEST = "lib/hero/headFrames.ts";

/* Crop in source pixels (720×1280). Top: room above the hair on frame 0.
   Bottom: above the sparkle, whose top point is at y ≈ 1135. */
const CROP = { x: 0, y: 160, w: 720, h: 972 } as const;
const FADE = 48; // px in source pixels, at the bottom and at the sides
const FPS = 24;
const DESKTOP_H = 1000;
const DESKTOP_FRAMES = 27; // 900 ms at 30 fps
const PHONE = { w: 720, h: 900, frames: 24 } as const;
/* Motion is the mean absolute difference (0–255) between consecutive frames
   on a 90 px wide greyscale copy. Both thresholds are fractions of the
   largest single step, so a new clip needs no retuning. */
const START_T = 0.15;
const HOLD_T = 0.1;
const HOLD_RUN = Math.round(FPS * 0.5);
const KB = 1024;
const BUDGET = { frame: 45 * KB, total: 1.3 * 1024 * KB } as const;

function findBin(name: string): string | null {
  const probe = spawnSync(process.platform === "win32" ? "where" : "which", [name], { encoding: "utf8" });
  if (probe.status === 0) return probe.stdout.split(/\r?\n/)[0].trim();
  const local = process.env.LOCALAPPDATA;
  if (name === "ffmpeg" && local) {
    const guess = join(local, "Programs", "ffmpeg-9.1-essentials_build", "bin", "ffmpeg.exe");
    if (existsSync(guess)) return guess;
  }
  return null;
}

function run(bin: string, args: string[]) {
  const r = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${bin} ${args.join(" ")}\n${r.stderr}`);
  return r.stdout;
}

const pad = (n: number) => String(n).padStart(2, "0");

type Key = { r: number; g: number; b: number; spill: number };

/* The key colour, sampled from the corners of the cropped frame 0. `spill`
   is how far its green rises above max(red, blue): the matte's scale. */
async function keyColour(file: string): Promise<Key> {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const s = 24;
  const sum = [0, 0, 0];
  let n = 0;
  for (const [cx, cy] of [[0, 0], [info.width - s, 0], [0, 200], [info.width - s, 200]]) {
    for (let y = cy; y < cy + s; y++)
      for (let x = cx; x < cx + s; x++) {
        const i = (y * info.width + x) * 3;
        sum[0] += data[i];
        sum[1] += data[i + 1];
        sum[2] += data[i + 2];
        n++;
      }
  }
  const [r, g, b] = sum.map((v) => v / n);
  return { r, g, b, spill: g - Math.max(r, b) };
}

/* Step 2, the key. ffmpeg's chromakey compares chroma (U, V) only; this
   green is unsaturated enough that black hair, the eye whites and the navy
   suit fall inside any radius that clears the background. So the matte is
   the classic green difference instead: alpha falls as G rises above
   max(R, B), between 25% and 60% of the key's own spill. Despill clamps G to
   max(R, B) where it is above it. Then the alpha is choked by 1 px (3×3
   minimum) and feathered by 1 px (3×3 box). */
async function keyFrame(src: string, out: string, key: Key) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lo = key.spill * 0.25;
  const hi = key.spill * 0.6;
  const a0 = new Uint8Array(w * h);
  const rgba = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const r = data[p * 3];
    const g = data[p * 3 + 1];
    const b = data[p * 3 + 2];
    const m = Math.max(r, b);
    const d = g - m;
    a0[p] = d <= lo ? 255 : d >= hi ? 0 : Math.round(255 * (1 - (d - lo) / (hi - lo)));
    rgba[p * 4] = r;
    rgba[p * 4 + 1] = g > m ? m : g;
    rgba[p * 4 + 2] = b;
  }
  const choke = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 255;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const yy = Math.min(h - 1, Math.max(0, y + dy));
          const xx = Math.min(w - 1, Math.max(0, x + dx));
          v = Math.min(v, a0[yy * w + xx]);
        }
      choke[y * w + x] = v;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const yy = Math.min(h - 1, Math.max(0, y + dy));
          const xx = Math.min(w - 1, Math.max(0, x + dx));
          s += choke[yy * w + xx];
        }
      rgba[(y * w + x) * 4 + 3] = Math.round(s / 9);
    }
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 1 }).toFile(out);
}

/* Steps 1–2 (and 4 when Real-ESRGAN is present): every frame, cropped,
   optionally upscaled, keyed, as RGBA PNG. */
async function extract(ffmpeg: string, esrgan: string | null): Promise<{ frames: string[]; key: Key }> {
  const raw = join(WORK, "raw");
  const dir = join(WORK, "keyed");
  for (const d of [raw, dir]) {
    rmSync(d, { recursive: true, force: true });
    mkdirSync(d, { recursive: true });
  }
  run(ffmpeg, ["-v", "error", "-y", "-i", SRC, "-an", "-vf", `crop=${CROP.w}:${CROP.h}:${CROP.x}:${CROP.y}`, join(raw, "%03d.png")]);
  let srcDir = raw;
  if (esrgan) {
    /* Upscale the green crop first, so the key works on the cleaner lines. */
    const up = join(WORK, "up");
    rmSync(up, { recursive: true, force: true });
    mkdirSync(up, { recursive: true });
    run(esrgan, ["-i", raw, "-o", up, "-n", "realesr-animevideov3", "-s", "2", "-f", "png"]);
    srcDir = up;
  }
  const names = readdirSync(srcDir).filter((f) => f.endsWith(".png")).sort();
  const key = await keyColour(join(srcDir, names[0]));
  for (const f of names) await keyFrame(join(srcDir, f), join(dir, f), key);
  return { frames: names.map((f) => join(dir, f)), key };
}

/* Step 3: alpha fades, as a greyscale mask multiplied into the alpha. The
   bottom fade eases in (alpha = 1 − t²), so the lowest row of patches stays
   legible and the fade lands on the edge. */
const grey = (v: number) => `#${Math.round(v * 255).toString(16).padStart(2, "0").repeat(3)}`;
function fadeMask(w: number, h: number, scale: number) {
  const f = FADE * scale;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <linearGradient id="b" x1="0" y1="0" x2="0" y2="1">
          ${[0, 0.25, 0.5, 0.75, 1]
            .map((t) => `<stop offset="${1 - (f / h) * (1 - t)}" stop-color="${grey(1 - t * t)}"/>`)
            .join("")}
        </linearGradient>
        <linearGradient id="s" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000"/><stop offset="${f / w}" stop-color="#fff"/>
          <stop offset="${1 - f / w}" stop-color="#fff"/><stop offset="1" stop-color="#000"/>
        </linearGradient>
        <mask id="m"><rect width="${w}" height="${h}" fill="url(#s)"/></mask>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#b)" mask="url(#m)"/>
    </svg>`,
  );
}

async function faded(file: string, scale: number): Promise<Sharp> {
  const img = sharp(file).ensureAlpha();
  const { width = 0, height = 0 } = await img.metadata();
  const mask = await sharp(fadeMask(width, height, scale)).flatten({ background: "#000" }).extractChannel(0).raw().toBuffer();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  for (let i = 0, p = 3; i < mask.length; i++, p += 4) data[p] = Math.round((data[p] * mask[i]) / 255);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
}

/* Step 5. */
async function signature(file: string) {
  return sharp(file).flatten({ background: "#808080" }).resize({ width: 90 }).greyscale().raw().toBuffer();
}
const diff = (a: Buffer, b: Buffer) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
};

async function findMotion(frames: string[]) {
  const sig = await Promise.all(frames.map(signature));
  const fromZero = sig.map((s) => diff(s, sig[0]));
  const step = sig.map((s, i) => (i === 0 ? 0 : diff(s, sig[i - 1])));
  if (process.argv.includes("--stats"))
    fromZero.forEach((d, i) => console.log(`${String(i).padStart(3)}  from0 ${d.toFixed(2).padStart(6)}  step ${step[i].toFixed(2)}`));
  const max = Math.max(...step);
  const peak = step.indexOf(max);
  const crossed = step.findIndex((d) => d > max * START_T);
  if (crossed < 1) throw new Error("head-frames: no look-up found; check START_T");
  const start = crossed - 1; // the last still, head-down frame
  let hold = -1;
  for (let i = peak + 1; i + HOLD_RUN <= step.length; i++) {
    if (step.slice(i, i + HOLD_RUN).every((d) => d < max * HOLD_T)) {
      hold = i - 1; // the frame the still run starts from
      break;
    }
  }
  if (hold < 0) throw new Error("head-frames: no hold found; check HOLD_T");
  return { start, hold, fromZero, step };
}

const sample = (start: number, end: number, n: number, inclusive: boolean) =>
  Array.from({ length: n }, (_, i) => Math.round(start + ((end - start) * i) / (inclusive ? n - 1 : n)));

async function write(img: Sharp, base: string, quality: number) {
  await img.clone().avif({ quality, effort: 9, chromaSubsampling: "4:4:4" }).toFile(`${base}.avif`);
  await img.clone().webp({ quality: quality + 12, alphaQuality: 90, effort: 6 }).toFile(`${base}.webp`);
  return statSync(`${base}.avif`).size;
}

async function contactSheet(frames: string[], bg: string, out: string) {
  const cols = 12;
  const tw = 120;
  const th = Math.round((tw * CROP.h) / CROP.w);
  const rows = Math.ceil(frames.length / cols);
  const tiles = await Promise.all(
    frames.map(async (f, i) => ({
      input: await sharp(f).resize({ width: tw }).png().toBuffer(),
      left: (i % cols) * tw,
      top: Math.floor(i / cols) * th,
    })),
  );
  await sharp({ create: { width: cols * tw, height: rows * th, channels: 4, background: bg } })
    .composite(tiles)
    .png()
    .toFile(out);
}

async function main() {
  if (!existsSync(SRC)) throw new Error(`head-frames: ${SRC} is missing (it is in the bundle zip, assets-src/head/)`);
  const ffmpeg = findBin("ffmpeg");
  if (!ffmpeg) throw new Error("head-frames: ffmpeg not found on PATH");
  const esrgan = findBin("realesrgan-ncnn-vulkan");
  mkdirSync(WORK, { recursive: true });

  const { frames: keyed, key } = await extract(ffmpeg, esrgan);
  const scale = esrgan ? 2 : 1;
  const { start, hold } = await findMotion(keyed);

  const used = keyed.slice(start, hold + 1);
  await contactSheet(used, "#0E1116", join(WORK, "contact-dark.png"));
  await contactSheet(used, "#F2F4F7", join(WORK, "contact-light.png"));

  for (const d of [OUT_DESKTOP, OUT_PHONE]) {
    rmSync(d, { recursive: true, force: true });
    mkdirSync(d, { recursive: true });
  }

  /* Desktop: 1,000 px tall. */
  const desktopW = Math.round((DESKTOP_H * CROP.w) / CROP.h);
  const desktop = async (i: number) =>
    (await faded(keyed[i], scale)).resize({ height: DESKTOP_H, kernel: "lanczos3" });
  const dIdx = sample(start, hold, DESKTOP_FRAMES, false);
  let dTotal = 0;
  let dMax = 0;
  for (const [n, i] of dIdx.entries()) {
    const size = await write(await desktop(i), join(OUT_DESKTOP, `look-${pad(n)}`), 62);
    dTotal += size;
    dMax = Math.max(dMax, size);
  }
  const holdSize = await write(await desktop(hold), join(OUT_DESKTOP, "hold"), 62);
  dTotal += holdSize;
  dMax = Math.max(dMax, holdSize);

  /* Phone: 720×900, contained and bottom-aligned, so the fade meets the edge. */
  const pIdx = sample(start, hold, PHONE.frames, true);
  let pTotal = 0;
  for (const [n, i] of pIdx.entries()) {
    const img = (await faded(keyed[i], scale)).resize({
      width: PHONE.w,
      height: PHONE.h,
      fit: "contain",
      position: "bottom",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: "lanczos3",
    });
    pTotal += await write(img, join(OUT_PHONE, `look-${pad(n)}`), 58);
  }

  mkdirSync("lib/hero", { recursive: true });
  const url = (dir: string, name: string) => `/${dir.replace(/^public\//, "")}/${name}`;
  writeFileSync(
    MANIFEST,
    `/* Generated by scripts/head-frames.ts. Do not edit by hand.
   Each entry is a path without extension: load .avif, fall back to .webp. */

export const HEAD_FRAMES = {
  /** Source frames (24 fps) the sequences were cut from. */
  source: { fps: ${FPS}, start: ${start}, hold: ${hold}, upscale: "${esrgan ? "realesrgan-animevideov3" : "lanczos"}" },
  desktop: {
    width: ${desktopW},
    height: ${DESKTOP_H},
    /** 27 frames, played over the 900 ms look-up; frame 0 is head-down. */
    look: ${JSON.stringify(dIdx.map((_, n) => url(OUT_DESKTOP, `look-${pad(n)}`)))},
    hold: "${url(OUT_DESKTOP, "hold")}",
  },
  phone: {
    width: ${PHONE.w},
    height: ${PHONE.h},
    /** 24 frames; the last is the hold frame. */
    look: ${JSON.stringify(pIdx.map((_, n) => url(OUT_PHONE, `look-${pad(n)}`)))},
  },
} as const;
`,
  );

  const kb = (n: number) => `${(n / KB).toFixed(1)} KB`;
  console.log(
    `[head-frames] key rgb(${[key.r, key.g, key.b].map(Math.round).join(", ")}), spill ${key.spill.toFixed(0)}; upscale ${esrgan ? "Real-ESRGAN" : "Lanczos (no realesrgan-ncnn-vulkan on PATH)"}\n` +
      `  look-up starts at source frame ${start}, holds at ${hold} (${hold - start} frames, ${(((hold - start) / FPS) * 1000).toFixed(0)} ms)\n` +
      `  desktop ${DESKTOP_FRAMES}+1 frames at ${desktopW}×${DESKTOP_H}: ${kb(dTotal)} total, largest ${kb(dMax)} (budget ${kb(BUDGET.frame)} each, ${kb(BUDGET.total)} total)\n` +
      `  phone ${PHONE.frames} frames at ${PHONE.w}×${PHONE.h}: ${kb(pTotal)} total\n` +
      `  contact sheets: ${WORK}/contact-dark.png, contact-light.png`,
  );
  if (dMax > BUDGET.frame || dTotal > BUDGET.total) {
    console.error("[head-frames] over the §15 head budget");
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
