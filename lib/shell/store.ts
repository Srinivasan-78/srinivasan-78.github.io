"use client";

import { useSyncExternalStore } from "react";

/* Shell state shared by the loader, nav, hero and WebGL stage.
   BootScript decides the initial values before first paint and writes them
   as classes on <html>; this store reads them once on the client and then
   owns them. Storage keys are limited to the PROMPT.md §2 rule 3 list. */

export type RenderPath = "3d" | "2d";
export type LoaderPhase = "loading" | "lightsout" | "done";

export type ShellState = {
  path: RenderPath;
  lite: boolean;
  muted: boolean;
  reducedMotion: boolean;
  repeatVisit: boolean;
  loader: LoaderPhase;
  menuOpen: boolean;
};

export const STORAGE = {
  mute: "s78-mute", // localStorage
  best: "s78-best", // localStorage (reaction test)
  lite: "s78-lite", // sessionStorage: "1" lite chosen, "0" red flag declined
  visit: "s78-visit", // sessionStorage: repeat-visit flag
  hint: "s78-hint", // sessionStorage: "Hold to see the helmet" shown
} as const;

const SERVER_STATE: ShellState = {
  path: "3d",
  lite: false,
  muted: false,
  reducedMotion: false,
  repeatVisit: false,
  loader: "loading",
  menuOpen: false,
};

let state: ShellState = SERVER_STATE;
let initialised = false;
const listeners = new Set<() => void>();

function init() {
  if (initialised || typeof document === "undefined") return;
  initialised = true;
  const cl = document.documentElement.classList;
  state = {
    path: cl.contains("path-2d") ? "2d" : "3d",
    lite: cl.contains("lite"),
    muted: cl.contains("muted"),
    reducedMotion: cl.contains("rm"),
    repeatVisit: cl.contains("repeat"),
    loader: cl.contains("is-loading") ? "loading" : "done",
    menuOpen: false,
  };
}

export function getShell(): ShellState {
  init();
  return state;
}

export function setShell(patch: Partial<ShellState>) {
  init();
  const next = { ...state, ...patch };
  if (Object.keys(patch).every((k) => next[k as keyof ShellState] === state[k as keyof ShellState])) return;
  state = next;
  const cl = document.documentElement.classList;
  cl.toggle("path-2d", state.path === "2d");
  cl.toggle("path-3d", state.path === "3d");
  cl.toggle("lite", state.lite);
  cl.toggle("muted", state.muted);
  cl.toggle("is-loading", state.loader !== "done");
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useShell<T>(select: (s: ShellState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(getShell()),
    () => select(SERVER_STATE),
  );
}

export function safeStorage(kind: "local" | "session") {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}
