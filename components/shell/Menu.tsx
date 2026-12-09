"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/primitives/Icon";
import Roll from "@/components/ui/Roll";
import { isActiveRoute, NAV_ITEMS, SOCIALS } from "@/lib/nav";
import { hiss } from "@/lib/shell/audio";
import { D, gsap, prefersReducedMotion } from "@/lib/shell/gsap";

/* Fullscreen menu (PROMPT.md §8). Opens in 300 ms, closes in 200 ms
   (asymmetric timing; the close eases in and out so it uses its whole
   200 ms instead of finishing in the first frames). The panel fades; only
   the links move (one entrance per container), staggered 25 ms with the
   lead item travelling furthest, all done within 300 ms. Reopening during
   the close continues from the current state (interruptible).
   Image columns (the §13 image set, passed in by the layout) reveal
   through an ellipse clip-path. Focus is trapped while open;
   Esc and the back gesture close it (the shell owns the history entry).
   Link clicks are handled by the shell, which closes the menu's history
   entry before it travels. */

export type MenuImage = { id: string; caption: string; src: string | null; contain: boolean };

type Props = {
  open: boolean;
  onClose: () => void;
  images: MenuImage[];
};

export default function Menu({ open, onClose, images }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const returnFocus = useRef<HTMLElement | null>(null);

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
      const cols = el.querySelectorAll(".menu__column");
      gsap.killTweensOf([el, links, cols]);
      /* Fade opacity only: visibility goes straight to visible, so the
         first link can take focus now (an autoAlpha fromTo would hold the
         dialog at visibility: hidden, where focus() does nothing). */
      gsap.set(el, { visibility: "visible" });
      if (midClose) gsap.to(el, { opacity: 1, duration: D.uiOpen, ease: "brand-out" });
      else gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: D.uiOpen, ease: "brand-out" });
      if (!rm) {
        if (midClose) {
          gsap.to(links, { y: 0, opacity: 1, duration: D.ui, ease: "brand-out", overwrite: "auto" });
          gsap.to(cols, { clipPath: "ellipse(75% 75% at 50% 50%)", duration: D.ui, ease: "brand-out" });
        } else {
          gsap.fromTo(
            links,
            { y: (i: number) => 16 - i * 2, opacity: 0 },
            { y: 0, opacity: 1, duration: D.ui, ease: "brand-out", stagger: 0.025, overwrite: "auto" },
          );
          gsap.fromTo(
            cols,
            { clipPath: "ellipse(0% 0% at 50% 50%)" },
            { clipPath: "ellipse(75% 75% at 50% 50%)", duration: D.uiOpen, ease: "brand-out", stagger: 0.04 },
          );
        }
      } else {
        gsap.set(cols, { clipPath: "none" });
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
                <a href={item.href} className="menu__link" aria-current={current ? "page" : undefined}>
                  <Roll>{item.label}</Roll>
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
      <div className="menu__columns" aria-hidden="true">
        {images.map((image) => (
          <div key={image.id} className="menu__column">
            {image.src ? (
              // eslint-disable-next-line @next/next/no-img-element -- static export: a plain lazy image
              <img className={image.contain ? "menu__img menu__img--contain" : "menu__img"} src={image.src} alt="" loading="lazy" decoding="async" />
            ) : (
              <p className="menu__todo">TODO(srini): {image.caption} screenshot</p>
            )}
            {/* The caption names the tile, so a crop of a screenshot (or a
                tile whose image is still loading) never reads as broken. */}
            {image.src ? <p className="menu__cap">{image.caption}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
