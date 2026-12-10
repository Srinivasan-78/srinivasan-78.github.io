"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/primitives/Icon";
import TrackGlyph from "@/components/rive/TrackGlyph";
import { HEAD_FRAMES } from "@/lib/hero/headFrames";
import { isActiveRoute, NAV_ITEMS, SOCIALS } from "@/lib/nav";
import { hiss } from "@/lib/shell/audio";
import { D, gsap, prefersReducedMotion } from "@/lib/shell/gsap";
import "./menu.css";

/* Fullscreen menu (PROMPT.md §8, v15: calm). Opens in 300 ms, closes in
   200 ms (asymmetric timing; the close eases in and out so it uses its
   whole 200 ms instead of finishing in the first frames). The panel fades;
   only the links move (one entrance per container), staggered 25 ms with
   the lead item travelling furthest, all done within 300 ms. Reopening
   during the close continues from the current state (interruptible).
   Focus is trapped while open; Esc and the back gesture close it (the
   shell owns the history entry). Link clicks are handled by the shell,
   which closes the menu's history entry before it travels.

   Wide screens show one preview beside the links (menu.css): it starts on
   the current page and follows the link under the pointer or the keyboard.
   Its images are lazy inside a hidden panel, so nothing is fetched until
   the menu opens, and never on a phone. */

type Href = (typeof NAV_ITEMS)[number]["href"];

const helmet = (slug: string, x: string, y: string, w: string) => (
  // eslint-disable-next-line @next/next/no-img-element -- static export: a plain lazy image
  <img key={slug} src={`/img/helmets/render/${slug}.webp`} alt="" width={800} height={680} loading="lazy" decoding="async" style={{ "--x": x, "--y": y, "--w": w } as CSSProperties} />
);

/* What is on each page, and one picture of it. */
const PAGES: Record<Href, { note: string; art: ReactNode }> = {
  "/": {
    note: "One lap of everything: who I am, what I run, and how to reach me.",
    art: (
      // eslint-disable-next-line @next/next/no-img-element -- static export: a plain lazy image
      <img className="menu__head" src={`${HEAD_FRAMES.desktop.hold}.webp`} alt="" width={741} height={1000} loading="lazy" decoding="async" />
    ),
  },
  "/work/": {
    note: "The day job: roles, race reports, education and certifications.",
    art: helmet("self-healing-deployment", "50%", "50%", "64%"),
  },
  "/garage/": {
    note: "Side projects, each with its own helmet, plus the homelab and hobbies.",
    art: [helmet("cairn", "30%", "34%", "42%"), helmet("tokenmiser", "72%", "36%", "42%"), helmet("repo2graph", "50%", "68%", "50%")],
  },
  "/season/": {
    note: "The career as a race calendar, one line per round.",
    art: <TrackGlyph round={8} />,
  },
  "/crew/": {
    note: "The people, and the code I have sent to other people’s projects.",
    art: [helmet("multi-cloud-free-tier-platform", "33%", "42%", "48%"), helmet("pi-image-tools", "66%", "58%", "48%")],
  },
};

const noteId = (href: Href) => `menu-note-${href.replaceAll("/", "") || "home"}`;

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function Menu({ open, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const returnFocus = useRef<HTMLElement | null>(null);
  /* The link last pointed at or tabbed to; until then, the current page. */
  const [pointed, setPointed] = useState<Href | null>(null);
  const shown = pointed ?? NAV_ITEMS.find((i) => isActiveRoute(i.href, pathname))?.href ?? "/";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rm = prefersReducedMotion();
    if (open) {
      hiss(1, 0.16, 1800); /* radio squelch */
      /* Reopened mid-close, focus is still on a menu link: keep the
         original opener as the place to return to. */
      if (!el.contains(document.activeElement)) returnFocus.current = document.activeElement as HTMLElement | null;
      /* Reopened while still closing: carry on from where it is. */
      const midClose = !el.hidden && Number(gsap.getProperty(el, "opacity")) > 0;
      el.hidden = false;
      const links = el.querySelectorAll(".menu__item");
      gsap.killTweensOf([el, links]);
      /* Fade opacity only: visibility goes straight to visible, so the
         first link can take focus now (an autoAlpha fromTo would hold the
         dialog at visibility: hidden, where focus() does nothing). */
      gsap.set(el, { visibility: "visible" });
      if (midClose) gsap.to(el, { opacity: 1, duration: D.uiOpen, ease: "brand-out" });
      else gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: D.uiOpen, ease: "brand-out" });
      if (!rm) {
        if (midClose) {
          gsap.to(links, { y: 0, opacity: 1, duration: D.ui, ease: "brand-out", overwrite: "auto" });
        } else {
          gsap.fromTo(
            links,
            { y: (i: number) => 16 - i * 2, opacity: 0 },
            { y: 0, opacity: 1, duration: D.ui, ease: "brand-out", stagger: 0.025, overwrite: "auto" },
          );
        }
      }
      el.querySelector<HTMLElement>(".menu__link")?.focus();
    } else if (!el.hidden) {
      gsap.killTweensOf([el]);
      gsap.to(el, {
        autoAlpha: 0,
        duration: rm ? 0 : D.ui,
        ease: "brand-in-out",
        onComplete: () => {
          el.hidden = true;
          setPointed(null);
          returnFocus.current?.focus?.();
        },
      });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      ref={ref}
      className="menu"
      id="menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      data-theme="dark"
      hidden
    >
      <button type="button" className="icon-btn menu__close" onClick={onClose} aria-label="Close menu">
        <Icon name="x" size={24} />
      </button>
      <nav aria-label="Main">
        <ul className="menu__list">
          {NAV_ITEMS.map((item) => {
            const current = isActiveRoute(item.href, pathname);
            return (
              <li key={item.href} className="menu__item">
                <a
                  href={item.href}
                  className="menu__link"
                  aria-current={current ? "page" : undefined}
                  aria-describedby={noteId(item.href)}
                  onPointerEnter={() => setPointed(item.href)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPointed(item.href)}
                >
                  <span className="menu__mark" aria-hidden="true" />
                  <span className="menu__label">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
        <ul className="menu__socials" aria-label="Elsewhere">
          {SOCIALS.map((s) => (
            <li key={s.href}>
              <a href={s.href} rel="me noopener">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {/* The preview: a picture and a line about the page under the pointer
          or the keyboard. The lines double as the links' descriptions. */}
      <div className="menu__preview" aria-hidden="true">
        <div className="menu__stage">
          {NAV_ITEMS.map((item) => (
            <div key={item.href} className="menu__scene" data-on={item.href === shown ? "" : undefined}>
              {PAGES[item.href].art}
            </div>
          ))}
        </div>
        <div className="menu__notes">
          {NAV_ITEMS.map((item) => (
            <p key={item.href} id={noteId(item.href)} className="menu__note" data-on={item.href === shown ? "" : undefined}>
              {PAGES[item.href].note}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
