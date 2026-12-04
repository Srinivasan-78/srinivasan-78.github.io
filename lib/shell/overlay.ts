"use client";

/* Back closes overlays (PROMPT.md §6). Opening the project drawer, a pinned
   hotspot card, a pit-stop stage detail or the reaction test pushes one
   history entry; the browser or OS back gesture then closes the overlay
   instead of leaving the page. Closing it with its own button or Esc pops
   that entry, so history never fills with stale states.

   The menu keeps its own entry in Shell.tsx; everything else goes through
   here. Shell's popstate handler calls popOverlay(). */

type Entry = { id: string; close: () => void };
const stack: Entry[] = [];

export const overlayDepth = () => stack.length;

export function openOverlay(id: string, close: () => void) {
  if (stack.some((e) => e.id === id)) return;
  window.history.pushState({ s78: id }, "");
  stack.push({ id, close });
}

/** The overlay's own close button or Esc: pop its entry; popstate closes it. */
export function dismissOverlay(id: string) {
  if (stack.at(-1)?.id === id) window.history.back();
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
