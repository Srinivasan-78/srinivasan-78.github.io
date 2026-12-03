---
name: diagram-craft
description: Use whenever you draw or generate a diagram for a web page or document (architecture, flow, pipeline, sequence, state, timeline, data flow), by hand or from a script, so it reads as designed, matches the site's tokens and stays accessible.
---

# Diagram craft

The project layer for diagrams drawn as SVG. It condenses `diagram-design` (in this folder, verbatim; see `VENDORED.md`) and fixes this site's choices: its own fonts and colours, not that skill's defaults. Use `diagram-design`'s type references and its `scripts/self_check.py` and `scripts/verify_geometry.py` for the detail and the checks. Where they disagree, this file wins. Colours, fonts and radii come from the project's design tokens; `design-floor` covers the page around the diagram.

**The brief wins.** If the project defines its own diagram layout (e.g. `PROMPT.md` §13 Diagrams), follow it, and use this skill for everything it leaves open.

## 1. Before drawing

- **Would a table or a sentence do the same job?** Then don't draw.
- Name the pattern first, then pick the visual type:

| What the reader needs to see | Type |
|---|---|
| Steps in order | flow (left to right, or top to bottom on phones) |
| What talks to what | architecture |
| Who calls whom, over time | sequence |
| Modes and the moves between them | state machine |
| Data from source to sink | data flow |
| Things on dates | timeline |
| A loop that returns to its start | loop (draw the return path explicitly) |

- Write one line before drawing: type, size, and what you'll leave out.

## 2. Deletion first

- Each node stands for one separate idea. If two nodes never appear apart, merge them.
- Every connector carries information. If the layout already shows the relationship, delete the line.
- A label that colour or shape already signals goes.
- Target density is about 4 out of 10: complete, but readable without a guide.

## 3. Complexity budget (per diagram)

| Limit | Max |
|---|---|
| Nodes | 9 |
| Connectors | 12 |
| Accent-coloured elements | 2 |
| Callouts | 2 |

Over budget means two diagrams: an overview plus a detail, or part 1 and part 2, shown one after the other. Never shrink the type to make it fit.

## 4. Look

- **Colour:** roles from the design tokens (background, surface, text, muted, line, accent). The accent goes on the 1–2 focal elements only, such as the headline path or the node the diagram is about. Everything else uses text and muted colours.
- **No shadows, no glows, no gradients** on nodes. Depth comes from a hairline border and a surface tint.
- **Node boxes:** small radius (6–8 px, or the project's control radius) and never pill-shaped, unless a pill is the real object.
- **Not every node is identical:** vary the treatment by role (focal, step, store, external, optional). Identical boxes erase hierarchy.
- **Type:** the project's interface face for names, at the project's small sizes. Monospace only for real technical strings (ports, commands, paths), and only if the project has a mono face; never as decoration.
- **Grid:** node positions, sizes, gaps and padding on a 4 px grid.

## 5. Connectors (any breach is a fail)

1. **Orthogonal:** right-angle elbows with an 8 px corner radius (6 px minimum), or straight lines where both ends share an x or y. No diagonals.
2. **Labels off the line:** each arrow label is short (≤ 14 characters), sits on an opaque background patch and keeps a 6–10 px gap from its stroke. Never rotated text.
3. **No overlaps:** parallel routes sit at least 12 px apart; where two lines must cross, use one small bridge.
4. **Spread attach points:** several connectors on one edge of a box each get their own point, spaced evenly and at least 12 px apart.
5. **Nothing passes behind a box** it doesn't connect to. Reroute it.
6. **Draw order:** connectors first, then label patches, then nodes, so lines sit behind boxes.
- Arrow styles: solid in the muted colour by default; the accent for the headline path; dashed (5,4) for optional, async or return paths.

## 6. The resting frame carries every fact

- The diagram must be complete with no interaction, because print, screenshots, social cards and no-JS readers only get that frame.
- Hover or tap may add emphasis or a longer caption, but never the only copy of a fact. If a step needs its full description, show it in the diagram's full view (drawer or page) as visible text.
- Optional motion: at most 8 steps, never more than 2 things moving at once. A static frame must work without JS, and reduced motion shows the final frame.

## 7. Accessible, responsive SVG

- Inline `<svg role="img" aria-labelledby="t d">` with `<title id="t">` first and a `<desc id="d">` that states what the diagram shows in one or two sentences. IDs are unique per page (prefix them with the slug).
- Decorative parts (grid dots, bridges) get `aria-hidden="true"`.
- Text is real `<text>`, not paths, so it's selectable, searchable and translatable.
- **Phones:** the SVG gets a `min-width` equal to its `viewBox` width and sits in its own `overflow-x: auto` wrapper, so a wide diagram scrolls inside its box, never the whole page. Or provide a vertical layout for narrow screens.
- Contrast: labels ≥ 4.5:1 and strokes ≥ 3:1 against the real background, in every section theme the diagram appears on.

## 8. Taste gate (run before shipping each diagram)

- [ ] Right type, and a table wouldn't do the job better.
- [ ] Remove test passed: no node, connector or label can go without losing meaning.
- [ ] Within the budget, with the accent on ≤ 2 elements.
- [ ] All six connector rules hold, and no boxes overlap. Check the rendered PNG at 1× and on a 390 px screen, not just the code.
- [ ] Resting frame complete; accessible SVG contract met; phone wrapper in place.
- [ ] Fonts and colours come only from the project's tokens.

## Sources

Condensed from this skill, whose full original is in this folder (see `VENDORED.md`):
- Diagram Design by Cathryn Lavery (`cathrynlavery/diagram-design`, MIT): deletion philosophy, complexity budget, connector rules, resting-frame rule, accessible SVG contract, taste gate. Its default fonts and palette are deliberately not used; projects bring their own tokens.
