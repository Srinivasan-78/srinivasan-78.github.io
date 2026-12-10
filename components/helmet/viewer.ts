import { Callouts, facing, SIDE_NAMES } from "./callouts";
import type { Engine } from "./engine";
import type { HelmetInfo } from "./info";
import { BLEED, POSE } from "./pose";
import type { HelmetMode } from "./watch";
import { webglWorks } from "@/lib/shell/webgl";

/* The live helmet (imported on the first interaction, ./watch). One slot
   per helmet in use: the pointer, drag and key handling, the turn's
   physics and the swap with the still. ./engine draws; ./callouts labels.

   - Swap in: the first frame is the still's own pose, shown in the frame
     it is drawn. Swap out: the helmet springs back to that pose first.
   - Mouse: the helmet follows the pointer across the card with weight; a
     drag turns it 1:1, all the way round, and it carries on when let go.
   - Touch: a sideways drag turns it (touch-action: pan-y); a tap is a
     click, as ever. It turns back a moment after the finger lifts.
   - Focus: the left and right arrows turn it an eighth; Home squares it.
   - No WebGL2, lite mode, reduced motion or Save-Data: the still stays,
     and hover or focus shows the callouts. */

type Kind = HelmetMode["kind"];
const TAU = Math.PI * 2;
const SLOP = 6; /* px before a press is a drag */
const LEAN = 1.15; /* how far the pointer turns the helmet, radians */
const NOD = 0.14;
const INTENT = 90; /* ms of hover before the 3D loads */
const LINGER = 2500; /* ms a touched helmet holds its turn */
const IDLE = 15000; /* ms with no live helmet before the context goes */

export function canSpin() {
  const net = (navigator as { connection?: { saveData?: boolean } }).connection;
  return (
    !broken &&
    !document.documentElement.classList.contains("lite") &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !net?.saveData &&
    webglWorks()
  );
}

/* ------------------------------------------------------------- the engine */

let broken = false;
let losses = 0;
let engine: Promise<Engine> | null = null;
let live: Engine | null = null;
let idle = 0;

function wake(): Promise<Engine> {
  window.clearTimeout(idle);
  engine ??= import("./engine")
    .then((m) => m.createEngine(onLost))
    .then((e) => (live = e))
    .catch((err) => {
      /* No context to be had: the stills, with their callouts. */
      console.warn("[helmet] the 3D helmet did not start; keeping the still", err);
      engine = null;
      broken = true;
      throw err;
    });
  return engine;
}

function rest() {
  if (!slots.size) sleep();
}
function sleep() {
  live?.dispose();
  live = null;
  engine = null;
}

/** A lost context: every still back at once; the next hover starts again. */
function onLost() {
  if (++losses > 2) broken = true;
  sleep();
  endAll();
}

/* -------------------------------------------------------------- the slots */

const slots = new Map<HTMLElement, Slot>();
let raf = 0;
let last = 0;
let dragged = false; /* the hint has done its job */

function frame(now: number) {
  raf = 0;
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  let busy = false;
  for (const s of [...slots.values()]) busy = s.tick(dt) || busy;
  if (busy) run();
}
function run() {
  if (raf) return;
  if (!last || performance.now() - last > 100) last = performance.now() - 16;
  raf = requestAnimationFrame(frame);
}

function endAll() {
  for (const s of [...slots.values()]) s.end();
}
/* The page is changing: a helmet that morphs into the next page (Shell's
   view transition) must be the still. */
document.addEventListener(
  "click",
  (e) => {
    if (slots.size && !e.defaultPrevented && (e.target as Element).closest?.("a[href]")) endAll();
  },
  true,
);
window.addEventListener("popstate", endAll, true);

export function begin(host: HTMLElement, info: HelmetInfo, kind: Kind, e: PointerEvent) {
  let slot = slots.get(host);
  if (!slot) {
    for (const [h, s] of slots) if (!h.isConnected) s.end();
    const art = host.querySelector<HTMLElement>("[data-h3d-art]");
    const img = art?.querySelector("img");
    if (!art || !img) return;
    slot = new Slot(host, art, img, info, kind);
    slots.set(host, slot);
    window.clearTimeout(idle);
  }
  if (e.type === "focusin") slot.focus();
  else if (e.type === "pointerdown") slot.press(e);
  else slot.enter(e);
}

class Slot {
  private spin = canSpin();
  private calls: Callouts | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private out: CanvasRenderingContext2D | null = null;
  private off = new AbortController();
  private size = new ResizeObserver(() => this.measure());

