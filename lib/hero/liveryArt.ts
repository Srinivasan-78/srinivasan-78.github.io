import { type Art, belt, type Brush, disc, type Edges, flat, gon, type Ink, type Loop, polar, type Pt, pts, rays, star, sweep, type TextStyle, wedge } from "./liveryKit";

/* The project helmets (v15): one livery each, by slug. Lazy only: reached
   through liveryTexture.ts (and the scripts), never from the home page's
   first load, and nothing here imports lib/projects.ts.

   Each has its own base coat, its own composition and its own place for
   the 78; what they share is a helmet's grammar (.cache/round2/
   helmet-principles.md): a dark or candy base, one big move, pinstriped
   edges, a crown to be seen from above, a name on the visor strip, the
   project's emblem. Shapes are given for the near side (t −180 the rear,
   0 the visor): liveryKit.ts explains the coordinates. */

/** The ink between panels. */
const K = "#060607";
const CREAM = "#fbf0df";
const WHITE = "#f8f8f6";

/* Park and Miller: the same numbers in every browser. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const ring = (c: Pt, r0: number, r1: number): Loop[] => [disc(c, r1, 72), disc(c, r0, 72)];
/** A rectangle by its middle and size, degrees. */
const box = (t: number, f: number, w: number, h: number): Loop => [
  [t - w / 2, f - h / 2],
  [t + w / 2, f - h / 2],
  [t + w / 2, f + h / 2],
  [t - w / 2, f + h / 2],
];
const mona = (weight: number): Partial<TextStyle> => ({ face: "M", weight });

type Opts = Parameters<Brush["text"]>[5];
/** The number. */
const num = (b: Brush, t: number, f: number, size: number, fill: string, edges: Edges = [], o: Opts = {}) =>
  b.text("78", t, f, size, fill, { slant: 10, edges, ...o });
/** The project's name on the strip, at both ends (it reads from the side),
    with the number between them. */
const sign = (b: Brush, name: string, fill: string, o: Opts & { size?: number; mid?: string } = {}) => {
  const { size = 5.4, mid = fill, ...rest } = o;
  b.text(name, -33.5, 17.6, size, fill, { max: 27, ...rest });
  if (mid) b.text("78", 0, 18.4, 6.4, mid, { slant: 10 });
};

/* ----------------------------------------------------------- the emblems */

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const st = (d: string, stroke: string, w = 12): Ink => ({ d, stroke, w });
const fl = (d: string, fill: string): Ink => ({ d, fill });

const MARK = {
  graph: (a: string, c: string): Ink[] => [st("M-36 30L-4-34L40 20Z", a, 10), fl(dot(-36, 30, 17) + dot(-4, -34, 17) + dot(40, 20, 17), c)],
  loop: (a: string): Ink[] => [st("M40 8A41 41 0 1 1 18-37M22-60v28h-28", a, 15)],
  hash: (a: string): Ink[] => [st("M-14-46L-26 46M24-46L12 46M-44-18H40M-46 18H38", a, 15)],
  stones: (a: string): Ink[] => [fl("M-48 36c0-30 96-30 96 0s-96 20-96 0ZM-33-1c0-24 66-24 66 0s-66 18-66 0ZM-19-34c0-21 38-21 38 0s-38 14-38 0Z", a)],
  hammer: (a: string): Ink[] => [fl("M-44-46H26Q44-46 48-28H12V50H-12V-16H-44Z", a)],
  token: (a: string): Ink[] => [fl(dot(0, 0, 50) + "M0-28L28 0L0 28L-28 0Z", a)],
  eye: (a: string, c: string): Ink[] => [st("M-52 0C-28-42 28-42 52 0C28 42-28 42-52 0Z", a, 11), fl(dot(0, 0, 18), c)],
  cloud: (a: string): Ink[] => [fl("M-30 34a28 28 0 0 1-2-56a36 36 0 0 1 68 2a27 27 0 0 1-2 54Z", a)],
  vee: (a: string): Ink[] => [fl("M-54-44H-26L0 10 26-44H54L0 52Z", a)],
  pages: (a: string): Ink[] => [fl("M-18-50H24L44-30V28H-18ZM-44-28H-28V40H24V52H-44Z", a)],
  bars: (a: string): Ink[] => [fl("M-50-10h14v20h-14ZM-28-32h14v64h-14ZM-6-50h14v100h-14ZM16-26h14v52h-14ZM38-12h14v24h-14Z", a)],
  hub: (a: string): Ink[] => [st("M0 0V-40M0 0L38-12M0 0L24 34M0 0L-24 34M0 0L-38-12", a, 9), fl(dot(0, 0, 15) + dot(0, -40, 13) + dot(38, -12, 13) + dot(24, 34, 13) + dot(-24, 34, 13) + dot(-38, -12, 13), a)],
  bolt: (a: string): Ink[] => [fl("M14-56L-36 10H-4L-14 56L36-12H4Z", a)],
  book: (a: string): Ink[] => [fl("M-4-30C-18-42-38-42-52-36V38C-38 32-18 32-4 42ZM4-30C18-42 38-42 52-36V38C38 32 18 32 4 42Z", a)],
  play: (a: string): Ink[] => [fl("M-36-48L48 0L-36 48Z", a)],
  cube: (a: string, c: string, d: string): Ink[] => [fl("M0-52L46-27L0-2L-46-27Z", a), fl("M-46-22L-3 2V52L-46 28Z", c), fl("M46-22L3 2V52L46 28Z", d)],
  card: (a: string): Ink[] => [fl("M-34-50H16L36-30V50H-34ZM-22-40h9v20h-9ZM-6-40h9v20h-9ZM10-40h9v20h-9Z", a)],
  flask: (a: string): Ink[] => [fl("M-18-52H18V-40H11V-12L44 42Q48 52 36 52H-36Q-48 52-44 42L-11-12V-40H-18ZM-22 18H22L32 38H-32Z", a)],
  power: (a: string): Ink[] => [st("M-25-34A42 42 0 1 0 25-34M0-52V2", a, 15)],
  shrink: (a: string): Ink[] => [st("M-50-50L-16-16M-16-44V-16H-44M50 50L16 16M16 44V16H44M50-50L16-16M16-44V-16H44M-50 50L-16 16M-16 44V16H-44", a, 13)],
  iris: (a: string): Ink[] => {
    const at = (r: number, i: number) => `${Math.round(r * Math.cos(i * 0.897598))} ${Math.round(r * Math.sin(i * 0.897598))}`;
    return [st(dot(0, 0, 46) + [0, 1, 2, 3, 4, 5, 6].map((i) => `M${at(46, i)}L${at(20, i + 1.75)}`).join(""), a, 8)];
  },
  gauge: (a: string, c: string): Ink[] => [st("M-44 30A52 52 0 1 1 44 30", a, 13), st("M0 12L26-26", c, 12), fl(dot(0, 12, 11), c)],
  pulse: (a: string): Ink[] => [st("M-54 6H-26L-12-34L10 40L24 6H54", a, 13)],
};

/* ---------------------------------------------------------- the liveries */

