import { getShell } from "@/lib/shell/store";
import { helmetPose } from "@/lib/shell/head";
import { LIGHTS_OUT, visorPose } from "./visorTrack";

/* The visor dive on the page itself (PROMPT.md §10 section 6, §12), set
   from the cue sheet on every scroll:

   - on both paths, the wheel: it rises into the camera, and its display
     boots behind a cover that lifts with the scan line;
   - on the 2D path (phones, lite mode, no WebGL), the whole dive, played on
     the stills in components/sections/DivePort.tsx with the same camera.

   Transforms and opacity only, on elements promoted for as long as the dive
   is near. The camera's distance (theatre.ts `reach`) sets the size of
   everything it passes, each by its own depth, so the glass, the seal and
   the padding leave the frame one after another. On a phone the visor is a
   slit: it reaches the sides first, then opens up and down. */

/** Helmet units, as in visorRig.ts: where the camera starts and stops, and
    how far ahead of the helmet's middle each layer is. */
const START = 3.4;
const END = 0.1;
const DEPTH = { glass: 0.45, seal: 0.42, pad: 0.3 };
/** The glass's middle on the resting three-quarter helmet, down its box,
    and the face-on helmet's width as a share of that box's height. */
const EYE = 0.527;
const FRONT = 0.7625;
/** The vanishing point on the stills, down the screen. */
const HORIZON = 0.22;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Layer = HTMLElement | SVGElement | null;
type Look = { transform?: string; opacity?: number; show?: boolean };

