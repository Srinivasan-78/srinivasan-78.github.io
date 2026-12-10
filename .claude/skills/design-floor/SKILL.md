---
name: design-floor
description: Use before and while building or restyling any web page, section or component, to set a real design direction and keep the output from looking templated or AI-made. Covers direction, colour, type, layout, copy, icons, imagery and mobile basics.
---

# Design floor

The project layer for design. It condenses the rules of the original skills in this folder (sources at the end; see `VENDORED.md`) and records this site's decisions. The originals sit beside it, verbatim, for full detail. Where they disagree, this file wins. Use `motion-craft` for anything that moves and `polish-review` before every checkpoint.

**The brief wins.** If the project has a brief (`PROMPT.md`, `DESIGN.md`, a style guide), its decisions on fonts, colours, layout, copy and structure override every rule below except the ones marked **ban**. Never steer a clear brief towards your own taste.

## 1. Before building: write the direction

Write these five lines into the build notes (`BUILD_STATE.md` or the PR) before any UI code. If the brief already answers one, copy its answer.

- **Product:** what it is and who it's for, in one sentence.
- **Character:** two or three concrete words, like "precise, fast, a little dry". "Clean", "modern", "sleek", "minimal" and "premium" are not allowed, because they describe every template.
- **World:** the setting or material this product lives in (a race garage, a ledger, a lab bench). The neutral tint and the accent hue are taken from it.
- **Mode:** what success looks like for the visitor on this surface:
  - Persuade (landing, marketing): earn attention and one action.
  - Operate (app, dashboard, tool): scanability and familiar patterns beat expression.
  - Read (docs, articles): structure for comprehension.
  - Experience (portfolio, showcase): the work leads from the first screen and the interface recedes.
- **Signature:** one detail only this product would have, used consistently.

Then test the direction:
- It must rule out at least one thing you would otherwise have done. If it rules out nothing, rewrite it.
- It must survive every state (empty, loading, in use, done), not only the first frame.
- Ask: could an unrelated product use this page unchanged? If yes, it isn't specific yet.

## 2. Subtract first

Before adding anything, remove:
- dividers that spacing can replace
- subtitles that repeat the title
- containers inside containers (a card in a card is always wrong)
- two mechanisms for one job (a progress bar and a step counter; an icon and a label that say the same thing)
- controls the current moment doesn't need

## 3. Colour

- One neutral ramp, tinted towards the world, with three text roles (primary, secondary, muted). Muted text is tinted, never plain grey.
- **One accent**, covering a few percent of any screen, used in the chrome and for the primary action. Derive its hue from the world.
- **Ban:** gradient text; coloured glows or zero-offset coloured halo shadows; neon borders; blobs behind content; decorative glass or blur.
- **Ban:** violet or lavender as an unchosen accent. Cream paper with muted earth tones is today's default too; use it only if the world demands it.
- Success, warning and error colours come from the palette, or are moved towards it, never a framework's stock green and red. Their real-world meaning stays (an error is still red-ish).
- Dark surfaces: depth comes from lighter raised surfaces and softer text, never pure black with neon. Shadows stay dark, with an offset and a soft blur.
- Light or dark comes from where and when the page is used, not from the category.
- Contrast: body text and labels ≥ 4.5:1, large text and icons ≥ 3:1, measured over the real background.

## 4. Type

- At most two families: one for interface and body text, plus at most one display face used for one distinct job. Self-host both. The closest installed system font is a failure, not a fallback.
- Body weight 400–500 (a variable face may drop about 20 units on dark backgrounds to offset glow), with 600 for rare emphasis. Hierarchy comes from size and colour. Weights 800–900 only on a display face chosen for its character, on display lines.
- Sentence case for headings and buttons, unless the borrowed real-world object is uppercase (a race-car livery, a boarding pass, a stamped tag).
- At most 5 sizes on a screen, on fluid tokens. Display text stays at or under about 6rem, except one or two deliberate lockups per page (a hero name, a section title set as the moment).
- Measure 45–75ch for body. Leading 1.4–1.6 for body, about 1.1 for display.
- Tracking: uppercase +0.08em; none below 28 px; −0.01em at 28–47 px; about −0.02em from 48 px; never below −0.04em.
- `text-wrap: balance` on headings, `pretty` on body. Real punctuation (’ “ ” …). `tabular-nums` on any number that changes or sits in a column.
- **Ban:** em dashes (—) in visible copy; use a full stop, comma, colon or parentheses. En dashes in ranges are fine.
- **Ban:** monospace as a "technical" costume. Use it only for code, data or measurements.

## 5. Layout and spacing

- Everything on a 4 px grid (8 px steps for section rhythm). Replace one-off values.
- Repeated items share their measurements: a set of rows has one height, one gap and one padding.
- Spacing does the grouping: tighter within a group, wider between groups, and more room above a heading than under it.
- Two or three dominant vertical lines per screen. Equal left and right content edges, and no sideways scroll at 320 px.
- Defaults to avoid unless the brief earns them: everything stacked and centred; three equal cards; bento grids; same-size icon + heading + text cards as the page structure; a picture panel beside a form.
- Size by importance: the important thing gets the most room and may break symmetry.
- One primary action per screen and at most one secondary.
- Section numbers (01 / 02) only when the sequence itself is information.
- Eyebrows (a small label above a heading): at most one per three sections. The heading should carry itself.
- Check the widest viewport too: a dead band of empty space with no job gets filled with the world or recomposed.