/* Petrol and copper: a faceted code graph, its edges soldered in copper. */
const repo2graph: Art = {
  paint: { visor: ["#070706", "#a55c26"], flip: "#3fe0d2", sheen: 0.45, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#01171c"], [-12, "#04363f"], [40, "#0a5f68"], [90, "#053d46"]] });
    const n: Pt[] = [[-190, 42], [-158, 46], [-124, 40], [-92, 34], [-170, 16], [-140, 20], [-108, 14], [-78, 12], [-186, -10], [-152, -8], [-122, -12], [-90, -8], [-66, -14], [-166, -32], [-134, -34], [-104, -32], [-74, -32], [-50, -26], [-30, -30]];
    const tri = [[0, 1, 4], [1, 5, 4], [1, 2, 5], [2, 6, 5], [2, 3, 6], [3, 7, 6], [4, 9, 8], [4, 5, 9], [5, 10, 9], [5, 6, 10], [6, 11, 10], [6, 7, 11], [7, 12, 11], [8, 9, 13], [9, 14, 13], [9, 10, 14], [10, 15, 14], [10, 11, 15], [11, 16, 15], [11, 12, 16], [12, 17, 16]];
    const tone = ["#12838c", "#053b44", "#0e9aa3", "#032a31", "#0a5f68", "#16b0b3", "#064c55"];
    tri.forEach((t, i) => b.area(t.map((j) => n[j]), tone[(i * 5 + 2) % 7]));
    const seen = new Set<string>();
    for (const t of [...tri, [17, 18]])
      t.forEach((a, i) => {
        const c = t[(i + 1) % t.length];
        const key = `${Math.min(a, c)}-${Math.max(a, c)}`;
        if (!seen.has(key)) b.line([n[a], n[c]], "#e8954f", 0.75);
        seen.add(key);
      });
    n.slice(1).forEach((p, i) => b.area(disc(p, i % 3 ? 1.9 : 2.8, 20), "#ffc48a", [[K, 0.5]]));
    /* The copper keel. */
    b.area("0,-33 -30,-36 -62,-38 -100,-35 -140,-24 -180,-19 | -180,-60 0,-60", { h: [[0, "#ffd2a0"], [60, "#ee9c55"], [110, "#b5622a"], [150, "#ee9c55"], [180, "#a4551f"]] }, [[CREAM, 1.5], [K, 0.7]], "whole");
    num(b, -106, -6, 27, CREAM, [["#02191e", 2.6], ["#e8954f", 1.1]]);
    b.crown("0,56 | 14,30 18,0 13,-30 8,-56 | -8,-56 -13,-30 -18,0 -14,30 0,56", "#03272e", [["#e8954f", 1.2]]);
    for (const [x, y] of [[0, 40], [-11, 12], [11, 12], [-7, -22], [7, -22]]) b.crown([[0, -2], [0.7, -2], [x + 0.5, y], [x - 0.5, y]], "#e8954f");
    for (const [x, y, r] of [[0, 40, 4], [-11, 12, 3], [11, 12, 3], [-7, -22, 3], [7, -22, 3], [0, -2, 6]]) b.crown(Array.from({ length: 24 }, (_, i): Pt => [x + r * Math.sin(i * 0.2618), y + r * Math.cos(i * 0.2618)]), "#ffc48a", [[K, 0.5]]);
    b.strip("#e8954f", [[CREAM, 1], [K, 0.5]]);
    sign(b, "REPO2GRAPH", "#03272e");
    b.text("repo2graph", -44, -41, 3.6, "#1d0d02", { ...mona(800) });
    b.mark(180, -2, 16, MARK.graph("#e8954f", CREAM));
    b.text("REPO2GRAPH", 180, -24, 4, "#1d0d02");
  },
};

/* Emerald: a heartbeat splits the shell, and the loop that restarts it. */
const selfHealing: Art = {
  paint: { visor: ["#040806", "#19e093"], flip: "#3dffb0", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-20, "#00a763"], [10, "#12cf82"], [50, "#19e093"], [90, "#08b06b"]] });
    const beat: Pt[] = [[-186, 2], [-166, 2], [-160, 9], [-154, 2], [-147, 2], [-142, -12], [-131, 38], [-118, -36], [-110, 13], [-104, 2], [-90, 2], [-84, 9], [-78, 2], [-40, 2]];
    b.area([...beat, [-40, -70], [-186, -70]], { v: [[-45, "#001b11"], [-10, "#00422a"], [30, "#00573a"]] });
    b.area("0,-24 -34,-26 -66,-36 -92,-50 | -92,-60 0,-60", WHITE, [["#19e093", 1.4], [K, 0.7]], "whole");
    b.line(beat, "#001b11", 5);
    b.line(beat, WHITE, 3);
    num(b, -86, -17, 25, WHITE, [["#001b11", 1.8], ["#19e093", 0.9]]);
    b.text("self-healing", -92, 21, 5.4, "#00432b", mona(850));
    for (const r of [10, 18, 26]) b.crown(Array.from({ length: 64 }, (_, i): Pt => [r * Math.sin(i * 0.0785 - 2.2), r * Math.cos(i * 0.0785 - 2.2)]).concat(Array.from({ length: 64 }, (_, i): Pt => [(r - 4) * Math.sin(2.75 - i * 0.0785), (r - 4) * Math.cos(2.75 - i * 0.0785)])), WHITE);
    b.crown("-29,12 | -13,12 | -21,24", WHITE);
    b.strip(WHITE, [["#001b11", 0.7]]);
    sign(b, "SELF-HEALING", "#006b42", { size: 4.4 });
    b.mark(0, -34, 12, MARK.loop("#00a763"));
    b.text("ROLLBACK READY", -34, -38, 2.6, "#006b42", { track: 0.06, turn: 8 });
    b.mark(180, 27, 24, MARK.loop(WHITE));
    b.text("SELF-HEALING", 180, -14, 4, WHITE);
    b.text("DEPLOYMENT", 180, -20.5, 3.2, "#19e093", { track: 0.14 });
  },
};

/* Pearl, cobalt and highlighter: a page being turned. */
const doc2md: Art = {
  paint: { visor: ["#05070f", "#3f63ff"], flip: "#5f86ff", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#d9dde6"], [0, "#f6f7f9"], [90, "#ffffff"]] });
    /* The lines of the page, two of them marked. */
    b.area([[-30, -14.5], [-80, -14.5], [-80, -20.5], [-30, -20.5]], "#ffd21f");
    b.area([[-30, -28.5], [-64, -28.5], [-64, -34.5], [-30, -34.5]], "#ffd21f");
    const r = dice(41);
    for (let f = 40; f > -42; f -= 7) {
      let t = -30 - r() * 6;
      while (t > -120) {
        const w = 6 + r() * 12;
        b.area([[t, f], [t, f - 2.2], [t - w, f - 2.2], [t - w, f]], f < -14 && f > -18 && t > -78 ? "#8a6f00" : "#c3cbdb");
        t -= w + 2.6;
      }
    }
    /* The page turned: cobalt behind it, its edge curling over. */
    b.area("-72,90 -82,62 -94,34 -101,6 -105,-22 -104,-62 | -181,-62 | -181,90", { h: [[70, "#3d63ff"], [125, "#1c3cf0"], [180, "#0b1a8f"]] });
    b.area("-66,74 -82,58 -96,30 -103,2 -106,-26 -104,-54 | -97,-30 -92,0 -82,32 -66,74", { h: [[66, "#eef2fb"], [94, "#b8c4dc"], [106, "#f4f6fb"]] }, [[K, 0.9]]);
    num(b, -127, 2, 31, WHITE, [["#0b1a8f", 2], ["#ffd21f", 1]]);
    b.text("#", -78, 0, 21, "#1c3cf0", { ...mona(900), slant: 6 });
    b.mark(0, 58, 24, MARK.hash("#1c3cf0"));
    b.strip("#ffd21f", [[K, 0.7]]);
    sign(b, "DOC2MD", "#0b1238");
    b.area("0,-27 -26,-28 -44,-35 | -50,-60 0,-60", "#1a36e0", [["#ffd21f", 1.6], [K, 0.6]], "whole");
    b.text("*doc*2md", 0, -37, 5, WHITE, { ...mona(800), alt: "#ffd21f" });
    b.text("# ## ###", 180, -20, 4.4, "#9fb6ff", mona(800));
    b.mark(180, 14, 26, MARK.hash("#ffd21f"));
  },
};

/* Night ridge: amber dawn behind layered hills, a cairn on the skyline. */
const cairn: Art = {
  paint: { visor: ["#0a0714", "#d06a1c"], flip: "#8f7bff", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-18, "#ffb43c"], [-2, "#f27a2c"], [14, "#a83a5e"], [30, "#3d2166"], [52, "#15133f"], [90, "#08081f"]] });
    const r = dice(7);
    for (let i = 0; i < 90; i++) {
      const p: Pt = [-180 * r(), 32 + 56 * r() ** 0.8];
      b.area(disc(p, 0.35 + 0.5 * r(), 8), "#fff3d6");
    }
    b.area(disc([-104, 4], 23), "#ffe7a8", [["#ffcf6b", 1.6]]);
    num(b, -104, 6, 25, "#2a1650", [], { slant: 0, ...mona(850) });
    const ridge = (f0: number, rise: number, step: number, seed: number, c: string, e?: string) => {
      const q = dice(seed);
      const top: Pt[] = [];
      for (let t = -186, up = true; t <= 190; t += step * (0.7 + q() * 0.6), up = !up) top.push([t, f0 + (up ? 1 : -1) * rise * (0.3 + 0.7 * q())]);
      b.area([...top, [196, -66], [-190, -66]], c, e ? [[e, 0.8]] : [], "near");
    };
    ridge(-12, 6, 15, 12, "#7b3a6b", "#ffb45f");
    ridge(-21, 7, 18, 31, "#3c2360", "#a14f7d");
    ridge(-31, 6, 22, 77, "#150f33", "#5b3a86");
    b.mark(-70, -6.5, 12, MARK.stones("#150f33"));
    b.mark(-148, -8, 14, MARK.stones("#150f33"));
    for (const s of [[0, 30], [20, 22], [34, 2], [26, -24], [4, -38], [-22, -28], [-30, 0], [-16, 20]] as Pt[]) b.crown(star5(s, 2.6), "#ffcf6b");
    b.crown(star5([0, -4], 9), "#ffcf6b", [["#15133f", 0.6]]);
    b.strip("#ffb43c", [["#08081f", 0.8]]);
    sign(b, "CAIRN", "#15103a", { size: 6.2 });
    b.text("Cairn", 0, -38, 5.4, "#ffcf6b", { ...mona(650), track: 0.04 });
    b.text("OFFLINE FIRST", 180, -24, 3, "#ffcf6b", { track: 0.16 });
    b.mark(180, 2, 20, MARK.stones("#ffcf6b"));
  },
};
/** A four-point star, flat (crown art). */
const star5 = ([x, y]: Pt, r: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => [x + (i % 2 ? r * 0.28 : r) * Math.sin((i * Math.PI) / 4), y + (i % 2 ? r * 0.28 : r) * Math.cos((i * Math.PI) / 4)]);

