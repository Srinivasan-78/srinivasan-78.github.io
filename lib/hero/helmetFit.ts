import { HEAD_FRAMES } from "./headFrames";

/* Where the head plane and the #78 helmet sit (PROMPT.md §13, "Helmet fit
   over the head"). Numbers only: nothing lives only in the browser.

   Units: the head plane is 2 units tall (1 unit = 500 px of the 1,000 px
   desktop frame). The rig's origin is the neck pivot, measured on the hold
   frame (public/img/head/hold) at x 365, y 695: the base of the neck, where
   the collar opens. The 2° dip before the look-up rotates about it.

   Measured on the hold frame: hair top y 75, chin y 690, hair x 130–585.
   So the head's centre sits 0.63 above the pivot, and it is 1.23 tall and
   0.91 wide.

   HELMET_FIT places the helmet (public/models/helmet.glb) over that head:
   the shell covers the hair, the chin bar sits just under the jaw and the
   visor's centre (0.4975 up the model) lands on the eye line, y ≈ 390.
   Refit if the clip is replaced. */

const PX = 500;

export const HEAD_PLANE = {
  width: HEAD_FRAMES.desktop.width / PX,
  height: HEAD_FRAMES.desktop.height / PX,
  /** The plane's centre, measured from the neck pivot. */
  centre: { x: (HEAD_FRAMES.desktop.width / 2 - 365) / PX, y: (695 - HEAD_FRAMES.desktop.height / 2) / PX },
} as const;

/* The rest of both shoulders (scripts/head-sleeves.ts), which the clip
   crops: one image over the frames, in frame px, and where its plane sits
   from the neck pivot. */
const SLEEVE_BOX = { x: -104, y: 716, w: 949, h: 284 };
export const SLEEVES = {
  src: "/img/head/sleeves",
  ...SLEEVE_BOX,
  width: SLEEVE_BOX.w / PX,
  height: SLEEVE_BOX.h / PX,
  centre: { x: (SLEEVE_BOX.x + SLEEVE_BOX.w / 2 - 365) / PX, y: (695 - (SLEEVE_BOX.y + SLEEVE_BOX.h / 2)) / PX },
} as const;

export const HELMET_FIT = {
  /** Applied to the helmet's own group, in the pivot's space. The model is
      1 unit tall with its origin at the bottom of the chin bar
      (scripts/prep-helmet.ts), so position.y is where the chin bar ends. */
  /* y -0.02: the chin bar ends at y ≈ 740 on the hold frame, clear of the
     "S78" collar patch (its letters start at y 745); the shell still
     covers the hair top (y 75) with room. */
  position: [-0.01, -0.02, 0] as [number, number, number],
  rotation: [0, 0, 0] as [number, number, number],
  scale: [1.35, 1.35, 1.35] as [number, number, number],
  /** The helmet's vertical span in its own units, and the span's centre:
      used to frame the helmet alone in the deep dive. */
  span: { height: 1, centreY: 0.5 },
} as const;

/** The helmet alone, in the pivot's space: what the deep-dive box frames,
    with the same margin round the shell as before (1.21× its height). */
export const HELMET_FRAME = {
  height: HELMET_FIT.span.height * HELMET_FIT.scale[1] * 1.21,
  centreY: HELMET_FIT.position[1] + HELMET_FIT.span.centreY * HELMET_FIT.scale[1],
} as const;
