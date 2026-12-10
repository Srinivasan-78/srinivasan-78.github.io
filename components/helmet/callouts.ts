import type { HelmetInfo } from "./info";
import { project } from "./pose";

/* The project's details on the helmet: one callout per side, tied by a
   hairline to a point on the shell, shown while that side faces the
   viewer. The cheeks speak above the helmet, the front and rear below it,
   so at most two show at once and none lies over the helmet. Each is one
   line: a list gives up whole entries until it fits, never half a word
   (the summary is in the drawer; here the front names the project's
   group, since its title is under the card). Text is HTML;
   only transforms and the wires' end points change per frame. Hidden from
   screen readers: the same facts are ordinary text beside it. */

type Side = "left" | "right" | "front" | "rear";
const SIDES: Record<Side, { at: [number, number, number]; faces: number; top: boolean }> = {
  left: { at: [-0.36, 0.79, -0.06], faces: Math.PI / 2, top: true },
  right: { at: [0.36, 0.79, -0.06], faces: -Math.PI / 2, top: true },
  front: { at: [0, 0.13, 0.46], faces: 0, top: false },
  rear: { at: [0, 0.36, -0.52], faces: Math.PI, top: false },
};
export const SIDE_NAMES: Record<Side, string> = { left: "Left side", right: "Right side", front: "Front", rear: "Rear" };
const PAD = 8;
const ON = 0.55;
const OFF = 0.45;
const SVG = "http://www.w3.org/2000/svg";

export function facing(yaw: number): Side {
  return (Object.keys(SIDES) as Side[]).reduce((a, b) => (Math.cos(yaw - SIDES[b].faces) > Math.cos(yaw - SIDES[a].faces) ? b : a));
}

const el = (className: string, text?: string) => {
  const s = document.createElement("span");
  s.className = className;
  if (text !== undefined) s.textContent = text;
  return s;
};

export type Box = { x: number; y: number; w: number; h: number };

export class Callouts {
  readonly layer = el("h3d__calls");
  private svg = document.createElementNS(SVG, "svg");
  private hint = el("h3d__call h3d__call--bottom h3d__hint");
  private parts: { side: Side; label: HTMLElement; line: SVGLineElement; dot: SVGCircleElement; text: Text; items: string[]; w: number; h: number; on: boolean }[] = [];
  private size = { w: 0, h: 0 };
  private box: Box = { x: 0, y: 0, w: 0, h: 0 };

  constructor(
    private plate: HTMLElement,
    info: HelmetInfo,
    opens: boolean,
  ) {
    this.layer.setAttribute("aria-hidden", "true");
    this.svg.setAttribute("class", "h3d__wires");
    this.layer.append(this.svg);
    const add = (side: Side, key: string, items: string[]) => {
      if (!items.length) return;
      const label = el(`h3d__call h3d__call--${SIDES[side].top ? "top" : "bottom"}`);
      label.dataset.side = side;
      const i = document.createElement("i");
      i.textContent = key;
      const text = document.createTextNode("");
      label.append(...(key ? [i] : []), text);
      const line = document.createElementNS(SVG, "line");
      const dot = document.createElementNS(SVG, "circle");
      dot.setAttribute("r", "2.5");
      const g = document.createElementNS(SVG, "g");
      g.dataset.side = side;
      g.append(line, dot);
      this.svg.append(g);
      this.layer.append(label);
      this.parts.push({ side, label, line, dot, text, items, w: 0, h: 0, on: false });
    };
    add("left", "Stack ", info.stack.slice(0, 5));
    add("right", "Status ", info.status);
    add("front", "", [info.group]);
    if (opens) add("rear", "", ["Open project \u2192"]);
    else add("rear", "Also ", info.stack.slice(5, 9));
    this.layer.append(this.hint);
    plate.append(this.layer);
  }

  /** Reads the layout once: on mount, and when the plate changes size. */
  measure(box: Box) {
    this.box = box;
    this.size = { w: this.plate.clientWidth, h: this.plate.clientHeight };
    for (const p of this.parts) {
      for (let n = p.items.length; n > 0; n--) {
        p.text.data = p.items.slice(0, n).join(", ");
        if (p.label.offsetWidth <= this.size.w - 2 * PAD) break;
      }
      p.w = p.label.offsetWidth;
      p.h = p.label.offsetHeight;
    }
  }

  say(hint: string | null) {
    if (hint && this.hint.textContent !== hint) this.hint.textContent = hint;
    this.hint.toggleAttribute("data-on", Boolean(hint) && !this.parts.some((p) => p.on && !SIDES[p.side].top));
  }

  /** `show` false fades everything; `all` shows the given sides whatever
      faces the viewer (the still fallback). */
  place(yaw: number, pitch: number, show: boolean, all?: Side[]) {
    const pad = PAD;
    for (const p of this.parts) {
      const side = SIDES[p.side];
      const f = Math.cos(yaw - side.faces);
      const on = show && (all ? all.includes(p.side) : f > (p.on ? OFF : ON));
      if (on !== p.on) {
        p.on = on;
        p.label.toggleAttribute("data-on", on);
        p.line.parentElement?.toggleAttribute("data-on", on);
      }
      if (!on) continue;
      const [fx, fy] = project(side.at, yaw, pitch);
      const ax = this.box.x + fx * this.box.w;
      const ay = this.box.y + fy * this.box.h;
      const x = Math.round(Math.max(pad, Math.min(this.size.w - p.w - pad, ax - p.w / 2)));
      p.label.style.transform = `translateX(${x}px)`;
      const ex = Math.max(x + 6, Math.min(x + p.w - 6, ax));
      const ey = side.top ? pad + p.h + 2 : this.size.h - pad - p.h - 2;
      /* No wire when the label already reaches the point. */
      const reach = side.top ? ay > ey : ay < ey;
      const set = (n: SVGElement, a: Record<string, number>) => {
        for (const k in a) n.setAttribute(k, a[k].toFixed(1));
      };
      set(p.line, { x1: ax, y1: reach ? ay : ey, x2: ex, y2: ey });
      set(p.dot, { cx: ax, cy: ay });
    }
  }

  remove() {
    this.layer.remove();
  }
}