/* Black and gold: the engraved rosette of a banknote, and a struck coin. */
const pennywright: Art = {
  paint: { visor: ["#0a0805", "#c79432"], flip: "#e9a83c", sheen: 0.32, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#020202"], [10, "#121110"], [60, "#1d1a15"], [90, "#0c0b0a"]] });
    const gold = { v: [[-50, "#7a4e10"], [-22, "#f9dd86"], [-8, "#b37d22"], [14, "#ffe9a6"], [34, "#a06c18"], [60, "#f5cf6b"], [90, "#9c6a1a"]] as [number, string][] };
    const c: Pt = [-106, -3];
    for (let j = 0; j < 7; j++)
      b.line(Array.from({ length: 361 }, (_, i) => polar(c, 29 - j * 2.4 + (6 - j * 0.4) * Math.sin((i * 12 + j * 26) * 0.017453), i)), j % 2 ? "#b98a2a" : "#f5cf6b", 0.62);
    b.area(ring(c, 38.5, 40), gold);
    b.area(Array.from({ length: 60 }, (_, i) => disc(polar(c, 36.8, i * 6), 0.7, 8)), gold);
    num(b, -106, -3, 25, "#ffe08a", [[K, 2.6], ["#c08a2c", 1]]);
    b.sweep("0,-25 -30,-28 -62,-40 -80,-52", [1, 5, 8, 8], gold, [[K, 0.8]]);
    b.sweep("-152,58 -154,36 -164,16 -178,4", [11, 10, 9, 8], gold, [[K, 0.8]]);
    const coin = (r: number, p: typeof gold | string, e: Edges = []) => b.crown(Array.from({ length: 72 }, (_, i): Pt => [r * Math.sin(i * 0.08727), r * Math.cos(i * 0.08727)]), p, e);
    coin(33, "#f5cf6b", [[K, 1]]);
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24;
      b.crown([[29.5, -0.05], [33, -0.05], [33, 0.05], [29.5, 0.05]].map(([r, o]): Pt => [r * Math.sin(a + o), r * Math.cos(a + o)]), "#8a5c16");
    }
    coin(27, "#b37d22", [["#ffe9a6", 0.8]]);
    b.mark(0, 88, 30, MARK.hammer("#2a1a04"));
    b.strip(gold, [[K, 0.7]]);
    sign(b, "PENNYWRIGHT", "#1a1206", { size: 4.6 });
    b.text("Pennywright", 0, -38, 4.4, "#f5cf6b", mona(600));
    b.area(disc([180, -2], 13), gold, [[K, 1]], "near");
    b.area(disc([180, -2], 10.5), "#b37d22", [["#ffe9a6", 0.7]], "near");
    b.mark(180, -2, 13, MARK.hammer("#2a1a04"));
    b.text("No. 78", 180, -23, 3.6, "#f5cf6b", { ...mona(500), track: 0.1 });
  },
};

/* Gunmetal and lime: the bill, falling bar by bar. */
const tokenmiser: Art = {
  paint: { visor: ["#060805", "#7da312"], flip: "#b8f000", sheen: 0.3, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#14181c"], [-4, "#39424a"], [34, "#69757f"], [60, "#39424a"], [90, "#20262b"]] });
    const r = dice(5);
    for (let i = 0; i < 11; i++) {
      const t = -176 + i * 11.4;
      const top = 38 - i * 7.2;
      b.area([[t, -62], [t + 8.6, -62], [t + 8.6, top], [t, top]], { v: [[-46, "#4c6a00"], [-20, "#8fc400"], [36, "#d8ff3a"]] }, [[K, 0.7]]);
      b.area([[t + 1.1, top - 1.2], [t + 2.2, top - 1.2], [t + 2.2, -62], [t + 1.1, -62]], "rgb(255 255 255 / 0.5)");
      for (let j = 1; j < 5; j++) if (r() < 0.85 - j * 0.16) b.area(box(t + 1.6 + r() * 5, top + j * 4.6, 3.2 - j * 0.4, 3.2 - j * 0.4), "#d8ff3a");
    }
    num(b, -93, 14, 27, WHITE, [[K, 2.6], ["#b8f000", 1.2]]);
    for (const [y, h] of [[36, 1.5], [29, 2.2], [21, 3.2], [11, 4.4], [-2, 5.8], [-18, 7.4], [-38, 9]]) b.crown([[-46, y], [46, y], [46, y - h], [-46, y - h]], "#b8f000");
    b.crown("-7,60 7,60 7,-60 -7,-60", "#14181c", [[K, 0.6]]);
    b.strip("#0c0f0a", [["#b8f000", 1]]);
    sign(b, "TOKENMISER", "#c8ff1e", { size: 4.8 });
    b.mark(-146, -30, 11, MARK.token("#14181c"));
    b.mark(0, -34, 12, MARK.token("#b8f000"));
    b.text("tokenmiser", 180, 12, 5, WHITE, { ...mona(800), plate: ["#14181c", 40, 60, 24] });
    b.text("SPEND LESS", 180, -1, 2.8, "#c8ff1e", { track: 0.2, plate: ["#14181c", 60, 60, 30] });
  },
};

/* Rust and verdigris: the eye that never shuts. */
const authormark: Art = {
  paint: { visor: ["#070505", "#1f8f7c"], flip: "#ff7a3c", sheen: 0.42, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#300d04"], [-8, "#8f3310"], [34, "#cf5a22"], [64, "#a23e14"], [90, "#5a1f0a"]] });
    const c: Pt = [-106, -2];
    b.area(rays(c, 30, 120, 36, 0.42, 0), "rgb(40 10 2 / 0.4)");
    const lid = "-168,2 -146,20 -118,30 -92,26 -68,10 -56,-4 | -72,-16 -96,-29 -120,-31 -146,-20 -168,2";
    b.area(lid, "#0b0706", [["#54e0c0", 1.7], [K, 0.8]]);
    b.area(disc(c, 24), "#0f5f54", [["#54e0c0", 0.8]]);
    b.area(rays(c, 17, 24, 40, 0.35), "#54e0c0");
    b.area(wedge(c, 0, 24, 20, 74), "rgb(140 255 224 / 0.35)");
    b.area(disc(c, 17), "#050404", [["#0f5f54", 0.8]]);
    num(b, -106, -2, 18, "#fff1e2", [], { slant: 8 });
    b.line("-176,14 -148,32 -116,42 -86,37 -60,22", "#54e0c0", 1);
    b.line("-160,-22 -128,-42 -100,-42", "#54e0c0", 1);
    const o = (r: number) => Array.from({ length: 64 }, (_, i): Pt => [r * Math.sin(i * 0.09817), r * Math.cos(i * 0.09817)]);
    b.crown(o(34), "#0b0706", [["#54e0c0", 1.2]]);
    b.crown(o(27), "#a23e14");
    b.crown(o(25), "#0b0706");
    b.crown(o(9), "#54e0c0");
    b.crown(o(6.5), "#0b0706");
    for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) b.crown([[x * 12 - y * 0.9, y * 12 - x * 0.9], [x * 12 + y * 0.9, y * 12 + x * 0.9], [x * 34 + y * 0.9, y * 34 + x * 0.9], [x * 34 - y * 0.9, y * 34 - x * 0.9]], "#54e0c0");
    b.strip("#0b0706", [["#54e0c0", 1]]);
    sign(b, "AUTHORMARK", "#54e0c0", { size: 4.8, mid: "#fff1e2" });
    for (let t = -30; t <= 30; t += 7.5) b.area([[t - 2.4, -29], [t + 2.4, -29], [t + 2.2, -46], [t - 2.2, -46]], "#0b0706", [["#54e0c0", 0.4]], "near");
    b.mark(180, 14, 22, MARK.eye("#54e0c0", "#fff1e2"));
    b.text("AUTHORMARK", 180, -12, 4.4, "#fff1e2");
    b.text("ON WATCH", 180, -19, 3, "#54e0c0", { track: 0.2 });
  },
};