  private state: "still" | "loading" | "live" = "still";
  private hovered = false;
  private focused = false;
  private held = false; /* a touch that has let go, for a moment */
  private press0: { x: number; y: number; id: number; touch: boolean; yaw: number } | null = null;
  private turning = false;
  private timer = 0;
  private lingerTimer = 0;

  private yaw: number = POSE.yaw;
  private pitch = 0;
  private lag = 0;
  private vy = 0;
  private vp = 0;
  private base: number = POSE.yaw; /* where the helmet rests while in use */
  private own = false; /* turned by hand: the pointer only leans it a little */
  private nx = 0;
  private ny = 0;
  private rect: DOMRect;
  private drag = { x: 0, t: 0, v: 0 };
  private glide = false;
  private shown = "";

  constructor(
    private host: HTMLElement,
    private art: HTMLElement,
    private img: HTMLImageElement,
    private info: HelmetInfo,
    private kind: Kind,
  ) {
    const on = (t: string, f: (e: never) => void, o: AddEventListenerOptions = {}, target: EventTarget = host) =>
      target.addEventListener(t, f as EventListener, { signal: this.off.signal, ...o });
    this.rect = img.getBoundingClientRect();
    if (kind !== "head") this.calls = new Callouts(host.querySelector<HTMLElement>("[data-h3d-plate]") ?? (host.matches("[data-h3d-plate]") ? host : art), info, kind === "wall");
    this.size.observe(img);
    on("pointerenter", this.enter);
    on("pointermove", this.move);
    on("pointerleave", this.leave);
    on("focusin", () => host.matches(":focus-visible") && this.focus());
    on("focusout", () => {
      this.focused = false;
      this.change();
    });
    if (kind !== "tile") {
      on("pointerdown", this.press);
      on("pointerup", this.release);
      on("pointercancel", this.release);
      on("dragstart", (e: DragEvent) => e.preventDefault());
      on("keydown", this.key);
      on("click", this.click, { capture: true });
    }
    /* Only when the page scrolls does the helmet's box move. */
    on("scroll", () => (this.rect = this.img.getBoundingClientRect()), { passive: true, capture: true }, window);
    this.measure();
  }

  private get active() {
    return this.hovered || this.focused || this.turning || this.held;
  }

