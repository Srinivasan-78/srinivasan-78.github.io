import { HOME } from "./liveryChart";
import { type Art, type Ink, rays, type TextStyle } from "./liveryKit";

/* The #78 helmet's own livery: the home page's helmet. The suit's navy and
   sky-blue piping, his red, and his projects as its sponsors: a red tongue
   over the crown, a white and red sweep round the visor, his name on the
   visor strip.

   No page loads this file. scripts/render-helmets.ts --home bakes it to
   two pictures (liveryChart.ts HOME): run that after changing it, then
   --over and helmet-svg.ts. */

const NAVY = "#0b1b36";
const RED = "#e8112d";
const WHITE = "#f7f7f6";
const SKY = "#4fb3e8";
const INK = "#04060b";

/* ------------------------------------------------ the sponsors' marks */

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const line = (d: string, stroke = SKY, w = 13): Ink[] => [{ d, stroke, w }];
const GRAPH: Ink[] = [...line("M-34 30L-4-34L38 18Z", WHITE, 10), { d: dot(-34, 30, 17) + dot(-4, -34, 17) + dot(38, 18, 17), fill: SKY }];
const TOKEN: Ink[] = [{ d: dot(0, 0, 50) + "M0-28L28 0L0 28L-28 0Z", fill: WHITE }];
const STONES: Ink[] = [{ d: "M-48 34c0-30 96-30 96 0s-96 22-96 0ZM-32-2c0-24 64-24 64 0s-64 18-64 0ZM-18-34c0-20 36-20 36 0s-36 14-36 0Z", fill: WHITE }];
const LOOP: Ink[] = line("M40 10A41 41 0 1 1 18-37M22-58v26h-26", SKY, 15);
const COIN: Ink[] = [...line(dot(0, 0, 42), WHITE, 14), { d: "M-14-24h16a17 17 0 0 1 0 34h-4v16h-12Z", fill: SKY }];
const EYE: Ink[] = [...line("M-52 0C-28-42 28-42 52 0C28 42-28 42-52 0Z", WHITE, 11), { d: dot(0, 0, 17), fill: SKY }];
const PAGE: Ink[] = [{ d: "M-36-50H14L38-24V50H-36ZM-18-4H20V6H-18ZM-18 18H20V28H-18Z", fill: WHITE }];
const CLOUD: Ink[] = [{ d: "M-30 34a28 28 0 0 1-2-56a36 36 0 0 1 68 2a27 27 0 0 1-2 54Z", fill: WHITE }];

export const HOME_LIVERY: Art = {
  paint: HOME.paint,
  draw(b) {
    b.base({ v: [[-50, "#04070e"], [-18, "#0a1830"], [30, "#12294f"], [90, "#0d1f40"]] });
    b.area(rays([0, 4], 30, 160, 26, 0.5, 3), "rgb(60 130 210 / 0.1)", [], "near");

    /* The sweep: out from under the visor, back and up to the tail. */
    b.sweep("-12,-27 -48,-25 -78,-14 -108,5 -142,17 -184,19", [0, 3, 8, 9, 8, 7], RED, [[INK, 0.8]]);
    b.sweep("0,-22.8 -15,-22.5 -32,-21 -58,-14 -82,3 -112,21 -150,32 -184,34", [3.4, 4.2, 9, 13, 12, 11, 12], WHITE, [[SKY, 1.6], [INK, 0.8]], "whole");

    /* The red tongue: from the strip, over the crown, to a shield behind. */
    b.crown("0,72 | 9,57 15,40 16,10 11,-26 13,-46 23,-66 20,-84 | 0,-104 | -20,-84 -23,-66 -13,-46 -11,-26 -16,10 -15,40 -9,57 0,72", RED, [[SKY, 4], [INK, 3.1], [WHITE, 2.4]]);

    /* The chin's lip. */
    b.area("0,-37.7 -12,-37.9 -25,-37.7 -44,-35.5 -62,-30 | -56,-37 -40,-45 -22,-48 0,-48", RED, [[INK, 1.6], [WHITE, 1]], "whole");

    /* The strip and his name, with a red flick off each end. */
    b.strip(WHITE, [[SKY, 1.5], [INK, 0.5]]);
    b.area("-43,26 -60,25.5 -80,26 -104,31 | -84,19 -68,10 -50,6 | -46,18 -43,26", RED, [[INK, 1.4], [WHITE, 0.8]]);
    b.text("SRINIVASAN", 0, 18.2, 6.8, NAVY, { track: 0.02 });

    b.text("S78", 0, 55, 9.5, WHITE, { slant: 8 });
    b.text("78", -102, -10, 31, WHITE, { slant: 10, edges: [[INK, 2.6], [RED, 1.7]] });
    b.text("78", 180, 22, 20, WHITE, { slant: 8 });

    /* The sponsors. */
    const mona: Partial<TextStyle> = { face: "M", weight: 750 };
    b.text("repo2graph", 0, -31, 5, WHITE, { ...mona, icon: GRAPH });
    b.text("tokenmiser", -26, -41.8, 3.3, WHITE, { ...mona, icon: TOKEN, side: "near", turn: 4 });
    b.text("doc2md", -25, -41.8, 3.8, WHITE, { ...mona, side: "far", turn: 4 });
    b.text("Cairn", -31, 34.5, 4.2, WHITE, { ...mona, icon: STONES, turn: -8, side: "near" });
    b.text("multi*AI*", -29.5, 34.2, 4, WHITE, { ...mona, alt: SKY, turn: -8, side: "far" });
    b.text("Pi Image Tools", -76, -36, 3.2, NAVY, { ...mona, weight: 800, plate: [WHITE, 34, 34, 26] });
    b.text("SELF-HEALING", -118, -31.5, 2.6, WHITE, { icon: LOOP, track: 0.04 });
    b.text("authormark", -144, 4, 3.2, WHITE, { ...mona, icon: EYE });
    b.text("PDF TOOLS", -144, -4, 3.2, WHITE, { icon: PAGE });
    b.text("multi-cloud", -144, -12, 3.2, WHITE, { ...mona, weight: 600, icon: CLOUD });
    b.text("PENNYWRIGHT", -144, -20, 2.9, WHITE, { icon: COIN });
    b.text("SRINIVASAN", 180, -21.5, 3.2, WHITE, { track: 0.06 });
    b.text("srinidevops.com", 180, -26.8, 2.3, SKY, { face: "M", weight: 650 });
  },
};