/* Ice: four clouds, four blues, banked like weather. */
const multiCloud: Art = {
  paint: { visor: ["#060a14", "#2d86e8"], flip: "#4fb4ff", sheen: 0.35, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-10, "#7cc4f4"], [24, "#b6e2fc"], [60, "#d3effe"], [90, "#a9dafa"]] });
    const bank = (f0: number, slope: number, n: number, c: string, shift: number) => {
      const w = 180 / n;
      const top: Pt[] = [];
      for (let i = 0; i < n + 1; i++)
        for (let a = 0; a <= 180; a += 15) {
          const t = Math.min(0, shift - i * w - w / 2 + (w / 2) * Math.cos(a * 0.017453));
          top.push([Math.max(-180, t), f0 - ((t + 100) * slope) / 100 + w * 0.42 * Math.sin(a * 0.017453)]);
        }
      b.area([...top, [-180, -70], [0, -70]], c, [[WHITE, 1.5], [K, 0.6]], "whole");
    };
    bank(13, 13, 5, "#46b4f5", 18);
    bank(-2, 14, 6, "#1f7ee6", 15);
    bank(-15, 12, 7, "#174fb8", 12.857);
    bank(-27, 8, 8, "#0c2a6e", 11.25);
    num(b, -112, 28, 23, "#0c2a6e", [[WHITE, 1.3]]);
    const petal = (a: number, c: string) =>
      b.crown(Array.from({ length: 40 }, (_, i): Pt => {
        const u = i * 0.15708;
        const x = 13.5 * Math.sin(u);
        const y = 20 + 17 * Math.cos(u);
        return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
      }), c, [[WHITE, 1.2]]);
    ["#46b4f5", "#174fb8", "#0c2a6e", "#1f7ee6"].forEach((c, i) => petal(0.785 + i * 1.5708, c));
    b.strip("#0c2a6e", [[WHITE, 1]]);
    sign(b, "MULTI-CLOUD", "#ffffff", { size: 4.6 });
    b.mark(-78, -13, 13, MARK.cloud(WHITE));
    b.mark(-146, -12, 16, MARK.cloud(WHITE));
    b.text("multi-cloud", 0, -39, 4.4, WHITE, mona(750));
    b.text("FREE TIER", 180, 13.5, 4, WHITE);
    b.text("PLATFORM", 180, 8, 2.8, "#d6efff", { track: 0.18 });
  },
};

/* Ultraviolet: nested chevrons in chrome and coral, all pointing on. */
const vfactor: Art = {
  paint: { visor: ["#08050f", "#b23ac0"], flip: "#ff3fd0", sheen: 0.5, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#14042f"], [-6, "#3d0f9c"], [36, "#7a2cf5"], [66, "#4d16b8"], [90, "#26086b"]] });
    const chrome = { v: [[-50, "#6b7280"], [-26, "#f4f6fb"], [-12, "#9aa3b2"], [0, "#39404d"], [3, "#eef2f9"], [22, "#ffffff"], [40, "#a7b0bf"], [90, "#e6eaf2"]] as [number, string][] };
    const vee = (tip: number, w: number, up: number, p: Parameters<Brush["area"]>[1], e: Edges) =>
      b.area([...pts(`-184,${up} -150,${up - 2} -116,${up - 12} -84,${up - 33} ${tip},1`), [tip - 58, -62], [tip - 58 - w, -62], ...pts(`${tip - w},1 ${-84 - w * 0.75},${up - 33 - w * 0.4} -118,${up - 12 - w * 0.9} -150,${up - 2 - w} -184,${up - w}`)], p, e);
    vee(-56, 14, 70, chrome, [[K, 1]]);
    vee(-75, 7.5, 52, "#ff5a4e", [[K, 0.8]]);
    vee(-88, 3.4, 41, chrome, [[K, 0.6]]);
    num(b, -125, -4, 26, WHITE, [["#14042f", 2.2], ["#ff5a4e", 1.1]]);
    b.mark(0, 62, 24, MARK.vee("#ffffff"));
    b.mark(0, 78, 18, MARK.vee("#ff5a4e"));
    b.mark(0, 88, 13, MARK.vee("#ffffff"));
    b.strip(chrome, [[K, 0.7]]);
    sign(b, "VFACTOR", "#2a0a70", { size: 5.8 });
    b.area([[0, -25], [-34, -30], [-30, -36], [0, -32]], chrome, [[K, 0.6]], "whole");
    b.area([[0, -35], [-24, -39], [-21, -45], [0, -42]], "#ff5a4e", [[K, 0.6]], "whole");
    b.mark(180, 6, 24, MARK.vee(WHITE));
    b.text("VFACTOR SOLUTIONS", 180, -14, 3.2, WHITE, { track: 0.06 });
  },
};

/* Oxblood and cream: pages fanned from the chin. */
const pdfTools: Art = {
  paint: { visor: ["#0a0506", "#e0455c"], flip: "#ff5f6e", sheen: 0.42, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#2a0309"], [-8, "#6e0f1c"], [40, "#97182a"], [90, "#5c0d19"]] });
    /* A hand of pages, fanned. */
    const c: Pt = [-108, -56];
    const page = (a: number, fill: string) => {
      const s = Math.sin(a * 0.017453);
      const k = Math.cos(a * 0.017453);
      const p = ([x, y]: Pt): Pt => [x * k + y * s, y * k - x * s];
      b.area(flat(c, ([[-20, 8], [20, 8], [20, 67], [9, 78], [-20, 78]] as Pt[]).map(p)), fill, [["#2a0309", 1]]);
      b.area(flat(c, ([[9, 78], [9, 67], [20, 67]] as Pt[]).map(p)), "#c9a98a", [["#2a0309", 0.6]]);
      for (const y of [70, 62, 55]) b.area(flat(c, ([[-15, y], [y > 65 ? 4 : 15, y], [y > 65 ? 4 : 15, y - 2.4], [-15, y - 2.4]] as Pt[]).map(p)), "rgb(42 3 9 / 0.28)");
    };
    page(-76, "#8f1626");
    page(-52, "#c4475a");
    page(-27, "#e8b9a0");
    page(50, "#c4475a");
    page(25, "#e8b9a0");
    page(-2, CREAM);
    num(b, -109, -23, 28, "#97182a", [], { slant: 6, turn: -2 });
    b.crown("0,58 | 22,40 30,6 24,-34 10,-58 | -10,-58 -24,-34 -30,6 -22,40 0,58", CREAM, [["#2c050b", 1.2]]);
    for (const x of [-18, -9, 0, 9, 18]) b.crown([[x * 0.6, 50], [x * 0.6 + 1, 50], [x + 1, 6], [x * 0.8 + 1, -50], [x * 0.8, -50], [x, 6]], "#d8c5a6");
    b.mark(0, 60, 14, MARK.pages("#7e1422"));
    b.strip(CREAM, [["#2c050b", 0.8]]);
    sign(b, "PDF TOOLS", "#7e1422", { size: 5.2 });
    b.area("0,-28 -20,-29 -38,-35 | -44,-60 0,-60", CREAM, [["#2c050b", 1]], "whole");
    b.text("PDF Tools", 0, -38, 4.6, "#7e1422", mona(800));
    b.mark(180, 12, 24, MARK.pages(CREAM));
    b.text("NOTHING UPLOADED", 180, -18, 3, CREAM, { track: 0.1 });
  },
};

