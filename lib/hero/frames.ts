"use client";

import { HEAD_FRAMES } from "./headFrames";

/* The head's frame sequence (PROMPT.md §13, "Playback"): decoded once into
   ImageBitmaps, then drawn into one texture (3D path) or one canvas (2D
   path) as the look-up plays. Never one GPU texture per frame. Once the hold
   frame is on screen, every other bitmap is closed.

   Each frame is tried as AVIF first; if the browser can't decode it, that
   frame and every later one come from the WebP fallback. */

export type HeadSet = "desktop" | "phone";

export type HeadFrames = {
  /** The look-up frames, frame 0 head-down. Null once released. */
  look: (ImageBitmap | null)[];
  hold: ImageBitmap;
  /** The bitmap for look-up progress 0..1 (1 = the hold frame). */
  at(progress: number): ImageBitmap;
  /** Close every bitmap except the hold frame. */
  release(): void;
};

let avif: boolean | null = null;

export async function decode(base: string, flipY: boolean): Promise<ImageBitmap> {
  const opts: ImageBitmapOptions = { imageOrientation: flipY ? "flipY" : "from-image", premultiplyAlpha: "none" };
  if (avif !== false) {
    try {
      const res = await fetch(`${base}.avif`);
      if (!res.ok) throw new Error(String(res.status));
      const bmp = await createImageBitmap(await res.blob(), opts);
      avif = true;
      return bmp;
    } catch {
      avif = false;
    }
  }
  const res = await fetch(`${base}.webp`);
  if (!res.ok) throw new Error(`${base}.webp: ${res.status}`);
  return createImageBitmap(await res.blob(), opts);
}

/**
 * Load a set. `flipY` for WebGL (three.js ignores flipY on ImageBitmaps).
 * `holdOnly` when the entrance will not play (a route back to home,
 * reduced motion): only the hold frame is fetched.
 */
export async function loadHeadFrames(
  set: HeadSet,
  { flipY = false, holdOnly = false, onProgress }: { flipY?: boolean; holdOnly?: boolean; onProgress?: (f: number) => void } = {},
): Promise<HeadFrames> {
  const spec = HEAD_FRAMES[set];
  /* The desktop set has its hold frame apart; the phone set ends on it. */
  const lookUrls: readonly string[] = holdOnly ? [] : set === "desktop" ? spec.look : spec.look.slice(0, -1);
  const holdUrl = set === "desktop" ? HEAD_FRAMES.desktop.hold : spec.look[spec.look.length - 1];
  let done = 0;
  const total = lookUrls.length + 1;
  const tick = <T,>(v: T) => {
    done++;
    onProgress?.(done / total);
    return v;
  };
  /* Frame 0 and the hold frame first: the first and last things shown. */
  const [hold, ...look] = await Promise.all([holdUrl, ...lookUrls].map((u) => decode(u, flipY).then(tick)));
  const frames: (ImageBitmap | null)[] = look;
  return {
    look: frames,
    hold,
    at(progress) {
      if (progress >= 1 || frames.length === 0) return hold;
      const i = Math.max(0, Math.floor(progress * frames.length));
      return frames[i] ?? hold;
    },
    release() {
      frames.forEach((b, i) => {
        b?.close();
        frames[i] = null;
      });
      frames.length = 0;
    },
  };
}
