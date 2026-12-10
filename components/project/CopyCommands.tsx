"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/primitives/Icon";

/* Copies the panel's commands (without the README's inline comments). The
   label says what happened; it resets after two seconds. */
export default function CopyCommands({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };
  return (
    <button type="button" className="link term__copy" onClick={copy}>
      <Icon name={state === "done" ? "check" : "copy"} size={16} />
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}</span>
    </button>
  );
}