/* Voxel camouflage: a landscape kept in blocks, one commit at a time. */
const gitops: Art = {
  paint: { visor: ["#060806", "#e0741c"], flip: "#9dff3c", sheen: 0.3, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#0b1a0c"], [90, "#12300f"]] });
    const r = dice(23);
    const s = 7.5;
    const col = ["#173d16", "#245c1b", "#3a8a22", "#5fb52c", "#93d63b"];
    for (let t = -180; t < 180; t += s)
      for (let f = -48; f < 60; f += s) {
        const hill = 10 + 16 * Math.sin((t + 40) * 0.035) + 9 * Math.sin(t * 0.11);
        const d = f - hill + (r() - 0.5) * 20;
        const i = d > 14 ? 4 : d > 2 ? 3 : d > -10 ? 2 : d > -24 ? 1 : 0;
        b.area([[t, f], [t + s + 0.15, f], [t + s + 0.15, f + s + 0.15], [t, f + s + 0.15]], col[i], [], "near");
      }
    for (let y = -56; y < 56; y += 8) for (let x = -56; x < 56; x += 8) b.crown([[x, y], [x + 8.1, y], [x + 8.1, y + 8.1], [x, y + 8.1]], col[Math.min(4, 2 + Math.floor(r() * 3))]);
    /* The commit, making its way round. */
    const p: Pt[] = [[-186, -20], [-165, -20], [-165, -5], [-150, -5], [-150, 18], [-60, 18]];
    b.line(p, K, 6.2, "both", "butt");
    b.line(p, "#ff7a1a", 4, "both", "butt");
    for (const c of [[-165, -20], [-150, 18], [-105, 18]] as Pt[]) b.area(box(c[0], c[1], 8, 8), "#fff3d0", [[K, 1]]);
    /* The number, in blocks. */
    const digit = (rows: string[], t0: number, f0: number, u: number) => rows.flatMap((row, j) => [...row].flatMap((x, i) => (x === "#" ? [box(t0 + i * u + u / 2, f0 - j * u - u / 2, u * 1.04, u * 1.04)] : [])));
    const seven = ["#####", "#####", "...##", "..##.", "..##.", ".##..", ".##.."];
    const eight = [".###.", "#####", "##.##", ".###.", "##.##", "#####", ".###."];
    const stamp = (all: Loop[], side: "both" | "near") => {
      for (const l of all) b.area(l.map(([t, f]): Pt => [t + 1.4, f - 1.4]), K, [[K, 0.9]], side);
      for (const l of all) b.area(l, K, [[K, 0.9]], side);
      for (const l of all) b.area(l, "#fff8e6", [], side);
    };
    stamp([...digit(seven, -127, 11, 3.9), ...digit(eight, -104, 11, 3.9)], "both");
    b.strip("#12200f", [["#ff7a1a", 1]]);
    sign(b, "GITOPS", "#ffb15c", { size: 6 });
    b.text("push to main", 0, -36, 4, "#ffb15c", mona(700));
    stamp([...digit(seven, 162, 24, 3.2), ...digit(eight, 180, 24, 3.2)], "near");
    b.text("GITOPS", 180, -10, 4, "#fff3d0", { track: 0.06 });
  },
};

/* Hot pink, acid yellow: a study guide, melting. */
const brainrot: Art = {
  paint: { visor: ["#0b0312", "#16c8d8"], flip: "#3fe6ff", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#5c0050"], [-12, "#d3007f"], [40, "#ff2fa8"], [90, "#ff5cbb"]] });
    const c: Pt = [-150, -14];
    for (let k = 0; k < 2; k++) b.line(Array.from({ length: 120 }, (_, i) => polar(c, 1 + i * 0.3, i * 13 + k * 180)), "#7a0068", 3);
    const drip = (f0: number, seed: number, c: string, e: Edges, long: number) => {
      const r = dice(seed);
      const edge: Pt[] = [];
      for (let t = -180; t < 180; ) {
        const w = 9 + r() * 7;
        const g = 4 + r() * 4;
        const d = f0 - 8 - long * r() ** 1.4;
        edge.push([t, f0], [t + 0.8, d + w * 0.4]);
        for (let a = 180; a <= 360; a += 30) edge.push([t + w / 2 + (w / 2 - 0.8) * Math.cos(a * 0.017453), d + w * 0.4 + w * 0.42 * Math.sin(a * 0.017453)]);
        edge.push([t + w - 0.8, d + w * 0.4], [t + w, f0]);
        for (let a = 180; a >= 0; a -= 30) edge.push([t + w + g / 2 + (g / 2) * Math.cos(a * 0.017453), f0 + g * 0.5 * Math.sin(a * 0.017453)]);
        t += w + g;
      }
      b.area([...edge.filter(([t]) => t <= 180), [180, 92], [-180, 92]], c, e, "near");
    };
    drip(34, 91, "#18d4e0", [[K, 1]], 34);
    drip(44, 17, "#f4ff2e", [[K, 1]], 30);
    num(b, -100, -12, 33, "#f4ff2e", [[WHITE, 4.4], [K, 3.2], ["#7a0068", 2]], { slant: -4, turn: -8 });
    const spiral: Pt[] = [];
    for (let i = 0; i < 100; i++) spiral.push([(3 + i * 0.32) * Math.sin(i * 0.22), (3 + i * 0.32) * Math.cos(i * 0.22)]);
    for (let i = 99; i >= 0; i--) spiral.push([(0.6 + i * 0.28) * Math.sin(i * 0.22), (0.6 + i * 0.28) * Math.cos(i * 0.22)]);
    b.crown(spiral, "#ff2fa8", [[K, 0.5]]);
    b.strip("#1c0230", [["#18d4e0", 1]]);
    sign(b, "BRAINROT", "#f4ff2e", { size: 5.2 });
    b.mark(0, -35, 15, MARK.bars("#f4ff2e"));
    for (const s of [-1, 1]) b.mark(s * 26, -35, 9, MARK.play("#18d4e0"));
    b.text("STUDY", 180, 2, 6, "#f4ff2e", { turn: -6, edges: [[K, 1.2]] });
    b.text("BRAINROT", 180, -8, 6, WHITE, { turn: -6, edges: [[K, 1.2]] });
  },
};

/* Black, five lines: one request, sent five ways. */
const FIVE = ["#ff4d5e", "#ffb020", "#2fd27a", "#22b8ff", "#a06bff"];
const multiAi: Art = {
  paint: { visor: ["#050507", "#4a56d8"], flip: "#6a74ff", sheen: 0.3, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#020203"], [20, "#131318"], [70, "#202028"], [90, "#101014"]] });
    FIVE.forEach((c, i) => {
      const o = i * 6.2;
      const l = pts(`4,${-21 - o * 0.5} -34,${-23 - o * 0.5} -62,${-20 - o * 0.6} -88,${-8 - o * 0.35} -106,${12 - o} -128,${36 - o * 1.1} -152,${45 - o * 1.9} -170,${45 - o * 2} -181,${45 - o * 2}`);
      b.line(l, K, 6);
      b.line(l, c, 4.4);
      b.line(l, "rgb(255 255 255 / 0.35)", 0.8);
    });
    const c: Pt = [-103, -2];
    b.area(disc(c, 22), WHITE, [[K, 1.6]]);
    b.area(FIVE.map((_, i) => wedge(c, 19.5, 22, i * 72 + 2, i * 72 + 70)), K);
    FIVE.forEach((x, i) => b.area(wedge(c, 19.5, 22, i * 72 + 2, i * 72 + 70), x));
    num(b, -103, -2, 18, K);
    FIVE.forEach((x, i) => {
      const r = 34 - i * 6;
      const o = (q: number) => Array.from({ length: 64 }, (_, j): Pt => [q * Math.sin(j * 0.09817), q * Math.cos(j * 0.09817)]);
      b.crown(o(r), x, [[K, 0.8]]);
      b.crown(o(r - 3.6), "#15151a");
    });
    b.crown(Array.from({ length: 40 }, (_, j): Pt => [5 * Math.sin(j * 0.15708), 5 * Math.cos(j * 0.15708)]), WHITE);
    b.strip("#131318", [["#f8f8f6", 0.8]]);
    sign(b, "MULTI-AI", WHITE, { size: 5.4 });
    FIVE.forEach((x, i) => b.area(disc([-64 + i * 3.4 - 2, 27.5], 1.3, 16), x));
    b.text("MULTI-AI", 180, -17, 5, WHITE);
    b.text("ONE REQUEST, FIVE WAYS", 180, -24, 2.6, WHITE, { track: 0.06 });
  },
};

