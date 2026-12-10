/* What a livery's painter (liveryKit.ts) and its shader (celMaterial.ts)
   agree on. Numbers and types only: this is the one livery file in the
   home page's first load, besides the two baked pictures it describes. */

/** The wall's latitudes, and the cap's radius from the crown, in degrees.
    The shader crosses from one to the other at JOIN. */
export const WALL = { top: 56, bottom: -62 } as const;
export const CAP = 54;
export const JOIN = 42;

/** The shader's share of a livery. */
export type HelmetPaint = {
  /** The visor's tint, and the colour its lower half reflects. */
  visor: [string, string];
  /** The sheen at the shell's edges: the pearl or candy flip. */
  flip: string;
  /** How strong the flip is, 0 to 1. */
  sheen?: number;
  /** The visor strip's lower edge, up the visor from its middle (0) to its
      top (1). Above it the paint shows; 1 is no strip. */
  strip?: number;
  /** The trim round the bottom edge. */
  trim?: string;
};

/** The home helmet. Its art is liveryHome.ts, which no page loads:
    scripts/render-helmets.ts (--home) bakes it to these two pictures. */
export const HOME = {
  wall: "/img/helmets/s78-wall",
  cap: "/img/helmets/s78-cap",
  paint: { visor: ["#05070b", "#24639a"], flip: "#2f86d8", sheen: 1, strip: 0.45 } satisfies HelmetPaint as HelmetPaint,
};