  /* --- Input --- */
  enter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (this.kind === "head" && !this.over(e)) return;
    this.rect = this.img.getBoundingClientRect();
    this.hovered = true;
    this.aim(e);
    this.change();
  };
  focus() {
    this.focused = true;
    this.change();
  }
  private over(e: PointerEvent) {
    const r = this.rect;
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  private aim(e: PointerEvent) {
    const r = this.rect;
    const at = (v: number, a: number, n: number) => Math.max(-1, Math.min(1, ((v - a) / n) * 2 - 1));
    this.nx = at(e.clientX, r.left, r.width);
    this.ny = at(e.clientY, r.top, r.height);
  }
  private leave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    this.hovered = false;
    this.change();
  };
  press = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary || !this.spin) return;
    if (this.kind === "head") {
      if (!this.over(e)) return;
      e.preventDefault(); /* not a text selection */
    }
    this.press0 = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== "mouse", yaw: this.yaw };
  };
  private move = (e: PointerEvent) => {
    const p = this.press0;
    if (p && e.pointerId === p.id) {
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!this.turning && Math.abs(dx) > SLOP && (!p.touch || Math.abs(dx) > Math.abs(dy))) this.grab(e);
      if (this.turning) {
        /* A drag the helmet's own width is half a turn. */
        this.yaw = p.yaw + (e.clientX - p.x) * (Math.PI / Math.max(160, this.rect.width * 0.8));
        const dt = Math.max(1, e.timeStamp - this.drag.t) / 1000;
        this.drag.v = 0.6 * this.drag.v + 0.4 * ((this.yaw - this.drag.x) / dt);
        this.drag.x = this.yaw;
        this.drag.t = e.timeStamp;
        run();
        return;
      }
    }
    if (e.pointerType !== "mouse") return;
    const inside = this.kind !== "head" || this.over(e);
    if (inside !== this.hovered) {
      this.hovered = inside;
      this.change();
    }
    if (!inside) return;
    this.aim(e);
    run();
  };
  private grab(e: PointerEvent) {
    const p = this.press0!;
    this.turning = true;
    this.glide = false;
    dragged = true;
    /* Restart the count here, so the helmet doesn't jump the slop. */
    p.x = e.clientX;
    p.yaw = this.yaw;
    this.drag = { x: this.yaw, t: e.timeStamp, v: 0 };
    this.host.dataset.turning = "";
    try {
      this.host.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already up */
    }
    this.change();
  }
  private release = (e: PointerEvent) => {
    const p = this.press0;
    if (!p || e.pointerId !== p.id) return;
    this.press0 = null;
    if (!this.turning) {
      this.change();
      return;
    }
    this.turning = false;
    this.own = true;
    delete this.host.dataset.turning;
    /* Held still before letting go: no throw. */
    this.vy = e.timeStamp - this.drag.t > 80 ? 0 : Math.max(-14, Math.min(14, this.drag.v));
    this.glide = true;
    this.base = this.yaw;
    this.swallow = e.type === "pointerup";
    window.setTimeout(() => (this.swallow = false), 60);
    if (p.touch) {
      this.held = true;
      window.clearTimeout(this.lingerTimer);
      this.lingerTimer = window.setTimeout(() => {
        this.held = false;
        this.change();
      }, LINGER);
    } else if (!this.over(e) && !this.host.matches(":hover")) this.hovered = false;
    this.change();
  };
  private swallow = false;
  /** The click that ends a drag is not a click. */
  private click = (e: MouseEvent) => {
    if (!this.swallow) return;
    this.swallow = false;
    e.preventDefault();
    e.stopPropagation();
  };
  private key = (e: KeyboardEvent) => {
    if (e.target !== this.host || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: 0 }[e.key];
    if (step === undefined || !this.spin) return;
    e.preventDefault();
    this.focused = true;
    this.own = true;
    this.glide = false;
    dragged = true;
    /* Eighths counted from the still's side, so each press lands on one. */
    this.base = step ? this.base + (step * TAU) / 8 : this.home();
    this.nx = this.ny = 0;
    this.change();
  };

  /* --- Life --- */
  /** The still's pose, on the turn nearest to where the helmet is now. */
  private home() {
    return POSE.yaw + Math.round((this.yaw - POSE.yaw) / TAU) * TAU;
  }

  private change() {
    this.host.toggleAttribute("data-h3d-on", this.active && this.spin);
    if (!this.spin) {
      if (this.calls) {
        this.calls.place(POSE.yaw, 0, this.active, ["left", "front"]);
        if (!this.active) {
          window.clearTimeout(this.timer);
          this.timer = window.setTimeout(() => !this.active && this.end(), 400);
        }
      } else if (!this.active) this.end();
      return;
    }
    if (this.active && this.state === "still") {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.active && this.load(), this.turning || this.focused ? 0 : INTENT);
    }
    if (!this.active && this.state === "still") {
      window.clearTimeout(this.timer);
      this.end();
      return;
    }
    run();
  }

  private load() {
    if (this.state !== "still") return;
    this.state = "loading";
    void (async () => {
      const e = await wake();
      await e.prepare(this.info.slug);
      await this.img.decode().catch(() => undefined);
      if (this.state !== "loading" || live !== e) return;
      if (!this.active || !this.host.isConnected) return this.end();
      this.mount();
    })().catch(() => {
      if (slots.get(this.host) !== this) return;
      this.state = "still";
      if (!broken) return this.end();
      this.spin = false;
      this.change();
    });
  }

  private mount() {
    const c = document.createElement("canvas");
    c.className = "h3d__gl";
    c.setAttribute("aria-hidden", "true");
    this.out = c.getContext("2d");
    if (!this.out) return this.end();
    this.canvas = c;
    this.art.append(c);
    this.measure();
    this.state = "live";
    /* Whatever turned while it loaded is caught up with from the still's
       own pose, quickly if a finger is holding it. */
    if (!this.turning) this.yaw = POSE.yaw;
    this.lag = POSE.yaw - this.yaw;
    this.vy = this.vp = this.pitch = 0;
    run();
  }

  private measure() {
    const { img, art, canvas } = this;
    /* The still inside its box (object-fit: contain). */
    let { offsetWidth: bw, offsetHeight: bh, offsetLeft: bx, offsetTop: by } = img;
    /* To the fraction of a pixel (offsets are whole), unless the box is
       mid-press, when its rect is scaled. */
    const i = img.getBoundingClientRect();
    if (Math.abs(i.width - bw) < 1) {
      const a = art.getBoundingClientRect();
      [bw, bh, bx, by] = [i.width, i.height, i.left - a.left, i.top - a.top];
    }
    const w = Math.min(bw, bh * POSE.aspect);
    const h = w / POSE.aspect;
    const x = bx + (bw - w) / 2;
    const y = by + (bh - h) / 2;
    this.rect = i;
    if (canvas) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const grow = 1 + 2 * BLEED;
      canvas.width = Math.round(w * grow * dpr);
      canvas.height = Math.round(h * grow * dpr);
      canvas.style.cssText = `left:${x - w * BLEED}px;top:${y - h * BLEED}px;width:${w * grow}px;height:${h * grow}px`;
    }
    if (this.calls) {
      const plate = this.calls.layer.parentElement!;
      /* The art's place in the plate, from layout (no transforms). */
      let ox = x;
      let oy = y;
      for (let n: HTMLElement | null = art; n && n !== plate; n = n.offsetParent as HTMLElement | null) {
        ox += n.offsetLeft;
        oy += n.offsetTop;
      }
      this.calls.measure({ x: ox, y: oy, w, h });
      if (this.spin) this.calls.place(this.yaw, this.pitch, this.active && this.state === "live");
      else this.calls.place(POSE.yaw, 0, this.active, ["left", "front"]);
    }
    if (this.state === "live") run();
  }

  /** One frame. True while there is more to draw. */
  tick(dt: number): boolean {
    if (!this.host.isConnected) {
      this.end();
      return false;
    }
    if (this.state !== "live" || !this.out || !live) return false;
    const { active } = this;
    let moving = this.turning;
    if (!this.turning) {
      if (this.glide && active) {
        /* Thrown: it runs down, and rests where it stops. */
        this.yaw += this.vy * dt;
        this.vy *= Math.exp(-3.2 * dt);
        this.base = this.yaw;
        if (Math.abs(this.vy) < 0.35) this.glide = false;
      } else {
        this.glide = false;
        if (!active) {
          this.base = this.home();
          this.own = false;
        }
        const lean = active && this.hovered ? this.nx * (this.own ? 0 : LEAN) : 0;
        const nod = active && this.hovered ? this.ny * NOD : 0;
        const k = 64;
        const damp = active ? 13.2 : 16; /* a little weight in use, none on the way home */
        const ty = this.base + lean;
        /* Two half steps: stable at the 32 ms cap. */
        for (let i = 0; i < 2; i++) {
          this.vy += (k * (ty - this.yaw) - damp * this.vy) * (dt / 2);
          this.yaw += this.vy * (dt / 2);
          this.vp += (k * (nod - this.pitch) - damp * this.vp) * (dt / 2);
          this.pitch += this.vp * (dt / 2);
        }
        moving = Math.abs(ty - this.yaw) > 0.003 || Math.abs(nod - this.pitch) > 0.003 || Math.abs(this.vy) > 0.02 || Math.abs(this.vp) > 0.02;
        if (!moving) {
          this.yaw = ty;
          this.pitch = nod;
          this.vy = this.vp = 0;
        }
      }
      moving = moving || this.glide;
    }
    /* Home: the last frame drawn was within a hair of the still. */
    if (!active && !moving) {
      this.end();
      return false;
    }
    if (this.lag) {
      this.lag *= Math.exp(-11 * dt);
      if (Math.abs(this.lag) < 0.003) this.lag = 0;
      else moving = true;
    }
    const yaw = this.yaw + this.lag;
    live.draw(this.info.slug, yaw, this.pitch, this.out);
    this.art.dataset.h3dLive = "";
    this.calls?.place(yaw, this.pitch, active);
    this.calls?.say(active && !dragged ? (this.hovered ? "Drag to turn" : this.focused ? "Arrow keys turn it" : null) : null);
    if (this.host.getAttribute("role") === "slider") {
      const side = SIDE_NAMES[facing(this.yaw)];
      if (side !== this.shown) {
        this.shown = side;
        const deg = Math.round(((((this.yaw - POSE.yaw) % TAU) + TAU) % TAU) * (360 / TAU)) % 360;
        this.host.setAttribute("aria-valuenow", String(deg));
        this.host.setAttribute("aria-valuetext", side);
      }
    }
    return moving;
  }

  /** The still back, everything else gone. */
  end() {
    if (slots.get(this.host) === this) slots.delete(this.host);
    this.state = "still";
    this.off.abort();
    this.size.disconnect();
    window.clearTimeout(this.timer);
    window.clearTimeout(this.lingerTimer);
    delete this.art.dataset.h3dLive;
    delete this.host.dataset.turning;
    this.host.removeAttribute("data-h3d-on");
    this.canvas?.remove();
    if (this.canvas) this.canvas.width = this.canvas.height = 0;
    this.calls?.remove();
    if (!slots.size) {
      window.clearTimeout(idle);
      idle = window.setTimeout(rest, IDLE);
    }
  }
}