/* Electric cobalt: the bolt. */
const azureTrigger: Art = {
  paint: { visor: ["#05060c", "#ffc21a"], flip: "#3fc4ff", sheen: 0.5, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#02062e"], [-10, "#0a22c8"], [36, "#1f4dff"], [70, "#0a22c8"], [90, "#071583"]] });
    for (let i = 0; i < 9; i++) b.sweep(`-186,${40 - i * 9} -130,${30 - i * 8} -70,${8 - i * 5}`, [0.4, 1.1, 0.1], "rgb(95 216 255 / 0.35)");
    const bolt = "-176,66 -136,60 | -120,26 | -100,30 | -84,0 | -70,2 | -44,-42 | -88,-9 | -104,-13 | -124,11 | -146,5 | -176,66";
    b.area(bolt, "#ffd21f", [["#02062e", 3], ["#5fd8ff", 1.9], [K, 1]]);
    b.area("-166,64 -145,60 | -126,19 | -104,24 | -90,-5 | -76,-2 | -56,-28 | -88,-3.5 | -106,-7 | -126,17 | -148,12 | -166,64", "#fff2a8");
    num(b, -125, -17, 25, WHITE, [["#02062e", 1.8]], { slant: 14 });
    b.crown("-4,56 | 16,18 | 4,18 | 14,-24 | -14,16 | -2,16 | -16,56", "#ffd21f", [["#02062e", 1.4], ["#5fd8ff", 0.8]]);
    b.strip("#ffd21f", [["#02062e", 0.8]]);
    sign(b, "TRIGGER", "#02062e", { size: 5.8 });
    b.area("0,-28 -30,-31 -58,-40 | -66,-60 0,-60", "#0a0b10", [["#ffd21f", 1.2]], "whole");
    for (let t = -54; t < 54; t += 12) b.area([[t, -33], [t + 6, -33], [t - 2, -46], [t - 8, -46]], "#ffd21f", [], "near");
    b.mark(180, 10, 26, MARK.bolt("#ffd21f"));
    b.text("PIPELINE TRIGGER", 180, -16, 3.4, WHITE, { track: 0.04 });
  },
};

/* British racing green: a shelf of everything, no signal needed. */
const offlineRag: Art = {
  paint: { visor: ["#050806", "#8a6a24"], flip: "#e6b848", sheen: 0.35, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#04150d"], [10, "#0b3d27"], [50, "#14573a"], [90, "#0a3322"]] });
    const r = dice(1907);
    const cover = ["#c9a24a", "#f2e4c4", "#7a1f2b", "#1d2f55", "#b5682c", "#e9d3a0", "#2f6b4a", "#5a2440"];
    let last = -1;
    for (let t = -182; t < -20; ) {
      const w = 5 + r() * 6;
      const h = 2 + r() * 15 - Math.max(0, t + 66) * 0.6;
      let c = Math.floor(r() * cover.length);
      if (c === last) c = (c + 1) % cover.length;
      last = c;
      const lean = r() < 0.16 ? 5 : 0;
      b.area([[t, -62], [t + w, -62], [t + w + lean, h], [t + lean, h]], cover[c], [[K, 0.6]]);
      for (const y of [h - 4, h - 6.4, -30]) b.area([[t + lean * 0.9, y], [t + w + lean * 0.9, y], [t + w + lean * 0.9, y - 1], [t + lean * 0.9, y - 1]], c % 2 ? "#c9a24a" : "#2a1a08");
      t += w + 0.3;
    }
    b.line("-190,26 -140,24 -100,25 -62,27", "#c9a24a", 0.9);
    b.line("-190,50 -140,51 -100,50 -50,44", "#c9a24a", 0.9);
    num(b, -104, 37.6, 18, "#e6c568", [["#04150d", 1.2]], { slant: 0, ...mona(850), track: 0.06 });
    b.mark(-146, 38, 14, MARK.book("#e6c568"));
    const o = (q: number) => Array.from({ length: 64 }, (_, j): Pt => [q * Math.sin(j * 0.09817), q * Math.cos(j * 0.09817)]);
    b.crown(o(26), "#c9a24a");
    b.crown(o(24.6), "#0a3322");
    b.crown(o(23), "#c9a24a");
    b.crown(o(22.2), "#0a3322");
    b.mark(0, 89, 26, MARK.book("#f2e4c4"));
    b.strip("#f2e4c4", [["#c9a24a", 1]]);
    sign(b, "OFFLINE RAG", "#0b3d27", { size: 4.6, ...mona(800) });
    b.area("0,-27 -20,-28 -44,-33 | -50,-60 0,-60", "#04150d", [["#c9a24a", 1]], "whole");
    b.text("no signal needed", 0, -37, 3.4, "#e6c568", mona(600));
  },
};

/* Sunflower and black: press play. */
const simpleActions: Art = {
  paint: { visor: ["#0a0903", "#9a7400"], flip: "#ffb300", sheen: 0.3, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#c07f00"], [-14, "#f5b400"], [34, "#ffcc14"], [90, "#ffdc55"]] });
    const go = (t: number, w: number, h: number): Loop => [[t, h], [t + w, 0], [t, -h]];
    for (const [t, w, h] of [[-188, 46, 48], [-178, 46, 48]]) b.line([[t, h], [t + w, 0], [t, -h]], K, 3.2);
    b.area(go(-152, 90, 48), K, [[WHITE, 2.4], [K, 1.2]]);
    num(b, -118, 0, 29, "#ffcc14", [], { slant: 10 });
    for (let y = -42; y < 40; y += 14) for (let x = -35 + (Math.round((y + 42) / 14) % 2) * 7; x < 36; x += 14) if (Math.hypot(x, y) < 40) b.crown([[x - 4.6, y - 4], [x + 4.6, y - 4], [x, y + 5]], K);
    b.strip(K, [[WHITE, 0.9]]);
    sign(b, "ACTIONS", "#ffcc14", { size: 5.8 });
    b.area("0,-27 -24,-28 -46,-34 | -56,-60 0,-60", K, [[WHITE, 1.4]], "whole");
    for (const t of [-27, -13.5, 0, 13.5, 27]) b.mark(t, -36, 8, MARK.play(t ? "#ffcc14" : WHITE));
    b.mark(180, 10, 26, MARK.play(K));
    b.text("BUILD SIGN RELEASE", 180, -13, 2.5, K, { track: 0.04 });
  },
};

/* Bronze: crates, stacked square. */
const wix: Art = {
  paint: { visor: ["#080504", "#14a3a0"], flip: "#ffac5a", sheen: 0.5, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#1f0d04"], [-14, "#6e3814"], [20, "#b87236"], [48, "#e2a765"], [70, "#8c4f20"], [90, "#5a2d10"]] });
    const crate = (c: Pt, u: number, k: [string, string, string], e: Edges) => {
      const p = (x: number, y: number): Pt => [x * u, y * u];
      const h = 0.866;
      b.area(flat(c, [p(0, 0), p(-h, 0.5), p(0, 1), p(h, 0.5)]), k[0], e);
      b.area(flat(c, [p(0, 0), p(-h, 0.5), p(-h, -0.5), p(0, -1)]), k[1], e);
      b.area(flat(c, [p(0, 0), p(h, 0.5), p(h, -0.5), p(0, -1)]), k[2], e);
    };
    const warm: [string, string, string] = ["#f0c084", "#9a5a26", "#5a2d10"];
    const cool: [string, string, string] = ["#7ff0e6", "#1fb3ac", "#0c6a6b"];
    for (const [x, y, k] of [[-161, -6, cool], [-160, 32, warm], [-152, -34, warm], [-144, 15, warm]] as [number, number, typeof warm][]) crate([x, y], 11.6, k, [[K, 0.6]]);
    /* A run of tape. */
    const tape = pts("-188,-34 -140,-30 -100,-10 -70,20 -50,52");
    b.sweep(tape, [12, 12, 12, 12], "#1fb3ac", [["#7ff0e6", 1], [K, 0.6]]);
    for (let i = 3; i < tape.length - 4; i += 5) b.mark(tape[i][0], tape[i][1], 7, MARK.play("#0c4d4d"), { turn: -(Math.atan2(tape[i + 1][1] - tape[i - 1][1], tape[i + 1][0] - tape[i - 1][0]) * 180) / Math.PI });
    for (const f of [-18, 16]) crate([180, f], 11.6, warm, [[K, 0.6]]);
    crate([-106, -4], 31, warm, [[K, 1]]);
    b.area(flat([-106, -4], [[-26.8, 15.5], [0, 0], [0, -2.4], [-26.8, 13.1]]), "rgb(255 235 205 / 0.5)");
    b.text("78", -119.5, -11.5, 19, CREAM, { turn: 28, slant: -2, wide: 0.82, side: "near" });
    b.text("78", -92.5, -11.5, 19, "#7ff0e6", { turn: -28, slant: 2, wide: 0.82, side: "near" });
    b.text("78", -92.5, -11.5, 19, CREAM, { turn: 28, slant: 2, wide: 0.82, side: "far" });
    b.text("78", -119.5, -11.5, 19, "#7ff0e6", { turn: -28, slant: -2, wide: 0.82, side: "far" });
    for (const [x, y, u] of [[-62, -33, 5], [-52, -38, 4], [-74, -38, 6]]) crate([x, y], u, cool, [[K, 0.5]]);
    b.crown(Array.from({ length: 6 }, (_, i): Pt => [30 * Math.sin(i * 1.0472), 30 * Math.cos(i * 1.0472)]), "#1fb3ac", [[K, 1]]);
    b.crown([[0, 0], [-26, 15], [0, 30], [26, 15]], "#7ff0e6", [[K, 0.6]]);
    b.crown([[0, 0], [26, 15], [26, -15], [0, -30]], "#0c6a6b", [[K, 0.6]]);
    b.strip("#1fb3ac", [["#1f0d04", 0.8]]);
    sign(b, "INSTALLER", "#1f0d04", { size: 5 });
    b.text("ONE SIGNED MSI", 0, -38, 3.2, CREAM, { track: 0.08 });
    b.text("INSTALLER", 180, -23, 3.2, CREAM, { track: 0.08, plate: ["#1f0d04", 30, 34, 10] });
  },
};

