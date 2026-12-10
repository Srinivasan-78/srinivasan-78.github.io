"use client";

import { expectedTasks } from "@/components/loader/LoaderController";
import { assets } from "@/lib/shell/assets";
import { getShell, setShell } from "@/lib/shell/store";

/* The 3D stage (three.js, fiber, the head and helmet rigs and their
   lib/hero modules) is its own chunk, imported only on the 3D path
   (PROMPT.md §12, §15): the 2D path never requests it. This file has no
   three.js imports, so it stays in the shell's bundle.

   startStage() runs while the shell's module is evaluated, which is before
   hydration. It reads the path the boot script wrote on <html>
   (components/BootScript.tsx), so on desktop the chunk downloads while the
   page hydrates instead of after it. The download is a loader task
   ("stage"), so the start lights count it. If the chunk cannot be loaded
   after a retry, the page takes the 2D path, as it does when no renderer
   can be created (components/gl/Stage.tsx). */

type StageModule = typeof import("./Stage");

let pending: Promise<StageModule> | null = null;

function toFlat(err: unknown): StageModule {
  console.warn("[stage] the 3D stage did not load; using the 2D path", err);
  setShell({ path: "2d" });
  if (getShell().loader !== "done") assets.expect(expectedTasks("2d"));
  return { default: () => null } as unknown as StageModule;
}

/** The stage chunk, imported once; React.lazy and the loader share it. */
export function loadStage(): Promise<StageModule> {
  pending ??= import("./Stage").catch(() => import("./Stage")).catch(toFlat);
  return pending;
}

/** Start the import now if the boot script chose the 3D path. */
export function startStage() {
  if (typeof document === "undefined" || !document.documentElement.classList.contains("path-3d")) return;
  assets.register({ id: "stage", label: "Loading 3D", run: () => loadStage() });
}
