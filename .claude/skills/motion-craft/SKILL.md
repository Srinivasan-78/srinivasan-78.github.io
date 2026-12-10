---
name: motion-craft
description: Use whenever you build, change or review anything that moves on a web page (transitions, hovers, page and scroll animation, GSAP/ScrollTrigger, 3D camera moves, carousels, gestures), to decide whether it should animate and how, and to review motion code before it ships.
---

# Motion craft

The project layer for motion: building it and reviewing it. It condenses the original skills in this folder (Emil Kowalski's, GSAP's, `charles-polish`, `scroll-craft`; see `VENDORED.md`) and records this site's decisions. Open the originals for full detail, e.g. `choreograph` for group motion, `gestures` for the phone drawer and `gsap-plugins` for SplitText, DrawSVG and Flip. Where they disagree, this file wins. Static design rules live in `design-floor`; the final pass lives in `polish-review`.

**The brief wins.** Use the project's own easing, duration and library tokens when it has them (e.g. `PROMPT.md` §7). Extend them; never fork a parallel set. The defaults below apply only where the project has none.

## 1. Build sequence (in this order; steps 1–2 can end with no code, and that's a success)

### Step 1: should it animate at all?

| How often it's seen | Decision |
|---|---|
| 100+ times a day, or triggered from the keyboard | No animation. Speed beats smoothness. |
| Tens of times a day (hover, list navigation) | Barely perceptible, or nothing |
| Occasionally (menu, drawer, modal, toast) | Standard, under 300 ms |
| Rarely or once (loader, reveal, success, onboarding) | May be choreographed, up to about 2.5 s |

### Step 2: name its purpose in one word

Feedback · spatial consistency (where it came from or went) · state change · preventing a jarring jump · explanation · delight (rare moments only).

If you can't name it, don't build it. Data people are reading or acting on doesn't move for style.

### Step 3: cheapest tool that works

1. CSS transition: hover, press, colour, class or attribute toggles.
2. CSS `@starting-style`: entry on mount with no JS state.
3. CSS keyframes: fixed sequences that have to stay smooth even while the main thread is busy, because compositor-run `transform`/`opacity` keyframes don't wait for scripts.
4. WAAPI (`element.animate()`): programmatic control without a library.
5. The project's library (GSAP here): timelines, scroll-linked motion, SplitText, DrawSVG, Flip, motion paths, inertia.

Don't add a second motion library. If the project bans one (e.g. `motion` or `framer-motion`), get springy or velocity-carrying behaviour from GSAP instead: `InertiaPlugin` for throws, `quickTo` for followers, `CustomEase` for curves.

### Step 4: properties

- Animate `transform` and `opacity`. `clip-path`, `filter: blur()` and masks are allowed when they stay smooth. Height is tolerated only for a measured accordion.
- **Never** animate `width`, `height`, `top`, `left`, `margin` or `padding` for movement. **Never** use `transition: all`.
- **Never** start from `scale(0)`. Start from `scale(0.95–0.97)` plus `opacity: 0`. Larger panels may start from `scale(0.95)` or an 8–16 px translate.
- Popovers, dropdowns and tooltips scale from their trigger (`transform-origin`); modals stay centred.
- Don't drive many children's transforms from a CSS variable on the parent (a style-recalc storm). Set the transform on each element.
- `will-change` only on elements that are about to animate; remove it afterwards.

### Step 5: curve and duration

| Situation | Curve |
|---|---|
| Entering or leaving | strong ease-out |
| Already on screen, moving or resizing | ease-in-out |
| Hover or colour change | ease, about 150 ms |
| Constant (marquee, progress, scrubbed scroll) | linear / `ease: "none"` |
| Follows a finger, or can be interrupted | a velocity-carrying motion with no bounce (bounce 0.1–0.3 only for playful, physical things) |

- **Never `ease-in` on UI**: the slow start reads as lag. The one exception is an exit that should accelerate away, like a launch.
- Built-in CSS keywords are too weak for deliberate motion. Default custom curves, if the project has none:
  - ease-out: `cubic-bezier(0.23, 1, 0.32, 1)`
  - ease-in-out: `cubic-bezier(0.77, 0, 0.175, 1)`
  - drawer: `cubic-bezier(0.32, 0.72, 0, 1)`
- Don't hand-invent curves. Take them from the project tokens, the defaults above, or easing.dev.

| Element | Duration |
|---|---|
| Press feedback | 100–160 ms |
| Hover, colour | 100–150 ms |
| Tooltip, small popover | 125–200 ms |
| Dropdown, select | 150–250 ms |
| Modal, drawer, sheet, toast | 200–500 ms |
| Page transition | 300–400 ms |
| Cinematic or first-time moments | 600–900 ms, longer only for a loader or one choreographed peak |

UI stays under 300 ms. Anything longer on a UI element needs a stated reason.

### Step 6: interruption and exit

- Anything that can fire twice in a second (toggles, toasts, hovers, menus) uses transitions or reversible timelines that retarget from the current state (GSAP `overwrite: "auto"`), never keyframes that restart from zero.
- Never lock input during motion. A reversal aims at the current target and has no long tail.
- Exit the way it entered.
- Asymmetric timing: deliberate phases are slower (a hold-to-confirm, opening a menu at 300 ms); system responses snap (release at 200 ms, closing at 200 ms).

### Step 7: reduced motion and hover gating ship with the animation, not later