/* Raspberry: drupelets below, the leaf on top. */
const piTools: Art = {
  paint: { visor: ["#0a0406", "#2f8f3f"], flip: "#ff5a96", sheen: 0.45, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#3d0418"], [-10, "#a90c43"], [36, "#e8245f"], [90, "#c3134f"]] });
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 20; i++) {
        const t = -182 + i * 11.6 + (j % 2) * 5.8;
        const f = -46 + j * 9.4;
        const edge = 26 - ((t + 182) / 160) * 62;
        if (f > edge || t > -14) continue;
        const r = 6.1;
        b.area(disc([t, f], r, 28), { v: [[-50, "#5c0722"], [30, "#d51a55"]] }, [["#3d0418", 0.7]]);
        b.area(wedge([t, f], r * 0.5, r * 0.78, -62, 24), "rgb(255 190 212 / 0.85)");
      }
    num(b, -92, 6, 32, WHITE, [["#3d0418", 2.6], ["#3fae3f", 1.4]]);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.628;
      const leaf = pts("0,2 14,22 13,42 0,66 | 0,66 -13,42 -14,22 0,2").map(([x, y]): Pt => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]);
      b.crown(leaf, i % 2 ? "#2f9a3a" : "#3fb54a", [["#0d3a14", 1.1]]);
      const vein = [[-0.5, 4], [0.5, 4], [0.3, 46], [-0.3, 46]].map(([x, y]): Pt => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]);
      b.crown(vein, "#0d3a14");
    }
    b.crown(Array.from({ length: 30 }, (_, j): Pt => [6 * Math.sin(j * 0.2094), 6 * Math.cos(j * 0.2094)]), "#7bd66b", [["#0d3a14", 0.8]]);
    b.strip("#2f9a3a", [[WHITE, 0.9]]);
    sign(b, "PI IMAGE TOOLS", WHITE, { size: 4.2 });
    b.mark(0, -35, 15, MARK.card(WHITE));
    b.mark(180, 14, 24, MARK.card(WHITE));
    b.text("PI IMAGE TOOLS", 180, -14, 3.6, WHITE);
  },
};

/* Chrome: a flask, half full. The number is half under. */
const matterLab: Art = {
  paint: { visor: ["#060607", "#ff7a2a"], flip: "#7fc4ff", sheen: 0.25, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-44, "#2f363d"], [-16, "#b7c1ca"], [6, "#eef3f7"], [9, "#56616c"], [26, "#aab5bf"], [48, "#f3f7fa"], [66, "#8c98a4"], [90, "#e6ecf1"]] });
    num(b, -108, 2, 38, "#1d2329", [], { slant: 8 });
    const wave: Pt[] = [];
    for (let t = -190; t <= 190; t += 4) wave.push([t, -4 + 5 * Math.sin((t + 20) * 0.052) + 2 * Math.sin(t * 0.12)]);
    b.area([...wave, [190, -66], [-190, -66]], { v: [[-50, "#a50f3c"], [-28, "#ff3d2e"], [-2, "#ff9a1f"]] }, [[K, 1]], "near");
    b.line(wave.map(([t, f]): Pt => [t, f - 1.6]), "#ffd98a", 1.2, "near");
    /* The number again, only below the surface. */
    const r = dice(3);
    num(b, -108, 2, 38, "rgb(255 255 255 / 0.94)", [], { slant: 8, clip: [...wave, [190, -66], [-190, -66]] });
    for (let i = 0; i < 34; i++) b.area(disc([-176 + 150 * r(), -44 + 34 * r()], 0.7 + 1.9 * r(), 18), "rgb(255 235 190 / 0.65)");
    for (let i = 0; i < 8; i++) b.area([[-160, 10 + i * 5], [-160 + (i % 2 ? 6 : 10), 10 + i * 5], [-160 + (i % 2 ? 6 : 10), 10.9 + i * 5], [-160, 10.9 + i * 5]], "#1d2329");
    const hex = (x: number, y: number) => Array.from({ length: 6 }, (_, i): Pt => [x + 11 * Math.sin(i * 1.0472), y + 11 * Math.cos(i * 1.0472)]);
    for (const [x, y] of [[0, 0], [19.1, 0], [-19.1, 0], [9.5, 16.5], [-9.5, 16.5], [9.5, -16.5], [-9.5, -16.5]]) {
      b.crown(hex(x, y), "#1d2329");
      b.crown(hex(x, y).map(([a, c]): Pt => [x + (a - x) * 0.86, y + (c - y) * 0.86]), x || y ? "#cfd8e0" : "#ff7a2a");
    }
    b.strip("#ff7a2a", [[K, 0.8]]);
    sign(b, "MATTER LAB", "#14181c", { size: 4.8 });
    b.mark(0, -35, 15, MARK.flask(WHITE));
    b.mark(180, 22, 22, MARK.flask("#1d2329"));
    b.text("TEST HARNESS", 180, -22, 3.6, WHITE);
  },
};

/* Tangerine: switched off, switched on, carrying on. */
const imgAuto: Art = {
  paint: { visor: ["#080504", "#f07818"], flip: "#ff9a2a", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#7a2200"], [-10, "#f05a00"], [36, "#ff8a1f"], [90, "#ff7a0a"]] });
    [[22, 64], [8, 78], [-6, 70], [-20, 52]].forEach(([f, len], i) => {
      b.area(sweep([[-190, f], [-190 + len / 2, f], [-190 + len, f]], [8, 8, 8]), K);
      b.area([[-190, f - 2.4], [-192 + len * (0.6 + 0.1 * i), f - 2.4], [-192 + len * (0.6 + 0.1 * i), f + 2.4], [-190, f + 2.4]], i === 1 ? WHITE : "#ffb35c");
    });
    const c: Pt = [-101, -2];
    b.area(disc(c, 30), { v: [[-40, "#b83e00"], [30, "#ff8a1f"]] });
    b.area(wedge(c, 25, 36, 24, 336), K, [[WHITE, 1.8], [K, 0.8]]);
    b.area(sweep([polar(c, 16, 0), polar(c, 28, 0), polar(c, 41, 0)], [8.6, 8.6, 8.6]), K, [[WHITE, 1.8], [K, 0.8]]);
    b.area(Array.from({ length: 10 }, (_, i) => wedge(c, 29, 32, 34 + i * 30, 54 + i * 30)), "#ff8a1f");
    num(b, -101, -5, 22, WHITE, [[K, 1.8]]);
    b.crown("-52,-20 0,-8 52,-20 | 52,-56 -52,-56", K, [[WHITE, 1.4]]);
    b.mark(0, 78, 24, MARK.power(WHITE));
    b.strip(K, [[WHITE, 0.9]]);
    sign(b, "IMG AUTO", "#ff8a1f", { size: 5.4, mid: WHITE });
    b.area("0,-28 -22,-29 -40,-34 | -50,-60 0,-60", K, [[WHITE, 1.4]], "whole");
    b.text("UNATTENDED", 0, -37, 4, "#ff8a1f", { track: 0.06 });
    b.mark(180, 47, 15, MARK.power("#ff8a1f"));
  },
};

