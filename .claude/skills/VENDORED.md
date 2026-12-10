# Skills in this folder

This folder holds two kinds of skill:

1. **34 original skills, copied byte for byte** from their public repositories (checked with `diff -r` against the upstream folders). Each one has the upstream licence added beside it as `LICENSE.upstream` (plus `NOTICE.upstream.md` for Impeccable, as Apache-2.0 requires). Nothing inside them was edited.
2. **4 project skills** written for this site: `design-floor`, `motion-craft`, `diagram-craft` and `polish-review`. They hold this site's decisions and how the originals' conflicts are settled. Where a project skill and an original disagree, the project skill wins, and `PROMPT.md` wins over both.

The originals are for local use only. They are git-ignored (see `PROMPT.md` Phase −1) and never published with the site.

## Original skills included (verbatim)

| Folder | Source repo @ commit | Licence | What it's for here |
|---|---|---|---|
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-react`, `gsap-performance`, `gsap-frameworks` | `greensock/gsap-skills` @ `aed9cfd` | MIT | Correct GSAP API use. `gsap-frameworks` covers Vue and Svelte and isn't needed for this React site, but is kept so the set is complete. |
| `animate`, `review-animations`, `choreograph`, `gestures`, `animation-performance`, `mobile-native`, `emil-design-eng`, `apple-design`, `animation-vocabulary`, `improve-animations`, `remove-animations`, `find-animation-opportunities`, `break-ui`, `learn-taste`, `prototype`, `pick-ui-library`, `ask-emil` | `emilkowalski/skills` @ `cdc447a` | MIT | Motion decisions and review, gestures (the phone drawer), mobile polish, worst-case data testing, and turning checkpoint corrections into rules. |
| `impeccable` (with its `reference/` and `scripts/`) | `pbakaus/impeccable` @ `d0a9235` | Apache-2.0 | Audit, critique and polish commands, plus its design detector (needs Node). |
| `design-taste-frontend` (with its kit: `assets/`, `scripts/`, `references/`, `library/`) | `Leonxlnx/taste-skill` @ `952435f` | MIT | Reference reading only on this site (see conflicts). |
| `charles-unslop`, `charles-polish`, `charles-unreasonable-craft` | `LemonFace0309/charles-skills` @ `a9c3460` | MIT | Direction and subtraction, the details table and frame-by-frame motion checks, and the award-level bar. |
| `landing-page-design` | `elayadesign/ai-design-skills` @ `456d9e0` | MIT | Visual-system rules, states and content realism. |
| `scroll-craft` | `nateherkai/scroll-craft` @ `75d81f7` | MIT | Scroll-page process: feeling curve, one peak, device variety, scroll verification. |
| `ui-ux-pro-max` (with `data/` and `scripts/`) | `nextlevelbuilder/ui-ux-pro-max-skill` @ `b9f48bb` | MIT | UX guidelines search and the pre-delivery checklist (needs Python 3). |
| `diagram-design` (with `references/`, `assets/` and `scripts/`) | `cathrynlavery/diagram-design` @ `8007a1d` | MIT | Every diagram on the site (needs Python 3 for its checks). |

## Not included, and why

| What | Why |
|---|---|
| Emil's `write-swift`, `animate-expo` and `ask-sonner` | They cover Swift, React Native/Expo and the Sonner toast library. This site uses none of them, and has no toasts. |
| Charles Liu's other 17 skills (`charles-ux-animation`, `charles-design-laws`, `charles-design-tips`, `charles-color-analysis`, `charles-app-audit`, the video, poster, store-screenshot, explainer and Mac clean-up skills) | Only the three design skills were chosen. The motion, laws and tips skills mostly repeat Emil's skills and `PROMPT.md` §7 and §14. The rest are for video, print, app stores or a Mac. Easy to add if wanted. |
| `interface-craft` (Josh Puckett), which `charles-unreasonable-craft` says to load first | It isn't in Charles Liu's repo, and no canonical public copy was found. Skip that step; the rest of the skill works without it. |
| `figma-designer` (same repo as `landing-page-design`) | This build doesn't use Figma. |
| UI UX Pro Max's other skills (`design-system`, `ui-styling`, `brand`, `banner-design`, `design`, `slides`) | They build shadcn/ui interfaces, logos, banners and slide decks, none of which this site needs. Its main skill, `ui-ux-pro-max`, is included. |
| Archify (`tt-a1i/archify`) | Its interactive HTML diagrams bring their own theme and runtime, which would clash with §7 and the JS budget. `diagram-design` covers the site's diagrams. |
| PPT Master (`hugohe3/ppt-master`) | It builds PowerPoint decks; this project has none. |

## Known conflicts and how this site settles them

| Original says | This site does | Why |
|---|---|---|
| `design-taste-frontend`: no carousels, no tilt, no scroll-linked motion except one moment, no captions on images; a finish gate (Stop hook) enforces it | Don't invoke it to build or check this site, and never run its gate (`scripts/gate.mjs`). Reading its `references/` for ideas is fine. | Its rules target company websites. The F1 brief is scroll-driven, with a carousel, tilted helmet cards and image captions. |
| `scroll-craft`: run its engine (`scrollcraft.js`), workspace and fingerprint registry | Use its process, design floor, refuse list and verification ideas only. | One scroll system: GSAP ScrollTrigger + Lenis. |
| `scroll-craft`: no autoplaying audio | The loader beeps try to autoplay (owner's decision), with mute remembered. | Decided in `PROMPT.md` §9. |
| `impeccable`: no eyebrows above headings; `animate` command | Three eyebrows are allowed (hero, "Latest ship", track captions). `animate` isn't used; Emil's skills and `motion-craft` own motion. | `PROMPT.md` §4 settled conflicts. |
| `impeccable` `init`/`document`: write `PRODUCT.md`/`DESIGN.md` from interviews | Answer from `PROMPT.md` §3 and §7; never invent. | Facts and design are decided. |
| `diagram-design`: its own default fonts and palette, plus a first-run style-guide gate | Onboard it to the site's tokens: Mona Sans, graphite/off-white, blue accent on ≤ 2 elements. | One design system. |
| `ui-ux-pro-max`: style, palette and font search results | Don't let them override §7. Use the UX guidelines and checklist. | Direction is decided. |
| `landing-page-design`: gradient hero heading text, one-offer page structure | No gradient text; a multi-page portfolio. | `PROMPT.md` §7 tell 9. |
| Charles Liu / Impeccable: sentence case, body weight ≥ 400 | Uppercase F1 lockups are allowed, and body is 380 on dark sections. | Borrowed real-world object; optical compensation on dark. |

## Runtime needs of the originals

- **Node 22:** `impeccable` scripts, `design-taste-frontend` scripts, `charles-polish` frame tools.
- **Python 3:** `ui-ux-pro-max` search, `diagram-design` checks (`self_check.py`, `verify_geometry.py`).
- **Playwright Chromium:** frame capture and screenshots.
- **ffmpeg** (optional): contact sheets from recordings.
