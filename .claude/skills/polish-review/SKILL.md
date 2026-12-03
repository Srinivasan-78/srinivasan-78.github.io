---
name: polish-review
description: Use at every checkpoint and before shipping any web page or feature, to audit it (accessibility, performance, responsive, theming, integrity), critique the design, run the polish pass and the final zero-mistakes pass. Also use when asked to review, audit, critique or polish a UI.
---

# Polish and review

The project layer for review. It condenses the original skills in this folder (Impeccable, `charles-polish`, `charles-unreasonable-craft`, `ui-ux-pro-max`, Emil's `break-ui` and `learn-taste`; see `VENDORED.md`). Run the originals' commands for depth: `/impeccable audit`, `/impeccable critique`, `/impeccable polish`, and `break-ui` for worst-case data. Where they disagree, this file wins. It assumes `design-floor` and `motion-craft` were used while building.

**The bar:** work that could take Site of the Day on awwwards.com, and holds that level at every screen size. Settling for "fine" is the failure this skill exists to catch. **The brief wins** on direction. This skill checks execution, and never smuggles in a redesign. If the concept itself is wrong, say so and stop.

## 0. Evidence first

Judge the rendered result, never the code alone.
- Screenshot every page and state at 390, 768, 1024, 1440 and 1920 px (plus 320 and 360 for overflow), in light and reduced-motion variants where they exist.
- Capture motion frame by frame (see `motion-craft` §6) and scroll pages in 25%-of-viewport steps.
- Measure, don't eyeball: read computed sizes, gaps and contrast from the render.
- Use a fresh critic for the critique (a separate subagent that hasn't seen the work being made). The builder is the least objective reviewer there is.

## 1. Audit: score 0–4 on each dimension

| # | Dimension | Look for |
|---|---|---|
| 1 | Accessibility | contrast (body ≥ 4.5:1, large ≥ 3:1); a useful reduced-motion variant, not a global 0 ms kill; names, roles and states; keyboard order, focus rings, no traps; heading order; landmarks; alt text; form labels and errors |
| 2 | Performance | layout thrash; animating layout properties; unbounded blur, filter or shadow; `will-change` left on; unoptimised or non-lazy images; unused imports and dependencies; extra re-renders; frame drops |
| 3 | Theming | hard-coded colours or values outside tokens; mixed token types; values that don't update when a section or theme switches |
| 4 | Responsive | fixed widths; touch targets < 44 px; gestures that swallow page scroll; sideways overflow; text-zoom breakage; missing breakpoints; the owner's mobile rules (`design-floor` §9) |
| 5 | Integrity | repeated shortcuts; drift from the design system; decorative or misleading content; structure an unrelated product could use unchanged; duplicate content on one page |

Total out of 20: 18–20 excellent, 14–17 good, 10–13 acceptable, 6–9 poor, 0–5 critical.

Tag every finding:
- **P0** blocks a task
- **P1** major, or a WCAG AA failure (fix before release)
- **P2** minor, with a workaround
- **P3** polish

Each finding gives its location (file and line, or page and section), its impact, the standard it breaks, and a concrete fix. Keep deterministic findings (from scripts) separate from visual judgment, and call out false positives.

## 2. Critique: design quality

- **Specificity verdict first:** is the composition, interaction and visual language grounded in this product? Pass or fail, with evidence.
- **Hierarchy and cognitive load:** one job per section; the primary action obvious; nothing that costs attention without helping.
- **Emotional journey:** one peak, a quieter stretch before it, an ending that resolves (peak-end rule).
- **Heuristics:** score Nielsen's 10 from 0 to 4. The usual weak spots: visibility of status, consistency, error prevention and recovery, recognition over recall, and minimalism.
- **Personas:** walk the page as 2–3 relevant visitors (e.g. a recruiter with 10 seconds on a phone; an engineer checking depth; a keyboard or screen-reader user) and list each one's red flags.
- **Output:** what's working (be specific); priority issues (what, why it matters, the fix); minor observations; questions for the owner.

## 3. Polish pass (refinement only; preserve the incumbent design)

1. **Establish the system:** read the tokens and shared components. Classify each drift before fixing it:
   - a missing token
   - a one-off where a shared component exists
   - a conceptual mismatch with neighbouring areas
   - a local defect
   Fix it at the narrowest correct level.
2. **Triage in this order:**
   1. broken tasks, data loss, misleading state, inaccessible paths
   2. missing states (loading, empty, error, success, disabled)
   3. flow, hierarchy, responsive and system drift
   4. visual and motion inconsistencies
   5. code and asset clean-up

   Don't perfect one corner while the rest sits below the bar.
3. **Details table** (absence is what people notice; do the first four first, because they're felt):

| Check | Rule |
|---|---|
| Forms | 16 px inputs, visible labels, `autocomplete`, Enter submits, errors under their field and keep what was typed |
| Hit area | ≥ 44×44 px on touch (via a pseudo-element if needed), never overlapping; whole surfaces as targets where sensible |
| Contrast | as in the audit, measured over the real background; nothing people must read under 12 px |
| Layout shift | fixed size or `aspect-ratio` for images, skeletons and async content; space reserved for messages |
| Field vs button | inputs and idle buttons use different fills, with the input the lightest, so it's obvious where to type |
| Numbers | `tabular-nums` on anything that changes or aligns |
| Weight | hover and selected states change colour, not `font-weight` (weight changes reflow text); if a state must be bold, reserve its width |
| Typography | real punctuation; balanced headings; 45–75ch; consistent leading and tracking |
| Alignment | 2–3 dominant vertical lines; optical fixes (an icon-side padding 2–3 px tighter; play triangles nudged towards the point) |
| Radius | one family; inner = outer − padding |
| Stacking | a fixed z-index scale or `isolation: isolate`, never `9999` |
| Decoration | `pointer-events: none` and `user-select: none` on decorative layers |
| First paint | resolve state before render (no default-then-correct flash) |
| Press | `scale(0.96–0.97)`, never below 0.95 |
| Focus | always visible: 2 px, ≥ 3:1 against both the surface and the unfocused state |
| Style | a single icon family, a single material language and a single warm-or-cool neutral |
| Back gesture | menus, drawers, sheets and dialogs push one history entry, so browser/OS back (incl. Android predictive back) closes them instead of leaving the page |
| Sheets on phones | bottom sheets have a drag handle and swipe-to-dismiss (distance or velocity threshold), and never start a drag from scrolled content |
| Hover menus | a menu or card opened on hover keeps a safe triangle (pointer → target corners), so diagonal travel doesn't switch to a neighbour |
| Safe areas | `viewport-fit=cover` plus `env(safe-area-inset-*)` on anything fixed to an edge |
| Headlines | `text-wrap: balance` on headings, `pretty` on body; no single-word last lines |
| Loading | skeletons shaped like the final layout, tiny blurred image placeholders, stale-while-revalidate for non-hashed assets; never a fake spinner |
| Moving content | anything that moves on its own for more than 5 s next to other content (marquees, carousels) can be paused, and stops on focus and under reduced motion (WCAG 2.2.2) |
| Focus visibility | sticky headers and overlays never cover the focused element (`scroll-padding-top` the header's height; WCAG 2.4.11) |
| Zoom and reflow | usable at 200% zoom and 320 px width with no sideways scroll outside deliberate scrollers (WCAG 1.4.4, 1.4.10) |
| Gesture alternatives | every swipe or drag (sheets, carousels, press-and-hold) also works by button or keyboard |
| Form errors | after a failed submit, focus moves to the first invalid field (or a linked error summary on long forms) |

4. **Climb:** score the screen, write down its single weakest point, and fix it with one change you can name and justify. Keep going until two consecutive rounds leave the score unchanged. Undo your own earlier decisions when they stop holding up; restraint counts as a step.
5. Make success the peak: the end of a flow is what people remember. Push the concept into it rather than swapping a label.
6. **Clean the diff:** debug output, dead code, unused imports and styles, duplication created by the polish, and temporary files.

## 4. Final pass: zero mistakes

Assume a mistake is hiding and hunt for it:
- a clean console (no errors or warnings), no failed network requests or dead links, every asset present and optimised, and no layout shift or unstyled flash
- no typos, inconsistent capitalisation, widows, orphans or leftover placeholders other than the documented `TODO(owner)` items
- nothing invented and presented as real (stats, quotes, logos, reviews)
- correct titles, meta descriptions, favicon, social preview images and structured data
- accessibility basics: contrast, focus, alt text, reduced motion, a keyboard walk-through
- smooth: 60 fps motion and fast first paint, checked in a performance trace, not assumed
- every page, every state and every animation at every width, not just the main page at your own viewport

## 5. Red flags that you're settling

| Thought | Answer |
|---|---|
| "Looks good enough." | Good enough is slop. |
| "It's the standard pattern." | Standard is what everyone ships. Look past it. |
| "The animation works." | Did you check it frame by frame? Which principle does it use? |
| "It looks right to me." | Measure it. 1–2 px errors are what people notice. |
| "I checked the main page." | Every page, state, animation and width. |
| "I'll score it myself." | Use a fresh critic. |
| "More copy will explain it." | If it needs explaining, fix the design and cut the text. |
| "This custom value looks better than the token." | Change the system, not one place. |

## 6. Report format

1. The audit table (scores and total) and the integrity verdict.
2. Findings by severity, P0 → P3.
3. The critique summary and specificity verdict.
4. What was fixed in this pass (before/after screenshots for anything visual).
5. What's left and why, including justified exceptions, each recorded in the build notes.

## Sources

Condensed from these skills, whose full originals are in this folder (see `VENDORED.md`): Their scripts (Impeccable's detector and screenshot tool, Charles Liu's frame and edge tools, Taste Skill's finish gate) are not included; the project's own audit scripts take their place.
- Impeccable by Paul Bakaus (`pbakaus/impeccable`, Apache-2.0): audit, critique, polish.
- `charles-polish` and `charles-unreasonable-craft` by Charles Liu (`LemonFace0309/charles-skills`, MIT): the details table, the climb, the final pass, red flags.
- Taste Skill by Leonxlnx (`Leonxlnx/taste-skill`, MIT): breakpoints and the "every visual renders" check.
- UI UX Pro Max by Next Level Builder (`nextlevelbuilder/ui-ux-pro-max-skill`, MIT): its pre-delivery checklist (moving content, focus visibility, zoom, gesture alternatives, form-error focus). Its style and palette database is not included.
- `scroll-craft` by Nate Herk (`nateherkai/scroll-craft`, MIT): scroll verification.
