"use client";

import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import { ArrowGlyph, HamburgerGlyph } from "@/components/rive/UiGlyphs";
import Roll from "@/components/ui/Roll";
import { RESUME_HREF } from "@/lib/nav";
import { SOUNDS } from "@/lib/shell/audio";
import { safeStorage, setShell, STORAGE, useShell } from "@/lib/shell/store";

/* PROMPT.md §8: "S78" home mark on the left; Resume (the one primary
   button) and the menu on the right, with the mute toggle before them when
   sounds are on (lib/shell/audio.ts). The theme flips dark/light per
   section through data-nav-theme, set by the shell. Hero budget: Resume is
   the only button; S78 and the menu are two of the three links. */
export default function Nav({ onMenu }: { onMenu: () => void }) {
  const muted = useShell((s) => s.muted);
  const menuOpen = useShell((s) => s.menuOpen);

  const toggleMute = () => {
    const next = !muted;
    setShell({ muted: next });
    const ls = safeStorage("local");
    if (next) ls?.setItem(STORAGE.mute, "1");
    else ls?.removeItem(STORAGE.mute);
  };

  return (
    <header className="nav" id="nav" data-nav-theme="dark">
      <Link href="/" className="nav__mark" aria-label="S78: Srinivasan Vijayaraghavan, home" data-s78-mark>
        S78
      </Link>
      {SOUNDS ? (
        <button type="button" className="icon-btn" onClick={toggleMute} aria-pressed={muted} aria-label="Mute sounds">
          <Icon name={muted ? "volumeOff" : "volume"} size={20} />
        </button>
      ) : null}
      <a href={RESUME_HREF} className="btn btn--primary" download>
        <span className="btn__inner">
          <Roll>Resume</Roll>
          <ArrowGlyph />
        </span>
      </a>
      <button
        type="button"
        className="icon-btn"
        onClick={onMenu}
        aria-expanded={menuOpen}
        aria-controls="menu"
        aria-label="Menu"
      >
        <HamburgerGlyph open={menuOpen} />
      </button>
    </header>
  );
}
