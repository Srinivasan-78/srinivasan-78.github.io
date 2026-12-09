"use client";

/* Back closes overlays (PROMPT.md §6). Opening the project drawer, a pinned
   hotspot card, a pit-stop stage detail or the reaction test pushes one
   history entry; the browser or OS back gesture then closes the overlay
   instead of leaving the page. Closing it with its own button or Esc pops
   that entry, so history never fills with stale states.

   The menu keeps its own entry in Shell.tsx; everything else goes through
   here. Shell's popstate handler calls popOverlay(). */

/* leaving: history.back() has been asked for and its popstate is still to
   come. A second Esc (or a double-clicked close) in that gap must not go
   back again, or it leaves the page instead of closing the overlay. */
type Entry = { id: string; close: () => void; leaving?: boolean };
const stack: Entry[] = [];

export const overlayDepth = () => stack.length;

export function openOverlay(id: string, close: () => void) {
  if (stack.some((e) => e.id === id)) return;
  window.history.pushState({ s78: id }, "");
  stack.push({ id, close });
}

/** The overlay's own close button or Esc: pop its entry; popstate closes it. */
export function dismissOverlay(id: string) {
  const top = stack.at(-1);
  if (top?.id !== id || top.leaving) return;
  top.leaving = true;
  window.history.back();
}

/** popstate: close the top overlay. True when one was open. */
export function popOverlay(): boolean {
  const top = stack.pop();
  if (!top) return false;
  top.close();
  return true;
}

/** A navigation is replacing the overlay's history entry (router.replace). */
export function dropOverlays() {
  while (stack.length) stack.pop()!.close();
}

/** The overlay unmounted while open (its page went away). */
export function forgetOverlay(id: string) {
  const i = stack.findIndex((e) => e.id === id);
  if (i >= 0) stack.splice(i, 1);
}
