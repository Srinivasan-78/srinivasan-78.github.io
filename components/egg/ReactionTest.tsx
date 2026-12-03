"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Gantry from "@/components/loader/Gantry";
import { beep } from "@/lib/shell/audio";
import { dismissOverlay, forgetOverlay, openOverlay } from "@/lib/shell/overlay";
import { STORAGE } from "@/lib/shell/store";
import { useModal } from "@/lib/shell/useModal";

/* The reaction test (PROMPT.md §11): the loader's gantry, played as a game.
   The five lights come on one per second, hold for a random 0.2 to 3 s and
   go out. Click, tap, Space or Enter reacts; a press before lights out is a
   jump start. Loaded only when triggered (EggTrigger.tsx).

   The lights are switched on the DOM directly, not through React state, so
   nothing sits between "lights out" and the clock starting. The clock
   starts on the frame the lights go dark. */

const OVERLAY = "reaction-test";
const LIGHTS = 5;
type Phase = "idle" | "lights" | "go" | "result" | "jump";

const seconds = (ms: number) => (ms / 1000).toFixed(3);

function readBest(): number | null {
  try {
    const value = Number(window.localStorage.getItem(STORAGE.best));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export default function ReactionTest({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [time, setTime] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const live = useRef<Phase>("idle");
  const timers = useRef<number[]>([]);
  const frame = useRef(0);
  const t0 = useRef(0);

  const set = useCallback((next: Phase) => {
    live.current = next;
    setPhase(next);
  }, []);

  const pods = useCallback(() => [...(panel.current?.querySelectorAll(".gantry__pod-group") ?? [])], []);
  const clear = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    cancelAnimationFrame(frame.current);
  }, []);

  const start = useCallback(() => {
    clear();
    pods().forEach((p) => p.classList.remove("is-on"));
    setTime(null);
    set("lights");
    for (let i = 0; i < LIGHTS; i++) {
      timers.current.push(
        window.setTimeout(
          () => {
            pods()[i]?.classList.add("is-on");
            beep();
          },
          (i + 1) * 1000,
        ),
      );
    }
    const hold = 200 + Math.random() * 2800;
    timers.current.push(
      window.setTimeout(
        () => {
          pods().forEach((p) => p.classList.remove("is-on"));
          frame.current = requestAnimationFrame((now) => {
            t0.current = now;
            set("go");
          });
        },
        LIGHTS * 1000 + hold,
      ),
    );
  }, [clear, pods, set]);

  const press = useCallback(
    (now: number) => {
      const at = live.current;
      if (at === "lights") {
        clear();
        pods().forEach((p) => p.classList.remove("is-on"));
        set("jump");
      } else if (at === "go") {
        const ms = Math.max(0, now - t0.current);
        const prev = readBest();
        const next = prev === null || ms < prev ? ms : prev;
        if (next !== prev) {
          try {
            window.localStorage.setItem(STORAGE.best, next.toFixed(1));
          } catch {
            /* Private mode: the best lasts for this visit only. */
          }
        }
        setTime(ms);
        setBest(next);
        set("result");
      } else {
        start();
      }
    },
    [clear, pods, set, start],
  );

  /* Back closes it (lib/shell/overlay); Esc and the close button go through
     the same path. */
  useEffect(() => {
    openOverlay(OVERLAY, onClose);
    return () => forgetOverlay(OVERLAY);
  }, [onClose]);
  const close = useCallback(() => dismissOverlay(OVERLAY), []);
  useModal(true, panel, close, OVERLAY);

  useEffect(() => {
    /* The press is taken on key down and pointer down, not on click, which
       fires on release. Space on the close button still closes. */
    const isClose = (target: EventTarget | null) => target instanceof Element && target.closest("[data-egg-close]");
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat || isClose(e.target)) return;
      e.preventDefault();
      press(e.timeStamp);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !isClose(e.target)) e.preventDefault();
    };
    const onDown = (e: PointerEvent) => {
      if (isClose(e.target) || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      press(e.timeStamp);
    };
    const el = panel.current;
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    el?.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("keyup", onKeyUp);
      el?.removeEventListener("pointerdown", onDown);
      clear();
    };
  }, [press, clear]);

  const status =
    phase === "result" && time !== null && best !== null
      ? `${seconds(time)} s. Personal best: ${seconds(best)} s.`
      : phase === "jump"
        ? "Jump start. Drive-through penalty."
        : "Go when the lights go out.";

  return createPortal(
    <div className="egg" role="dialog" aria-modal="true" aria-labelledby="egg-title" data-theme="dark" data-phase={phase} ref={panel}>
      <h2 className="egg__title" id="egg-title">
        Reaction test.
      </h2>
      <Gantry className="gantry egg__gantry" />
      <p className="egg__status" aria-live="assertive">
        {status}
      </p>
      {/* The press itself is handled above; the button is the keyboard and
          screen-reader handle for it, and says what a press does now. */}
      <button type="button" className="btn btn--primary egg__pad" data-autofocus>
        <span className="btn__inner">{phase === "idle" ? "Start" : phase === "lights" || phase === "go" ? "React" : "Go again"}</span>
      </button>
      <button type="button" className="link egg__close" data-egg-close onClick={close}>
        Back to the garage
      </button>
    </div>,
    document.body,
  );
}