/* Mint and aubergine: everything, squeezed to the middle. */
const piShrink: Art = {
  paint: { visor: ["#0a0510", "#3fc7a4"], flip: "#3fffc8", sheen: 0.35, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#136b5b"], [0, "#3fcfae"], [50, "#8df0d6"], [90, "#5fe0c2"]] });
    const c: Pt = [-106, -1];
    const square = (r: number, a: number): Loop => flat(c, Array.from({ length: 4 }, (_, i): Pt => [r * Math.sin((i * 90 + 45 + a) * 0.017453), r * Math.cos((i * 90 + 45 + a) * 0.017453)]));
    [62, 52, 43, 35, 28, 22].forEach((r, i) => b.area(square(r, i * 7 - 14), i % 2 ? "#6ce8cb" : "#34103f", [["#34103f", 0.5]]));
    b.area(square(18, 26), "#34103f");
    num(b, -106, -1, 15, "#a8ffe6", [], { slant: 0, ...mona(850) });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.7854;
      b.crown(pts("0,9 | 7,20 3,20 3,46 | -3,46 -3,20 -7,20").map(([x, y]): Pt => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]), "#34103f");
    }
    b.strip("#34103f", [["#a8ffe6", 1]]);
    sign(b, "PI SHRINK", "#a8ffe6", { size: 5.2 });
    b.area("0,-28 -24,-29 -44,-34 | -52,-60 0,-60", "#34103f", [["#a8ffe6", 1.2]], "whole");
    b.mark(0, -37, 11, MARK.shrink("#a8ffe6"));
    b.mark(180, 10, 26, MARK.shrink("#34103f"));
    b.text("SMALLER IMAGES", 180, -16, 3.4, "#34103f", { track: 0.04 });
  },
};

/* Sunset in a lens: eight blades and a strip of film. */
const photoBrowser: Art = {
  paint: { visor: ["#0c0510", "#ff6f61"], flip: "#ff5ab0", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ h: [[0, "#ffb35a"], [40, "#ff7b5c"], [76, "#e0386f"], [112, "#8f1f7d"], [150, "#3e1260"], [180, "#1f0a3d"]] });
    const c: Pt = [-106, -1];
    b.area(disc(c, 33), "#0d0712", [["#ffd9b0", 1.2], [K, 0.8]]);
    const blade = ["#ff9a5a", "#ff7b5c", "#f4567a", "#d63a86", "#a92c8d", "#7a2590", "#b8408f", "#f06a70"];
    blade.forEach((x, i) => {
      const a = i * 45;
      b.area([polar(c, 31, a), polar(c, 31, a + 15), polar(c, 31, a + 30), polar(c, 31, a + 45), polar(c, 31, a + 58), polar(c, 15, a + 96), polar(c, 15, a + 51)], x, [["#0d0712", 0.7]]);
    });
    b.area(gon(c, 15.6, 8, 6), "#0d0712");
    num(b, -106, -1, 14, WHITE, [], { slant: 8 });
    const top = pts("0,-31 -30,-32 -64,-36 -100,-38 -140,-31 -180,-27");
    b.area([...top, [-180, -62], [0, -62]], "#0d0712", [["#ffd9b0", 1]], "whole");
    for (let i = 4; i < top.length; i += 3) {
      const [t, f] = top[i];
      b.area(box(t, f - 4, 3.6, 3), "#ffd9b0");
    }
    const o = (q: number) => Array.from({ length: 64 }, (_, j): Pt => [q * Math.sin(j * 0.09817), q * Math.cos(j * 0.09817)]);
    ["#0d0712", "#3e1260", "#0d0712", "#8f1f7d", "#1f0a3d", "#0d0712"].forEach((x, i) => b.crown(o(36 - i * 5.4), x, i ? [] : [["#ffd9b0", 1]]));
    b.crown(Array.from({ length: 30 }, (_, j): Pt => [-12 + 4 * Math.sin(j * 0.2094), 14 + 4 * Math.cos(j * 0.2094)]), "#ffd9b0");
    b.strip("#0d0712", [["#ffd9b0", 1]]);
    sign(b, "PHOTOS", "#ffc08a", { size: 5.8 });
    b.text("local photo browser", 0, -38, 3, "#ffc08a", mona(650));
    b.mark(180, 10, 24, MARK.iris("#ffc08a"));
  },
};

/* Electric cyan: the sweep from 512 B to 64 MB, and the red line. */
const ddBench: Art = {
  paint: { visor: ["#04070a", "#22d6ff"], flip: "#4fe6ff", sheen: 0.4, strip: 0.45 },
  draw(b) {
    b.base({ v: [[-50, "#013a52"], [-8, "#00a5d4"], [36, "#22d6ff"], [90, "#00b4e2"]] });
    const c: Pt = [-106, -8];
    b.area(disc(c, 42), "#06090c", [[WHITE, 1.6], [K, 0.8]]);
    for (let i = 0; i < 17; i++) {
      const a = -126 + i * 13.6;
      b.area(wedge(c, 25.5, 28.5 + i * 0.66, a, a + 9.6), i > 13 ? "#ff2c3f" : i > 11 ? "#ffd21f" : "#22d6ff");
    }
    b.area([polar(c, 6, -44), polar(c, 34, 52), polar(c, 6, 148)], WHITE, [[K, 0.6]]);
    b.area(disc(c, 7), WHITE, [[K, 0.8]]);
    b.area(disc(c, 3), "#ff2c3f");
    /* The number, on a segment display. */
    const seg = (t: number, f: number, on: string) => {
      const v = (x: number, y: number): Loop => [[0, 0], [1.7, -1.3], [1.7, -6.7], [0, -8], [-1.7, -6.7], [-1.7, -1.3]].map(([p, q]): Pt => [t + x + p - (y + q) * -0.16, f + y + q]);
      const h = (x: number, y: number): Loop => [[0, 0], [1.6, 1.7], [6.4, 1.7], [8, 0], [6.4, -1.7], [1.6, -1.7]].map(([p, q]): Pt => [t + x + p - (y + q) * -0.16, f + y + q]);
      const all: Record<string, Loop> = { a: h(0, 8.8), b: v(8.6, 8.4), c: v(8.6, -0.4), d: h(0, -8.8), e: v(-0.6, -0.4), f: v(-0.6, 8.4), g: h(0, 0) };
      for (const [k, l] of Object.entries(all)) b.area(l, on.includes(k) ? "#c8f8ff" : "#12222a");
    };
    b.area("-123,-16 -89,-16 | -89,-42 -123,-42", "#0b1318", [["#22d6ff", 0.9]]);
    seg(-119.5, -29, "abc");
    seg(-104, -29, "abcdefg");
    /* Blocks, twice the size each row. */
    let y = -46;
    for (let s = 2.2; y < 40; s *= 1.42) {
      for (let x = 0; x < 30; x += s * 2) {
        b.crown([[x, y], [x + s, y], [x + s, y + s], [x, y + s]], "#06090c");
        b.crown([[-x - 2 * s, y], [-x - s, y], [-x - s, y + s], [-x - 2 * s, y + s]], "#06090c");
      }
      y += s * 1.16;
    }
    b.strip("#06090c", [[WHITE, 0.9]]);
    sign(b, "DD BENCH", "#22d6ff", { size: 5.4 });
    b.text("512B", -30, -36, 3.4, "#012433", mona(800));
    b.text("64MB", 0, -36, 5, "#ff2c3f", { edges: [[WHITE, 0.8]] });
    b.mark(180, 8, 26, MARK.gauge("#012433", "#ff2c3f"));
    b.text("BLOCK SIZE SWEEP", 180, -14, 3.2, "#012433", { track: 0.04 });
  },
};

export const ARTS: Record<string, Art> = {
  repo2graph,
  "self-healing-deployment": selfHealing,
  "doc2md-action": doc2md,
  cairn,
  pennywright,
  tokenmiser,
  "authormark-watch": authormark,
  "multi-cloud-free-tier-platform": multiCloud,
  "vfactor-solutions": vfactor,
  "pdf-tools": pdfTools,
  "minecraft-server-setup": gitops,
  "brainrot-study": brainrot,
  "multi-ai-toolkit": multiAi,
  "azure-pipeline-trigger": azureTrigger,
  "zim-assistant": offlineRag,
  "simple-actions": simpleActions,
  "wix-installer-template": wix,
  "pi-image-tools": piTools,
  "matter-test-harness-image-builder": matterLab,
  imgautomation: imgAuto,
  "pi-image-shrink": piShrink,
  "local-photo-browser": photoBrowser,
  speedtestdd: ddBench,
};

/* Unused helpers are dropped by the bundler; these two keep their names in
   one place for new liveries. */
export { belt, star };
