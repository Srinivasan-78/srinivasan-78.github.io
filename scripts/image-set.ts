/* The image set (PROMPT.md §13): the hand-kept half of lib/data/images.ts.
   scripts/prep-images.ts reads this, processes the screenshots that exist
   in .cache/shots/, and writes lib/data/images.ts.

   No photographs in this list (Srinivasan's own photos come from
   PHOTO_MANIFEST, below). Screenshots come from scripts/shoot-tools.ts; generated
   entries are drawn in code (lib/livery.ts, lib/diagram.ts) and rendered
   inline, so their text is real markup. Order matters: no two entries of
   the same kind sit next to each other, and two tiles of one project sit at
   least four apart, so a screen of the carousel never shows a caption twice.

   alt, focal and captions are drafts for Srinivasan to check at
   Checkpoint 2. */

export type ImageUse = "track" | "carousel" | "menu" | "socials";

export type ImageSource = {
  id: string;
  /** Project slug: the caption's title and year come from the project. */
  slug: string;
  kind: "screenshot" | "generated";
  /** screenshot: the shoot-tools size. generated: what is drawn. */
  source: "desktop" | "phone" | "livery" | "diagram";
  alt: string;
  focal: [number, number];
  use: ImageUse[];
};

export const IMAGE_SET: ImageSource[] = [
  { id: "self-healing-dashboard", slug: "self-healing-deployment", kind: "screenshot", source: "desktop", alt: "The Self-Healing Deployment dashboard, showing a release moving through its health gates.", focal: [0.5, 0.35], use: ["carousel", "menu"] },
  /* The track's own Self-Healing tile, so no screenshot shows in both the carousel and the track. */
  { id: "self-healing-phone", slug: "self-healing-deployment", kind: "screenshot", source: "phone", alt: "The Self-Healing Deployment dashboard on a phone screen, with its deployment timeline and one rollback.", focal: [0.5, 0.3], use: ["track"] },
  { id: "repo2graph-livery", slug: "repo2graph", kind: "generated", source: "livery", alt: "The repo2graph helmet livery, side view, with 78 on the side and the red brand stripe over the crown.", focal: [0.5, 0.5], use: ["track", "carousel", "menu", "socials"] },
  { id: "pdf-tools-app", slug: "pdf-tools", kind: "screenshot", source: "desktop", alt: "PDF Tools running in the browser, with its list of PDF operations.", focal: [0.5, 0.3], use: ["track", "carousel", "menu"] },
  { id: "cairn-livery", slug: "cairn", kind: "generated", source: "livery", alt: "The Cairn helmet livery, side view.", focal: [0.5, 0.5], use: ["track", "carousel", "menu"] },
  { id: "doc2md-site", slug: "doc2md-action", kind: "screenshot", source: "desktop", alt: "The doc2md-action site, showing a document converted to Markdown.", focal: [0.5, 0.3], use: ["track", "carousel", "menu"] },
  { id: "self-healing-diagram", slug: "self-healing-deployment", kind: "generated", source: "diagram", alt: "Diagram of the Self-Healing Deployment pipeline as numbered steps.", focal: [0.5, 0.5], use: ["track", "carousel"] },
  { id: "vfactor-site", slug: "vfactor-solutions", kind: "screenshot", source: "desktop", alt: "The vFactor Solutions client site home page.", focal: [0.5, 0.3], use: ["track", "carousel"] },
  { id: "tokenmiser-livery", slug: "tokenmiser", kind: "generated", source: "livery", alt: "The tokenmiser helmet livery, side view.", focal: [0.5, 0.5], use: ["carousel", "socials"] },
  { id: "pdf-tools-phone", slug: "pdf-tools", kind: "screenshot", source: "phone", alt: "PDF Tools on a phone screen.", focal: [0.5, 0.3], use: ["carousel"] },
  { id: "cairn-diagram", slug: "cairn", kind: "generated", source: "diagram", alt: "Diagram of how Cairn is built, as numbered steps.", focal: [0.5, 0.5], use: ["carousel"] },
];

/* Photographs (v14 owner decision, 9 December 2026: this overrides §13's
   "no photographs"). Only Srinivasan's own photographs, never stock or a
   stand-in. They are not listed here: he drops them into PHOTO_DIR with a
   PHOTO_MANIFEST beside them, and scripts/prep-images.ts turns each one
   into a `kind: "photo"` entry used only by the home track, where it sits
   greyscale at rest and turns full colour near the middle of the screen,
   captioned "PLACE, YEAR". With no manifest the track is unchanged. */
export const PHOTO_DIR = "assets-src/photos";
export const PHOTO_MANIFEST = `${PHOTO_DIR}/photos.json`;

/** One entry of assets-src/photos/photos.json. The array order is the
    order the photos appear in along the track. */
export type PhotoSource = {
  /** The file name inside assets-src/photos/ (JPEG, PNG, WebP, AVIF, TIFF or HEIF). */
  file: string;
  /** Where it was taken, as the caption should read: "Chennai". */
  place: string;
  /** The year it was taken. */
  year: number;
  /** What the photo shows, for screen readers. */
  alt: string;
  /** The point to keep in frame when cropping, 0–1 from the left and top. Default [0.5, 0.5]. */
  focal?: [number, number];
};