## 6. Shape and depth

- Pick one family of radii. For nested corners, subtract the padding from the outer radius to get the inner one (minimum 4 px).
- Control shape follows the character: exact and technical gets 2–6 px; soft and human gets larger radii or pills. Justify the choice in one sentence.
- Give each surface a single way of showing depth. Stacking a border, a shadow, a ring and a gradient on one element means no decision was made.
- **Ban:** a one-sided border bar on a rounded box. Use a full border, a tint or a leading label.
- **Ban:** hard zero-blur offset shadows outside a genuinely neo-brutalist world.
- No dotted lines unless the object really is perforated.
- Transparent hairline rings (`box-shadow: 0 0 0 1px` at low alpha) adapt to any surface better than solid borders.

## 7. Copy

- Could a competitor paste the headline unchanged? Then rewrite it with this product's own nouns.
- Controls name their action (verb + object). Errors say what failed and what to do next. Confirmations are calm and specific.
- No exclamation marks, greeting headlines, hype words or trailing full stops on buttons and labels.
- Banned words: delve, leverage, seamless, robust, supercharge, revolutionize, cutting-edge, effortless, unlock, elevate, world-class, "take it to the next level", "harness the power".
- Read every line in place. Cut it if it restates a number or word already visible nearby.
- **Ban:** invented facts. No made-up stats, customers, reviews, testimonials or logos. A missing fact gets a visible placeholder (e.g. `TODO(owner)`), never a plausible invention.
- Mock content (only in demos) is specific and real-sounding: never Acme, John Doe, Sarah or round numbers.

## 8. Icons and imagery

- One icon set, one stroke width, one size scale, in a text-role colour. **Ban:** emoji or unicode glyphs standing in for icons.
- An icon must read at 20–24 px without its animation.
- Third-party logos, when the brief allows them at all, keep their real colours and are never redrawn as look-alikes.
- Real photographs and real product UI beat illustrations and renders. Low-poly "clay diorama" scenes are not a default world.
- **Ban:** text baked into images. Use real markup.
- **Ban:** geometric masks (a circle or polygon) used to fake a photographic subject's outline. Cut a real matte instead. Deliberate reveal shapes, like a circle that follows the cursor, are a different thing and allowed.
- Every image has a fixed aspect ratio or dimensions (no layout shift) and useful alt text.

## 9. Mobile basics (owner's standing rules; apply on every site)

- Every `input`, `select` and `textarea` computes ≥ 16 px, so iOS doesn't zoom on focus.
- `-webkit-tap-highlight-color: transparent`, and every link and button gets its own `:active` state.
- Every `:hover` style sits inside `@media (hover: hover) and (pointer: fine)`.
- `touch-action: manipulation` on buttons and button-like controls.
- Popups, drawers and sheets: `overscroll-behavior: contain`.
- Email fields: `type="email"` (plus `autocomplete="email"`).
- Number fields: `inputmode="numeric"`. Verification codes: `autocomplete="one-time-code"`. Chat inputs: `enterkeyhint="send"`.
- Swipe carousels snap card by card: the track gets `scroll-snap-type: x mandatory`, and each card gets `scroll-snap-align: start`.
- Touch targets ≥ 44×44 px with ≥ 8 px between neighbours. One column at 390 px.

## 10. Browser surfaces people forget

Theme these from the palette, because untouched defaults are the quickest sign a page was assembled, not built: text selection, caret colour, focus rings (2 px, ≥ 3:1 against the surface), scrollbars where custom ones fit, link underline offset, and numerals in tables.

## Sources

Condensed from these skills, whose full originals are in this folder (see `VENDORED.md`):
- Impeccable by Paul Bakaus (`pbakaus/impeccable`, Apache-2.0): craft floor, refuse list, modes.
- Taste Skill by Leonxlnx (`Leonxlnx/taste-skill`, MIT): copy and imagery rules compatible with custom builds. Its kit, checker and "no carousel / no scroll-linked motion" rules are deliberately not included.
- `charles-unslop` and `charles-polish` by Charles Liu (`LemonFace0309/charles-skills`, MIT): direction, subtraction and the passes; the tracking values and details table.
- Emil Kowalski's `mobile-native` (`emilkowalski/skills`, MIT): the mobile basics alongside the owner's rules.
- `landing-page-design` by Elaya (`elayadesign/ai-design-skills`, MIT): states, content realism, banned filler. Its gradient hero headings are deliberately not included.
- `scroll-craft` by Nate Herk (`nateherkai/scroll-craft`, MIT): hard rules on eyebrows, counters and em dashes.
- The owner's own mobile rules (section 9).
