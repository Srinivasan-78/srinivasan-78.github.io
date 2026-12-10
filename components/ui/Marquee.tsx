"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/primitives/Icon";

type Props = {
  items: string[];
  /** What the strip is, for the pause button: "Pause the employers strip". */
  label: string;
  reverse?: boolean;
  size?: "display" | "title";
  /** The name marquee repeats the page's h1, so it is hidden from screen readers. */
  decorative?: boolean;
  /** False when one shared control (MarqueeToggle) pauses a group of strips. */
  toggle?: boolean;
};

/* A type-only marquee (§10). It moves for more than 5 s beside other
   content, so (WCAG 2.2.2) it pauses on hover and keyboard focus, has a
   44 px pause/play button, stops under reduced motion (CSS) and is paused
   while off screen. The animation is CSS; this component only holds the
   paused state. Screen readers get the items once, as a list. */
export default function Marquee({ items, label, reverse, size = "title", decorative, toggle = true }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      el.dataset.offscreen = String(!entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Enough copies that half the track is wider than any viewport. */
  const half = Array.from({ length: Math.max(2, Math.ceil(8 / items.length)) }, () => items).flat();
  const group = (hidden: boolean) => (
    <ul className="marquee__half" aria-hidden={hidden || undefined}>
      {half.map((item, i) => (
        <li key={i} className="marquee__item" aria-hidden={!hidden && i >= items.length ? true : undefined}>
          {item}
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={root} className={`marquee marquee--${size}${reverse ? " marquee--reverse" : ""}`} data-paused={paused}>
      <div className="marquee__track" aria-hidden={decorative || undefined}>
        {group(false)}
        {group(true)}
      </div>
      {toggle ? (
        <button
          type="button"
          className="icon-btn marquee__toggle"
          aria-pressed={paused}
          aria-label={`${paused ? "Play" : "Pause"} the ${label}`}
          onClick={() => setPaused((v) => !v)}
        >
          <Icon name={paused ? "play" : "pause"} size={20} />
        </button>
      ) : null}
    </div>
  );
}

/* One pause/play for every strip inside the nearest [data-marquee-group]
   (the two Partners strips): it sets data-paused on the group, and the
   CSS pauses each strip in it. Same 44 px control, label and states. */
export function MarqueeToggle({ label }: { label: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn marquee__toggle marquee__toggle--group"
      aria-pressed={paused}
      aria-label={`${paused ? "Play" : "Pause"} the ${label}`}
      onClick={(e) => {
        const next = !paused;
        e.currentTarget.closest<HTMLElement>("[data-marquee-group]")?.setAttribute("data-paused", String(next));
        setPaused(next);
      }}
    >
      <Icon name={paused ? "play" : "pause"} size={20} />
    </button>
  );
}
