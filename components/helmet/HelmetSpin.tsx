"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { HelmetInfo } from "./info";
import { watchHelmets } from "./watch";
import "./helmet.css";

/* A helmet still (HelmetArt, passed as children) that turns in 3D on
   hover, drag and the arrow keys. The server renders the still alone; the
   viewer arrives on the first interaction (./watch). */
export default function HelmetSpin({
  info,
  kind,
  className = "",
  children,
}: {
  info: HelmetInfo;
  kind: "stage" | "tile";
  className?: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    /* A control only where it can turn (./viewer canSpin). */
    const turns =
      kind === "stage" &&
      !document.documentElement.classList.contains("lite") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      typeof WebGL2RenderingContext !== "undefined";
    if (turns) {
      el.tabIndex = 0;
      el.setAttribute("role", "slider");
      el.setAttribute("aria-label", `${info.title}: helmet livery. Turn it with the arrow keys.`);
      el.setAttribute("aria-valuemin", "0");
      el.setAttribute("aria-valuemax", "359");
      el.setAttribute("aria-valuenow", "0");
      el.setAttribute("aria-valuetext", "Left side");
    }
    return watchHelmets(el, { kind, info: () => info });
  }, [info, kind]);
  return (
    <div ref={root} className={`h3d h3d--${kind} ${className}`} data-h3d-host={kind === "stage" ? "" : undefined} data-h3d-plate>
      <div className="h3d__art" data-h3d-art>
        {children}
      </div>
    </div>
  );
}
