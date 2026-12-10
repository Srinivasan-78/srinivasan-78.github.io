"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { watchHelmets } from "./watch";
import "./helmet.css";

/* The helmet beside an inner page's title (PageHead): decoration, so it
   only turns under a mouse, with no callouts. The title can lie over it,
   so the whole head listens and the viewer tests the helmet's own box. */
export default function HeadSpin({ children }: { children: ReactNode }) {
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const head = art.current?.closest<HTMLElement>(".page-head");
    if (!head) return;
    return watchHelmets(head, {
      kind: "head",
      info: () => {
        const slug = /\/render\/([\w-]+)\.\w+$/.exec(art.current?.querySelector("img")?.currentSrc ?? "")?.[1];
        return slug ? { slug, title: "", teaser: "", stack: [], status: [] } : null;
      },
    });
  }, []);
  return (
    <div className="page-head__art" aria-hidden="true">
      <div className="h3d__art" ref={art} data-h3d-art>
        {children}
      </div>
    </div>
  );
}