- `prefers-reduced-motion`: fewer and gentler, not zero. Keep opacity and colour changes that explain state, and drop movement, scrubbing, parallax and smooth scrolling. Nothing may stay hidden.
- Hover motion only inside `@media (hover: hover) and (pointer: fine)`. Touch gets tap or press-and-hold equivalents.
- Every input path (pointer, keyboard, slow gesture, reduced motion) ends in the same final state.

## 2. Choreography

- **One authored moment per page or section**, not scattered effects. Never the same fade-up on every section. **Ban:** cards that fade in on scroll as the default.
- Stagger groups by 30–80 ms. Only one thing moves for attention at a time.
- Use Disney's principles where they map to something real:
  - anticipation: a small counter-move before a big move
  - arcs: travel on curves, never straight lerps
  - follow-through and overlapping action: parts arrive at different times
  - secondary action: a small detail backs up the main one
  - slow in / slow out
  - squash and stretch only on physical metaphors, never on text or cards
- The eye always has a target. A dead stretch between two beats gets cut or given a destination.
- Numbers roll per digit, in fixed `tabular-nums` cells that never clip. Render the true value in the HTML first and animate only after mount.
- Crossfades between two images or states get a brief blur (about 2 px) at the midpoint, so they read as one change rather than a double exposure.
- No looping idle animation on UI. Anything that keeps moving for more than 5 s gets a pause control.

## 3. Scroll-driven pages

- **Write the feeling curve before choosing devices:** one line per section with the emotion and what on screen causes it. Two neighbouring sections with the same feeling means one is filler.
- One peak: it gets the most scroll room, the asset budget and a quieter section before it. The ending resolves; it doesn't fade into a footer.
- Vary the device: pin, scrub, reveal/wipe, horizontal pan, pointer response, kinetic type. Use at least four different kinds on a long page, and never the same one twice in a row.
- **Ban:**
  - "scroll down" cues, bouncing arrows or mouse icons
  - `01 / 06` counters, unless the sequence is information
  - one unbroken camera flight for the whole page
  - text parallax and scroll-jacking that fights the user
- One scroll system per page (e.g. ScrollTrigger + Lenis). Never two engines on the same scroll.

## 4. GSAP rules (React / Next.js)

- Use `useGSAP()` from `@gsap/react` with a `scope` ref, so selectors stay inside the component and everything reverts on unmount. Wrap callbacks in `contextSafe`.
- Without `useGSAP`, use `gsap.context()` in `useEffect` and return `ctx.revert()`.
- GSAP and ScrollTrigger run on the client only; never during server rendering or static export.
- `gsap.registerPlugin()` once. Create ScrollTriggers in page order (top to bottom), or set `refreshPriority`.
- Use either `scrub` or `toggleActions` on a trigger, never both. Fake horizontal scroll uses `ease: "none"` and `containerAnimation` for anything triggered inside it.
- Call `ScrollTrigger.refresh()` after fonts, images or layout change it, debounced; not on every resize (that's automatic).
- `gsap.matchMedia()` handles reduced motion and breakpoints, and reverts automatically.
- `pin` only what's needed. `quickTo` for cursor followers. `stagger` instead of many delayed tweens. Kill or pause off-screen animations.

## 5. Reviewing motion (default to flagging; approval is earned)

Check every animation in the change against these, citing `file:line`:
1. Has a named purpose.
2. Suits how often it's seen.
3. Strong ease-out or ease-in-out, with no `ease-in` on UI.
4. UI under 300 ms unless justified.
5. Correct origin, and no `scale(0)`.
6. Interruptible where it can be re-triggered.
7. GPU properties only.
8. Reduced motion and hover gating present.
9. Asymmetric timing on press, hold and open/close.
10. Matches the product's character, the other motion and the brief's tokens.

**Output:**
- A table of Before | After | Why, one row per finding.
- Findings grouped by impact: feel-breaking → should be deleted → performance → interruption/timing → origin and cohesion → accessibility.
- A decision: **Block** (any feel-breaking issue, `scale(0)` or `ease-in` on UI, motion on a keyboard or high-frequency action, or an easy GPU fix left undone) or **Approve**.

When fixing, prefer the earliest of: delete → reduce → fix the curve → fix the origin → make it interruptible → move it to the GPU → asymmetric timing → polish (blur, stagger) → accessibility.

## 6. Verify by looking, not by reading code

- Capture interactions frame by frame (Playwright on a virtual clock at 60 fps) into a contact sheet. Plot the change per frame: a red spike between still frames is a pop or flash; a long flat stretch is dead time.
- Play anything that depends on feel at 2–5× its duration, or step it in the DevTools Animations panel.
- Scroll pages at small steps (25% of the viewport) and check for dead scroll, text that never reaches full opacity, and contrast against the composited pixels.
- A green headless run doesn't cover a real phone. Check touch, autoplay and video decoding on a device.

## Sources

Condensed from these skills, whose full originals are in this folder (see `VENDORED.md`):
- Emil Kowalski, `animate` and `review-animations` (`emilkowalski/skills`, MIT).
- GreenSock, `gsap-react`, `gsap-scrolltrigger` and `gsap-performance` (`greensock/gsap-skills`, MIT). For API details, look up the official GSAP docs (e.g. through Context7).
- Charles Liu, the motion section of `charles-polish` (`LemonFace0309/charles-skills`, MIT).
- Taste Skill (`Leonxlnx/taste-skill`, MIT): a pause control for anything moving more than 5 s; no fade-in on every scroll section.
- Nate Herk, `scroll-craft` (`nateherkai/scroll-craft`, MIT): feeling curve, device variety, hard rules. Its `scrollcraft.js` engine is deliberately not included.
