/* Builds the image set (PROMPT.md §13):  npx tsx scripts/prep-images.ts

   For each screenshot in scripts/image-set.ts that exists in .cache/shots/
   (from scripts/shoot-tools.ts), crops to the focal point, writes AVIF and
   WebP at each width into public/img/track/, and a 16 px blurred
   placeholder as base64. Then writes lib/data/images.ts.

   A screenshot that has not been captured yet is written as
   `pending: true`: the site shows a labelled TODO(srini) tile in its place,
   never a stand-in picture. Screenshots get no colour grade.

   Photographs (v14: the photo strip, Srinivasan's own photos only)
   ---------------------------------------------------------------
   To add photos to the home track, on the main PC:

     1. Put the original files in assets-src/photos/ (the folder is
        git-ignored, so originals and their EXIF never reach the repo).
     2. Next to them, write assets-src/photos/photos.json, an array in the
        order the photos should appear along the track:

          [
            { "file": "marina.jpg", "place": "Chennai", "year": 2024,
              "alt": "Fishing boats pulled up on the sand at dawn." },
            { "file": "ghats.jpg", "place": "Western Ghats", "year": 2023,
              "alt": "…", "focal": [0.5, 0.4] }
          ]

        place and year make the caption ("CHENNAI, 2024"); alt is what a
        screen reader hears; focal (optional, 0–1 from left and top) is the
        point kept in frame when cropping.
     3. Run `npx tsx scripts/prep-images.ts`, then build. Commit
        public/img/photos/ and lib/data/images.ts.

   Each photo is rotated upright from its EXIF orientation, cropped to 3:2
   (or 4:5 when the original is portrait), stripped of all metadata
   (location included), and written as AVIF and WebP into public/img/photos/
   with a blurred placeholder. It becomes a `kind: "photo"` entry used only
   by the track (components/sections/Track.tsx), which spreads the photos
   evenly between the work tiles. Files in public/img/photos/ that no
   longer match an entry are deleted. With no photos.json, or an empty
   array, there are no photo entries and the track is exactly as before.
   Never add stock or placeholder photos. */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import sharp from "sharp";
import { PROJECTS } from "../lib/projects";
import { IMAGE_SET, PHOTO_DIR, PHOTO_MANIFEST, type PhotoSource } from "./image-set";

const SHOTS = ".cache/shots";
const OUT = "public/img/track";
const PHOTO_OUT = "public/img/photos";
/* The tiles show at up to ~830 CSS px wide on desktop (and ImageTile's
   `sizes` asks for less), so the smallest width already covers a 1×
   desktop tile and a 3× phone; the larger two serve 2× screens. Only
   widths the shot really has are written (no upscaling). */
const WIDTHS = [960, 1440, 1920];
const RATIO = { desktop: 16 / 10, phone: 9 / 16 } as const;
const PHOTO_RATIO = { landscape: [3, 2], portrait: [4, 5] } as const;

/** Crops to `ratio` around the focal point, then writes every width as WebP
    and AVIF to `${dir}/${id}-${width}.*`. Returns the widths and the blur. */
async function writeSizes(input: ReturnType<typeof sharp>, meta: { width: number; height: number }, ratio: number, focal: [number, number], dir: string, id: string) {
  const cropW = Math.min(meta.width, Math.round(meta.height * ratio));
  const cropH = Math.round(cropW / ratio);
  const left = Math.round((meta.width - cropW) * focal[0]);
  const top = Math.round((meta.height - cropH) * focal[1]);
  const cropped = input.extract({ left, top, width: cropW, height: cropH });
  const widths = WIDTHS.filter((w) => w <= cropW);
  if (!widths.length) widths.push(cropW);
  for (const width of widths) {
    const sized = cropped.clone().resize({ width, withoutEnlargement: true });
    await sized.clone().webp({ quality: 78 }).toFile(`${dir}/${id}-${width}.webp`);
    await sized.clone().avif({ quality: 52 }).toFile(`${dir}/${id}-${width}.avif`);
  }
  const blur = await cropped.clone().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { widths, blur: `data:image/webp;base64,${blur.toString("base64")}` };
}

