"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { overlayDepth } from "@/lib/shell/overlay";
import { getShell } from "@/lib/shell/store";

/* The reaction test's two triggers (PROMPT.md §11). Nothing on screen
   advertises it; the console line hints at it.

   - Desktop: typing "boxbox" anywhere outside a form field.
   - Touch: a 1 s long-press on the S78 nav mark. The press cancels the
     link's click and the long-press menu, so the test opens and nothing
     navigates.

   The same listener opens the team radio (Terminal.tsx): the ` key, or
   typing "radio". Each egg is its own chunk, fetched on its first trigger. */
const ReactionTest = dynamic(() => import("./ReactionTest"), { ssr: false });
const Terminal = dynamic(() => import("./Terminal"), { ssr: false });

const WORD = "boxbox";
const RADIO = "radio";
type Egg = "reaction" | "radio" | null;
const HOLD_MS = 1000;
const SLOP_PX = 10;

export default function EggTrigger() {
  const [open, setOpen] = useState<Egg>(null);
  /* The radio's boxbox closes the radio, then opens the test. */
  const after = useRef<Egg>(null);
  const close = useCallback(() => {
    setOpen(after.current);
    after.current = null;
  }, []);
  const radioToTest = useCallback(() => {
    after.current = "reaction";
  }, []);

  useEffect(() => {
    const free = () => {
      const shell = getShell();
      return shell.loader === "done" && !shell.menuOpen && overlayDepth() === 0;
    };

    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
        typed = "";
        return;
      }
      if (e.key === "`" && free()) {
        e.preventDefault();
        typed = "";
        setOpen("radio");
        return;
      }
      typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
      const egg = typed === WORD ? "reaction" : typed.endsWith(RADIO) ? "radio" : null;
      if (egg && free()) {
        typed = "";
        if (egg === "radio") e.preventDefault();
        setOpen(egg);
      }
    };

    const mark = document.querySelector<HTMLElement>("[data-s78-mark]");
    let timer = 0;
    let fired = false;
    let x = 0;
    let y = 0;
    const cancel = () => window.clearTimeout(timer);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      fired = false;
      x = e.clientX;
      y = e.clientY;
      cancel();
      timer = window.setTimeout(() => {
        if (!free()) return;
        fired = true;
        setOpen("reaction");
      }, HOLD_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - x, e.clientY - y) > SLOP_PX) cancel();
    };
    /* On window, in the capture phase: ahead of the shell's own link
       handler on document, so the press that opened the test goes nowhere. */
    const onClick = (e: MouseEvent) => {
      if (!fired || !(e.target instanceof Node) || !mark?.contains(e.target)) return;
      fired = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onMenu = (e: Event) => {
      if (window.matchMedia("(pointer: coarse)").matches) e.preventDefault();
    };

    document.addEventListener("keydown", onKey);
    mark?.addEventListener("pointerdown", onDown);
    mark?.addEventListener("pointermove", onMove);
    mark?.addEventListener("pointerup", cancel);
    mark?.addEventListener("pointercancel", cancel);
    mark?.addEventListener("pointerleave", cancel);
    window.addEventListener("click", onClick, true);
    mark?.addEventListener("contextmenu", onMenu);
    return () => {
      cancel();
      document.removeEventListener("keydown", onKey);
      mark?.removeEventListener("pointerdown", onDown);
      mark?.removeEventListener("pointermove", onMove);
      mark?.removeEventListener("pointerup", cancel);
      mark?.removeEventListener("pointercancel", cancel);
      mark?.removeEventListener("pointerleave", cancel);
      window.removeEventListener("click", onClick, true);
      mark?.removeEventListener("contextmenu", onMenu);
    };
  }, []);

  if (open === "radio") return <Terminal onClose={close} onBoxbox={radioToTest} />;
  return open === "reaction" ? <ReactionTest onClose={close} /> : null;
}
