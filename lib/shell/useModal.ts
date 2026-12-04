"use client";

import { type RefObject, useEffect } from "react";
import { lockScroll, unlockScroll } from "./scroll";

/* What every dialog on the site shares (§12, §16): while it is open the
   page behind is locked (Lenis stopped) and inert, focus moves inside and
   is trapped there, Esc asks to close, and focus returns to where it was.
   History (Back closes it) is the caller's job, through lib/shell/overlay. */
export function useModal(open: boolean, panel: RefObject<HTMLElement | null>, onEscape: () => void, holder: string) {
  useEffect(() => {
    if (!open) return;
    const app = document.getElementById("app");
    const returnTo = document.activeElement as HTMLElement | null;
    const el = panel.current;
    lockScroll(holder);
    if (app) app.inert = true;
    (el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>("button, a[href]"))?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onEscape();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']")].filter((n) => n.offsetParent !== null);
      const first = f[0];
      const last = f[f.length - 1];
      if (!first) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll(holder);
      if (app) app.inert = false;
      if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    };
  }, [open, panel, onEscape, holder]);
}