function readPhotos(): PhotoSource[] {
  if (!existsSync(PHOTO_MANIFEST)) return [];
  const list: unknown = JSON.parse(readFileSync(PHOTO_MANIFEST, "utf8"));
  if (!Array.isArray(list)) throw new Error(`${PHOTO_MANIFEST}: expected an array`);
  const thisYear = new Date().getFullYear();
  return list.map((raw, i) => {
    const p = raw as Partial<PhotoSource>;
    const at = `${PHOTO_MANIFEST} [${i}]`;
    if (typeof p.file !== "string" || !existsSync(join(PHOTO_DIR, p.file))) throw new Error(`${at}: file "${p.file}" is not in ${PHOTO_DIR}/`);
    if (typeof p.place !== "string" || !p.place.trim()) throw new Error(`${at}: place is missing`);
    if (!Number.isInteger(p.year) || p.year! < 1950 || p.year! > thisYear) throw new Error(`${at}: year must be a whole year up to ${thisYear}`);
    if (typeof p.alt !== "string" || !p.alt.trim()) throw new Error(`${at}: alt is missing`);
    for (const text of [p.place, p.alt]) if (text.includes("—")) throw new Error(`${at}: no em dashes in captions or alt text`);
    const focal = p.focal ?? [0.5, 0.5];
    if (!Array.isArray(focal) || focal.length !== 2 || focal.some((n) => typeof n !== "number" || n < 0 || n > 1)) throw new Error(`${at}: focal must be [x, y] between 0 and 1`);
    return { file: p.file, place: p.place.trim(), year: p.year!, alt: p.alt.trim(), focal: focal as [number, number] };
  });
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const entries: string[] = [];
  let pending = 0;
  for (const src of IMAGE_SET) {
    const project = PROJECTS.find((p) => p.slug === src.slug);
    if (!project) throw new Error(`image-set: unknown project ${src.slug}`);
    const base = {
      id: src.id,
      slug: src.slug,
      kind: src.kind,
      source: src.source,
      caption: project.title,
      year: project.year,
      alt: src.alt,
      focal: src.focal,
      use: src.use,
    };
    if (src.kind === "generated") {
      const file = src.source === "livery" ? `/img/helmets/${src.slug}.svg` : `/img/diagrams/${src.slug}.svg`;
      entries.push(JSON.stringify({ ...base, file, width: 4, height: 3, pending: false }));
      continue;
    }
    const ratio = RATIO[src.source as "desktop" | "phone"];
    const raw = `${SHOTS}/${src.slug}-${src.source}.png`;
    const [w, h] = ratio > 1 ? [16, 10] : [9, 16];
    if (!existsSync(raw)) {
      pending += 1;
      entries.push(JSON.stringify({ ...base, file: `/img/track/${src.id}`, width: w, height: h, pending: true }));
      continue;
    }
    const meta = await sharp(raw).metadata();
    const { widths, blur } = await writeSizes(sharp(raw), { width: meta.width!, height: meta.height! }, ratio, src.focal, OUT, src.id);
    entries.push(JSON.stringify({ ...base, file: `/img/track/${src.id}`, width: w, height: h, pending: false, widths, blur }));
  }

  /* Srinivasan's photographs, from assets-src/photos/photos.json. */
  const photos = readPhotos();
  const written = new Set<string>();
  if (photos.length) mkdirSync(PHOTO_OUT, { recursive: true });
  for (const photo of photos) {
    const id = `photo-${basename(photo.file, extname(photo.file)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    if (written.has(id)) throw new Error(`${PHOTO_MANIFEST}: two photos would both be named ${id}`);
    written.add(id);
    /* rotate() with no angle applies the EXIF orientation; sharp writes no
       metadata unless asked, so GPS and camera data are dropped. */
    const upright = await sharp(join(PHOTO_DIR, photo.file)).rotate().toBuffer({ resolveWithObject: true });
    const { width: ow, height: oh } = upright.info;
    const [w, h] = ow >= oh ? PHOTO_RATIO.landscape : PHOTO_RATIO.portrait;
    const { widths, blur } = await writeSizes(sharp(upright.data), { width: ow, height: oh }, w / h, photo.focal!, PHOTO_OUT, id);
    entries.push(
      JSON.stringify({
        id,
        slug: "",
        kind: "photo",
        source: "photo",
        caption: photo.place,
        year: photo.year,
        alt: photo.alt,
        focal: photo.focal,
        use: ["track"],
        file: `/img/photos/${id}`,
        width: w,
        height: h,
        pending: false,
        widths,
        blur,
      }),
    );
  }
  /* Drop the outputs of photos that left the manifest. */
  if (existsSync(PHOTO_OUT))
    for (const name of readdirSync(PHOTO_OUT))
      if (!written.has(name.replace(/-\d+\.(webp|avif)$/, ""))) rmSync(join(PHOTO_OUT, name));

  const body = `/* GENERATED by scripts/prep-images.ts from scripts/image-set.ts and
   assets-src/photos/photos.json. Do not edit: change the manifests and run
   \`npx tsx scripts/prep-images.ts\`.

   The image set for the track, carousel, menu and socials (PROMPT.md §13),
   plus Srinivasan's own photographs for the track (v14), if he has added
   any. A \`pending\` screenshot has not been captured yet and is shown as a
   labelled TODO(srini) tile. */
import type { TodoSrini } from "../todo";

export type ImageUse = "track" | "carousel" | "menu" | "socials";

export type SiteImage = {
  id: string;
  /** The project's slug; empty for a photo. */
  slug: string;
  kind: "screenshot" | "generated" | "photo";
  source: "desktop" | "phone" | "livery" | "diagram" | "photo";
  /** Screenshots and photos: the path without size and extension. Generated: the SVG. */
  file: string;
  /** The project's title; for a photo, the place it was taken. */
  caption: string;
  year: number | TodoSrini;
  alt: string;
  focal: [number, number];
  use: ImageUse[];
  /** Aspect ratio as width : height. */
  width: number;
  height: number;
  pending: boolean;
  widths?: number[];
  blur?: string;
};

export const IMAGES: SiteImage[] = [
${entries.map((e) => `  ${e},`).join("\n")}
];

export const imagesFor = (use: ImageUse) => IMAGES.filter((image) => image.use.includes(use));
`;
  writeFileSync("lib/data/images.ts", body);
  console.log(`prep-images: ${entries.length} entries, ${pending} screenshots pending, ${photos.length} photos`);
}
main();
