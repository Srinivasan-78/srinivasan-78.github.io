/* The signature (PROMPT.md §13): one continuous stroke, because DrawSVG
   draws a path, not filled letter outlines.

   PLACEHOLDER. The brief asks for the public-domain Hershey Script glyphs
   joined into one stroke; that glyph data is not in this repo and nothing
   is downloaded on the Part A laptop. This draws script-like loops, one per
   letter, in the same single-path shape. Part B replaces signaturePath()
   with the Hershey version; nothing else changes.

   Three variants; Srinivasan picks one at Checkpoint 1. Until then the
   site uses "srinivasan", the brief's default. */

export const SIGNATURE_VARIANTS = { srini: "Srini", srinivasan: "Srinivasan", full: "Srinivasan Vijayaraghavan" } as const;
export type SignatureVariant = keyof typeof SIGNATURE_VARIANTS;
export const SIGNATURE_VIEW = { w: 800, h: 180 } as const;

/* One continuous stroke: a lead-in, then a loop per letter with a height
   that varies by character, then a closing flourish. */
export function signaturePath(text: string): { d: string; width: number } {
  const letters = text.replace(/\s+/g, " ");
  const step = 800 / (letters.length + 2);
  let x = step;
  let d = `M${x.toFixed(1)} 120`;
  for (const ch of letters) {
    if (ch === " ") {
      d += ` q${(step / 2).toFixed(1)} 16 ${step.toFixed(1)} 0`;
    } else {
      const code = ch.charCodeAt(0);
      const tall = ch === ch.toUpperCase() ? 84 : 28 + (code % 5) * 9;
      const lean = step * 0.45;
      d += ` c${(lean * 0.6).toFixed(1)} ${-tall} ${(lean * 1.6).toFixed(1)} ${-tall} ${lean.toFixed(1)} ${(-tall * 0.35).toFixed(1)}`;
      d += ` s${(-lean * 0.2).toFixed(1)} ${(tall * 0.5).toFixed(1)} ${(step - lean).toFixed(1)} ${(tall * 0.35).toFixed(1)}`;
    }
    x += step;
  }
  d += ` q${step.toFixed(1)} 22 ${(-(x - step) * 0.55).toFixed(1)} 30`;
  return { d, width: 800 };
}