export function visorPort(section: HTMLElement) {
  const get = (s: string) => section.querySelector<HTMLElement | SVGElement>(s);
  const L = {
    hud: get(".dive__hud"),
    wheel: get(".wheel"),
    cover: get(".wheel__cover"),
    scan: get(".wheel__scan"),
    port: get(".port"),
    rest: get(".dive__svg"),
    view: get(".port__view"),
    rush: get(".port__rush"),
    pad: get(".port__pad"),
    seal: get(".port__seal"),
    helmet: get(".port__helmet"),
    glass: get(".port__glass"),
    dark: get(".port__dark"),
    lit: get(".port__lit"),
    litIn: get(".port__lit > *"),
    key: get(".port__key"),
    keyIn: get(".port__key > *"),
    fog: get(".port__fog"),
  };
  const lamps = [...section.querySelectorAll<HTMLElement>(".port__lamps > span")];
  /* Above, below, left and right of the helmet: the page, so the view
     shows through the visor and nowhere else. */
  const bars = [...section.querySelectorAll<HTMLElement>(".port__bar")];
  const both = [L.hud, L.wheel, L.cover, L.scan];
  const flatOnly = [L.rest, L.view, L.rush, L.pad, L.seal, L.helmet, L.glass, L.lit, L.litIn, L.key, L.keyIn, L.fog, ...bars];

  /* Writes a style only when it changes. Shown layers inherit, so hiding
     the whole port hides them all. */
  const was = new Map<Layer, Look>();
  const set = (el: Layer, look: Look) => {
    if (!el) return;
    const old = was.get(el) ?? {};
    if (look.transform !== undefined && look.transform !== old.transform) el.style.transform = look.transform;
    if (look.opacity !== undefined && look.opacity !== old.opacity) el.style.opacity = String(look.opacity);
    if (look.show !== undefined && look.show !== old.show) el.style.visibility = !look.show ? "hidden" : el === L.port ? "visible" : "inherit";
    was.set(el, { ...old, ...look });
  };
  const r3 = (v: number) => Math.round(v * 1000) / 1000;

  /* Promoted while the dive is near, and only then. */
  let near = false;
  let on: boolean | null = null;
  /* The face-on helmet's width, and how far the view's horizon starts
     below where it ends, px. */
  let wide = 0;
  let drop = 0;
  let screen = 800;

  const measure = () => {
    const box = get(".dive__helmet")?.getBoundingClientRect();
    const stage = get(".dive__sticky")?.getBoundingClientRect();
    if (!box || !stage || box.height === 0) return;
    screen = stage.height;
    const y = box.top - stage.top + box.height * EYE;
    wide = box.height * FRONT;
    L.port?.style.setProperty("--ax", `${(box.left - stage.left + box.width / 2).toFixed(1)}px`);
    L.port?.style.setProperty("--ay", `${y.toFixed(1)}px`);
    L.port?.style.setProperty("--pw", `${wide.toFixed(1)}px`);
    /* The zoomed view covers this much above it; the nav covers the rest. */
    drop = clamp(y - screen * HORIZON, 0, screen * (0.75 * HORIZON + 0.08));
  };

  const passing = (el: Layer, d: number, depth: number, open: boolean) => {
    const away = d - depth;
    const here = open && away > 0.08;
    set(el, here ? { show: true, transform: `scale(${r3((START - depth) / away)})` } : { show: false });
  };

  const wheel = () => {
    const { land, boot } = visorPose;
    const away = 1 - land;
    set(L.hud, { opacity: r3(Math.min(1, land * 6)) });
    set(L.wheel, { transform: `translate3d(0, ${Math.round(away * 0.46 * screen)}px, 0) scale(${r3(1 - 0.54 * away)})` });
    set(L.cover, { transform: `scaleY(${r3(1 - boot)})` });
    set(L.scan, { transform: `translate3d(0, ${r3(boot * 100)}%, 0)`, opacity: boot > 0 && boot < 1 ? 1 : 0 });
  };

  const flat = () => {
    const p = visorPose;
    const next = getShell().path === "2d" && p.live && p.at > 0.36;
    if (next !== on) {
      on = next;
      if (next) measure();
      set(L.port, { show: next });
      if (!next) set(L.rest, { opacity: 1, transform: "none" });
    }
    if (!next) return;

    /* The turn: the three-quarter view squeezes away as the face-on one
       opens out. */
    const turn = 1 - helmetPose.yaw / 0.75;
    const face = ramp(0.2, 0.6, turn);
    set(L.rest, { opacity: r3(1 - face), transform: `translateX(${r3(turn * 4)}%) scaleX(${r3(1 - 0.2 * turn)})` });
    const d = START + (END - START) * p.reach;
    const open = p.clear > 0;
    const ahead = d - DEPTH.glass;
    const here = ahead > 0.08 && turn > 0.1;
    if (here) {
      const s = (START - DEPTH.glass) / ahead;
      set(L.helmet, { show: true, opacity: r3(face), transform: `scale(${r3(s * (0.8 + 0.2 * turn))}, ${r3(s)})` });
      const up = r3(0.255 * wide * s);
      const side = r3(0.485 * wide * s);
      [[0, -up], [0, up], [-side, 0], [side, 0]].forEach(([x, y], i) => set(bars[i], { show: open, transform: `translate3d(${x}px, ${y}px, 0)` }));
      set(L.glass, { opacity: r3(1 - p.clear) });
      /* The key light: the livery is there wherever it has been. Two
         windows on the painted helmet slide over it, their contents
         sliding back, so nothing is repainted. */
      const x = r3((clamp(p.sweep, -0.4, 1.4) - 1) * 50);
      const slide = `translate3d(${x}%, 0, 0) skewX(-10deg)`;
      const back = `skewX(10deg) translate3d(${-x}%, 0, 0)`;
      set(L.lit, { transform: slide });
      set(L.litIn, { transform: back });
      set(L.key, { show: p.sweep < 1.3, transform: slide });
      set(L.keyIn, { transform: back });
      set(L.dark, { show: p.sweep < 1.3 });
      const out = p.at > LIGHTS_OUT;
      lamps.forEach((l, i) => set(l, { opacity: out ? 0 : Math.round(clamp(p.lamps - i) * 20) / 20 }));
    } else {
      for (const el of [L.helmet, ...bars]) set(el, { show: false });
    }

    /* Through it. */
    passing(L.seal, d, DEPTH.seal, open);
    passing(L.pad, d, DEPTH.pad, open);
    const settle = 1 - p.land;
    set(L.view, { show: open, transform: `translate3d(0, ${r3(drop * settle)}px, 0) scale(${r3(1 + 0.75 * settle + 0.3 * p.rush)})` });
    set(L.rush, { opacity: r3(p.rush) });
    set(L.fog, { opacity: r3(p.fog * 0.8), transform: `scale(${r3(1.25 - 0.25 * p.fog)})` });
  };

  return {
    measure,
    show() {
      const close = visorPose.at > 0.2 && visorPose.at < 0.985;
      if (close !== near) {
        near = close;
        const moving = getShell().path === "2d" ? [...both, ...flatOnly] : both;
        for (const el of moving) if (el) el.style.willChange = close ? "transform, opacity" : "";
      }
      wheel();
      flat();
    },
    clear() {
      on = null;
      near = false;
      was.clear();
      for (const el of [...both, ...flatOnly, L.port, L.dark, ...lamps]) el?.removeAttribute("style");
    },
  };
}
