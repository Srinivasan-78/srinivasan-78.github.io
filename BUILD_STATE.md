# BUILD_STATE: srinidevops.com, F1 edition

The working record for the build described in `PROMPT.md` (v8). Plan, phase status, decisions, open `TODO(srini)` items and risks live here. Part A (laptop) and Part B (main machine) hand over through this file and branch `f1-redesign`.

## Phase status

| Phase | Scope | Status |
|---|---|---|
| −1 | Skills setup | Done (Part A, 2026-12-03). Report below. |
| 0 | Recon | Done (Part A, 2026-12-03). **Waiting at Checkpoint 0.** |
| 1 | Foundations + signature moment | Not started. Part A: shell, loader, hero on placeholder bust, Subagent C, Sketchfab shortlist. |
| 2 | Home sections | Not started |
| 3 | Pages | Not started |
| 4 | Hardening | Not started. Part A: break-ui pass, a11y, no-JS, security, CI/CD, SEO only. |

Mode: **two-machine, Part A.** Machine: Windows 11 laptop. No §4 MCP servers, Blender or Rive (as expected).

---

## Phase −1 report (skills setup)

**Folder check: pass.**
- `.claude/skills/` holds all 38 folders listed in `VENDORED.md`. Every `SKILL.md` starts with `---`, and every `name:` matches its folder.
- A fresh extraction of the bundle diffs identical against the working copy (`diff -rq`). The only addition is `diagram-craft/diagram-design-profile.md` (see below).
- **Loaded by Claude Code: 38/38.** 34 appear as model-invocable skills. The other four (`ask-emil`, `learn-taste`, `pick-ui-library`, `prototype`) set `disable-model-invocation: true` upstream, so they load as slash commands only. Consequence: **`learn-taste` after each checkpoint has to be started by Srinivasan typing `/learn-taste`**; Claude can't invoke it.

**Kept out of git.**
- The 34 original folders are listed one by one in `.gitignore`. Only `design-floor`, `motion-craft`, `diagram-craft`, `polish-review` and `VENDORED.md` are committable.
- Also ignored: `assets-src/` (§6) and the bundle zip itself, since it contains the originals.
- `eslint.config.mjs` now ignores `.claude/**`. Without that, `npm run lint` failed locally on 15 errors inside the originals' JS (CI never sees those files, but local lint must stay green).

**Runtimes.**

| Need | Result |
|---|---|
| Node 22 | **Node 26.14.0** installed (npm 11.21.3). CI pins Node 22. The baseline build is green on 26; keep CI on 22 as the reference. |
| Python 3 | 3.13.17 (`python`) and 3.15.2 (`python3`, `py`) |
| Playwright Chromium | `@playwright/test` 1.65.2 added as a devDependency; Chromium installed |
| ffmpeg (optional) | **Not installed.** Needed only for contact sheets and videos from recordings (§17). Not installed on this laptop: it's optional, and the brief says no extra desktop installs here. CI gets it on Ubuntu. |
| `reuse` | Used from a scratch venv for local checks (CI uses `pipx run reuse lint`). Lint passes (REUSE 3.3). |

**Initialised.**
- `impeccable init` wrote `PRODUCT.md`, answered from `PROMPT.md` §1–§3 (no interview needed; nothing invented; no visual direction).
  - The impeccable launcher was **not run**. On first use it downloads a SHA-256-pinned engine binary (v0.1.33). I used the skill's documented fallback (read context directly) and am asking before running a downloaded binary (question Q8).
  - No `buildPath` was recorded, because no image generation is available (code-first by default). Live mode isn't configured.
- **`diagram-design` onboarded to the §7 tokens without editing the original.**
  - The saved profile `srinidevops-f1` is at `~/.diagram-design/profiles/srinidevops-f1.md`. The built-in `default` snapshot is beside it.
  - The repo-root marker `.diagram-design` contains `profile: srinidevops-f1`.
  - A committed copy is at `.claude/skills/diagram-craft/diagram-design-profile.md`, so Part B can restore it. It carries its own REUSE annotation (MIT, © Cathryn Lavery + Srinivasan), because its body is the upstream style guide.
  - Tokens: graphite `#0E1116` / off-white `#F2F4F7`; muted and soft are the text colour at 72% and 64% opacity (7.24:1 and 5.48:1 light, 9.11:1 and 7.40:1 dark). Accent `#1F6FFF` is used for marks only. Mona Sans for every role, with font source `system` (no Google Fonts request).
- `design-taste-frontend`: not invoked, and its gate wasn't run.

**Watermark guard.** There is no `.authormark.json` in the repo, so there is no ignore list to extend. No tracked file carries an authormark header block or zero-width characters either (checked all 122 tracked files). The §6 "keep header blocks byte for byte" rule has nothing to protect today; it applies again if the bot stamps files after merge.

---

## Direction (design-floor, five lines)

- **Product:** the portfolio of Srinivasan Vijayaraghavan, Site Reliability & AI Engineer, for recruiters and engineering leads deciding whether to call him, told as an F1 race season.
- **Character:** exact, fast under pressure, dry.
- **World:** an F1 race weekend seen from the garage, the grid and the cockpit. Graphite carbon bodywork, off-white livery panels, the start-light gantry, the pit wall's monitors and broadcast type. The neutral is graphite's cool blue-black; the accent is the electric-blue livery stripe.
- **Mode:** Experience on home (the work and the show lead; the interface recedes). Read on `/on-track`, `/off-track`, `/calendar`, `/partners` and project pages. Operate on the footer form and `/pit-wall`.
- **Signature:** lights out → rush through the gantry → the head looks up. Nothing else competes with it for novelty. The #78 livery circle carries it down the page.

What it rules out: the DevOps "terminal" costume (monospace headings, green-on-black, matrix glyphs), dark-SaaS gradient heroes, glows anywhere except light sources, and any F1 imagery we don't own (logos, cars, team colours). It holds in every state: the loader is the gantry, empty and error states use race language (red flag, gravel trap, no telemetry for this build), and the end state is contact seen through the visor.

---

## Section score (home)

Refined from §10. Intensity has one peak (the visor dive at 10), a valley of 3 before it (the statement) and an ending of 8 (the footer inside the helmet). The "pinned hold" column lists deliberate holds, which the scroll audit must not flag as dead scroll.

| # | Section | Feeling | Intensity | One job | Pinned hold |
|---|---|---|---|---|---|
| 0 | Loader | anticipation | 6 | hide loading, build tension | scroll locked |
| 1 | Hero | arrival | 9 | who + #78 + resume one click away | sticky ~200vh while the head travels |
| 2 | Marquee + signature | swagger | 5 | personality | no |
| 3 | Statement | calm conviction | **3 (valley)** | the philosophy in one line | no |
| 4 | Horizontal track | warmth | 5 | the human behind the work | pinned for the strip's length |
| 5 | On / Off Track | choice | 6 | route to work vs side projects | no |
| 6 | Helmet deep dive → visor → cockpit → season | awe | **10 (peak)** | skills + proof | pinned through the Theatre sequence |
| 7 | Livery Wall (Hall of Fame) | curiosity | 7 | projects, explored at will | no |
| 7b | Pit stop (release flow) | precision | 8 | how he ships safely | pinned, one step per stage |
| 8 | Resume callout | clarity | 5 | the ask | no |
| 9 | Partners | credibility | 4 | who he's worked with | no |
| 10 | Footer, inside the helmet | resolution | **8 (end)** | contact | no |

Shape: 6 → 9 → 5 → **3** → 5 → 6 → **10** → 7 → 8 → 5 → 4 → **8**. The dip to 5 and 4 before the footer is deliberate: it gives the close room to land.

Open question for this score: Partners (4) currently says "code I've had merged". See data finding D1. If no upstream change was merged, its one job becomes "who he has worked with and contributed to".

---

## Recon: what the repo is (confirmed against `main` @ `6576ae4`)

- **Stack confirmed:** Next 16.4.6 (Turbopack), React 19.3.1, Tailwind CSS 4.3.5 (`@theme inline` in `app/globals.css`, plus a legacy `@config "../tailwind.config.js"`), TypeScript 6.0.3, ESLint 10.15.0. CI: Node 22.
- **Baseline:** `tsc --noEmit` clean; `next build` green (36 static pages, 34 HTML files in `out/`); `eslint` clean once `.claude/**` is ignored.
- **Routes confirmed:** `/`, `/projects`, `/projects/[slug]` (23, `dynamicParams = false`), `/certifications`, `/hobby`, `/contact`, `/thank-you`, `/privacy`, `/terms`, plus `not-found`, `error`, `global-error`, `loading`, `template`, `robots`, `sitemap`, `manifest`.
- **Content counts confirmed:** `PROJECTS` 23 · `CERTS` 24 (names and order match §3 exactly) · `INITIATIVES` 20 (14 Thomson Reuters, 6 Granite River Labs) · `SKILL_DOMAINS` 7 / 47 skills (7·6·7·7·7·8·5) in the §10 order · games 219 across 15 genres · `FAVOURITES` iRacing, THE FINALS, VALORANT · `PURSUITS` painting, digital art, puzzles · `CONTRIBUTIONS` 2 (Pumpkin, AITrading).
- **Helpers to reuse exist:** `components/BootScript.tsx`, `lib/usePerfTier.ts` + `components/primitives/PerfGuard.tsx`, `lib/haptics.ts`, `components/primitives/CountUp.tsx`, `ContactForm.tsx`, `CopyEmailCard.tsx`, `gaming/GameBoard.tsx`, `legal/LegalSections.tsx`, `primitives/Disclose.tsx`, `primitives/Icon.tsx` + `home/icon-token.ts`. Only one icon pack is imported (`react-icons/fi`).
- **Next docs read** (`node_modules/next/dist/docs/`): static exports, the v16 upgrade guide and view transitions. Relevant for this build:
  - `trailingSlash: true` emits `/me/index.html`.
  - In 16.4 with React 19.3, `<ViewTransition>` from `react` works with no config (`experimental.viewTransition` was removed in 16.3). Use it for the drawer → project page morph (§6).
  - `next build` no longer runs lint.
  - Sitemap, icon and OG generators receive async params.
- **`resume.pdf`:** SHA-256 `7d1da700d010c0785d6385f61ec63b44ac38308cbd42771e22d9c1f796fe35e9`, identical to the live `https://srinidevops.com/resume.pdf`. The deploy guard compares against this hash.

### Live URL check (2026-12-03, before any deploy)

| Path | Status | Note |
|---|---|---|
| `/devshed/` | 200 | separate repo |
| `/devshed/self-healing-deployment/dashboard/` | 200 | rule 6 demo |
| `/devshed/browser-pdf-tools/` | 200 | rule 6 demo |
| `/devshed/doc2md-action/site/` | 200 | rule 6 demo |
| `/devshed/panels/multicloud.html` | 200 | linked from `PROJECTS` (multi-cloud) |
| `/devshed/panels/brainrot.html` | 200 | linked from `PROJECTS` (brainrot-study) |
| `/devshed/panels/minecraft.html` | 200 | linked from `PROJECTS` (minecraft-server-setup) |
| `/pdf/` | **404** | no longer served; no collision constraint, not health-checked |
| `/Self-Healing-Deployment/` | **404** | same |
| `/resume.pdf` | 200 | byte-identical to the repo copy |
| `/projects`, `/certifications`, `/hobby`, `/contact`, `/privacy`, `/terms`, `/sw.js`, `/sitemap.xml` | 200 | |
| `https://www.srinidevops.com/` | 301 → apex | see D6 |

The post-deploy health check (§17) covers all seven `/devshed/` entry points above.

---

## Data findings (Phase 0; each needs a decision or is applied in Phase 1)

- **D1. Upstream contributions: none of them shows as merged.**
  - **Wireshark MR !11008:** the URL is confirmed (`https://gitlab.com/wireshark/wireshark/-/merge_requests/11008`, author Srinivasan-78, opened 2023-06-12, closed 2023-12-07).
    - The GitLab API reports **`state: closed`, `merged_at: null`**. Its title is "Thread: Adding support for v1.2 and 1.3", and its description says it is a re-raise of !10745 (also closed, unmerged).
    - `experience.ts` (`grl-wireshark`) says "merged upstream… accepted by the Wireshark core team" and links `#note_1684405826`. The notes API needs a login, so I could not read that note.
  - **Pumpkin PR #3145:** the GitHub API reports `state: closed`, **`merged: false`**.
  - **AITrading PR #15:** upstream is private (404), as expected; no link and no state badge.
  - Effect: by §2 rule 12 the site can't show "merged" for any of them. The §20 Partners subline ("code I've had merged into other people's projects") and the `grl-wireshark` copy would be invented claims. → **Q1.**
- **D2. Outcome figures to strip (rule 2), applied by Subagent C in Phase 1:**
  - every `STATS` entry except the certification count (15+ microservices, 100% data integrity, "17 languages" for repo2graph)
  - `HOME_COPY.bio` ("15+ microservices")
  - several `INITIATIVES.metrics` and summaries (e.g. `tr-ansible` "15+ microservices")
  - the `RELEASE_FLOW_RETURN_PATH` wording is kept; "5 attempts at 2 s" stays as a design parameter
- **D3. Location and phone:**
  - `PROFILE.location` is "Bangalore, India"; `CLEARANCE_DATA` (India) has "Bangalore HQ" and "Based in Bangalore…"; `TENURE` and the layout metadata keywords say "Bangalore"; `HOME_COPY.eyebrow` says "Bangalore, IN".
  - The phone number renders on `/contact` today through `CONTACT_METHODS`. Recommendation: **delete** `PROFILE.phone` / `phoneHref` and the `CONTACT_METHODS` phone entry rather than leaving them unused. They are already in git history, but nothing should keep them in the bundle.
- **D4. `TENURE`** is stale ("3 yrs 3 mos · Bangalore, India"), and `TENURE_ROLE_LABEL` is "DevOps Engineer". To be replaced by dates plus the role history and computed durations (rule 12).
- **D5. Private repositories:** **11** projects have an empty `links` array, not the 10 the brief expects. Ten carry a "No public link" comment. The eleventh, `pi-image-tools` ("Internal hardware appliance repository"), has a different comment but the same meaning. All 11 get the "Private repository" badge unless told otherwise. → **Q4.**
- **D6. Canonical host:**
  - `public/CNAME` contains **`www.srinidevops.com`**, but GitHub Pages serves the **apex**, and `www` 301s to it.
  - `metadataBase`, every canonical URL, `og:url`, JSON-LD and the sitemap use `https://www.srinidevops.com`, so each one points at a redirect.
  - The brief says to keep the CNAME as "srinidevops.com". → **Q3.**
- **D7. Em dashes and straight quotes** run through the data (e.g. `PURSUITS` bodies, `CONTRIBUTIONS` descriptions, comments). Rendered copy is cleaned through the §7 content step; the data modules keep their text except where rule 2 or 3 forces an edit.
- **D8. Brand blue contrast:** `#1F6FFF` is **3.99:1** on off-white and **4.30:1** on graphite. No label colour reaches 4.5:1 on it: off-white 3.99, white 4.40, graphite 4.30. It's fine for every non-text use (dots, stripes, telemetry line, focal strokes: ≥ 3:1). The one place text sits on blue is the primary pill button. → **Q2.**
- **D9. `CLEARANCE_DATA`:** the `global` entry's title is "Global Distributed" with badge "Global Remote"; the brief calls it "Global remote", so the badge is shown as the label. Its summary contains "seamless" (a banned word). It renders exactly as in the data per §11, so → **Q5.**

---

## Removal inventory (rule 11). Nothing below is deleted yet.

| What | Where it is used today | When it goes |
|---|---|---|
| `components/Analytics.tsx`, `components/CookieNotice.tsx` + imports | `app/layout.tsx` | Phase 1 |
| `plausible.io` preconnect/dns-prefetch, CSP entries, README paragraphs, `docs/deployment-headers.md` mentions | `app/layout.tsx`, `public/_headers`, `README.md`, `docs/` | Phase 1 (`_headers` rewritten, §6) |
| Plausible text in `PRIVACY_COPY` / `lib/data/profile.ts` | `/privacy` | Phase 3 (privacy rewrite) |
| `lib/useTheme.ts`, `components/ThemeToggle.tsx` (`FiMoon`, `FiSun`) | `components/Nav.tsx` | Phase 1 (`usePerfTier.ts` only mentions it in a comment) |
| `public/bat/` (9 files) | nothing references it | Phase 1 |
| `scripts/gen-brand-paths.mjs`, `scripts/make-brand-assets.mjs` | only `README.md` mentions them | Phase 1 |
| `TRUST_MARKS` | `components/home/Closing.tsx` | Phase 2 (with the old home) |
| `TOOLING_STRIP`, `TOOLING_STRIP_LABEL`, `ToolingMark` | nothing | Phase 1 |
| `OPERATIONS_CLOCKS` + `components/home/Clocks.tsx` | old home | Phase 2 (§11: no live clocks) |
| `PROFILE.phone`, `phoneHref`, `CONTACT_METHODS` phone entry | `/contact` | Phase 1 (D3) |
| `tailwind.config.js` + `@config` line in `globals.css` | build | Phase 1 (contents move into `@theme`) |
| Old home sections: `components/home/*` (Hero, Stats, Tally, Loadout, LoadoutSelect, Initiatives, InitiativeDeck, Reliability, SideProjects, Clearance, Closing, CaseHead) | `app/page.tsx` | Phase 2, once nothing imports them (`icon-token.ts` stays) |
| Old primitives: `Panel`, `Reveal`, `SectionHead`, `TagRow` | many pages | Phase 3, once nothing imports them |
| `components/ProjectIndex.tsx`, `CertIndex.tsx`, old `Nav`/`Footer` | old pages | Phases 1–3 as replaced |
| `app/template.tsx` (CSS route fade) | every route | Phase 1 (the visor wipe replaces it) |
| Fonts: Inter Tight, JetBrains Mono | `app/layout.tsx` | Phase 1 (Titillium Web + Mona Sans) |
| `public/sw.js` (cache `sv-swr-v2`) | all visitors | Phase 1: rewritten at the same path |
| Data exports superseded: `FEATURED_SLUGS`, `FEATURED_LABELS`, `FEATURED_LABEL_FALLBACK` (→ `Project.featuredOrder`), `ROWS`/`forRow` (→ year grouping), `COMPANIES` filter | old pages | with their pages |

**Kept:** `public/CNAME`, `public/resume.pdf` (byte for byte), `public/googled95713cd5a2b1318.html`, the favicon set (redrawn as S78 under the same filenames), `public/og.png` (replaced by the home OG render under the same filename, so old shares don't break).

**Unplaced exports, proposed fate** (not covered by rule 12):
- `AUTHORIZATION_COPY` and `AUTHORIZATION_NOTICE` → the `/on-track` work-authorization block (cleaned of city and banned words).
- `CONTACT_FORM_FIELDS` and `CONTACT_FORM_COPY` → the footer form, re-worded to §20.
- `PRIVACY_COPY` and `TERMS_COPY` → `/privacy` and `/terms`.
- `NOT_FOUND_*` and `THANK_YOU_*` → replaced by §20 copy.
- The other `*_COPY` objects are retired with their pages.

---

## Old URL → new URL map (rule 7)

| Old | New | How |
|---|---|---|
| `/` | `/` | new home |
| `/projects` | `/off-track/` | static redirect stub (meta refresh + canonical + `location.replace`), `noindex` |
| `/projects/<slug>` (23) | `/projects/<slug>/` | real page; GitHub Pages 301s the no-slash form to the folder |
| `/certifications` | `/on-track/#certifications` | redirect stub |
| `/hobby` | `/off-track/#hobbies` | redirect stub |
| `/contact` | `/#contact` | redirect stub |
| `/privacy`, `/terms` | `/privacy/`, `/terms/` | restyled, same content minus Plausible |
| `/thank-you` | `/thank-you/` | restyled, `noindex` |
| (new) | `/on-track/`, `/off-track/`, `/calendar/`, `/partners/`, `/pit-wall/` | new pages |
| unknown | `404.html` | "Track limits exceeded." |
| `/resume.pdf`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/googled95713cd5a2b1318.html` | same | unchanged path |
| `/sw.js` | `/sw.js` | rewritten, cache `srini-f1-v1`; deletes `sv-swr-v2` on activate |
| `/bat/*` | none | removed (no inbound references) |
| `/devshed/*` | never created here | served by `Srinivasan-78/devshed` |

With `trailingSlash: true`, a stub such as `/projects` is reached as `/projects` → 301 → `/projects/` → stub → `/off-track/`. That's two hops, both cheap.

---

## Decisions

- **Settled by the brief (§4):** the `design-taste-frontend` gate is off; `scroll-craft`'s engine is unused; `impeccable` `animate` is unused; `ui-ux-pro-max` never overrides §7; `diagram-design` uses this site's tokens; `landing-page-design` has no gradient text; `charles-unreasonable-craft`'s `interface-craft` step is skipped; three eyebrows only; uppercase F1 lockups; Titillium 900 on lockups only; loader beeps attempt autoplay; carousel, ≤ 6° tilt and pinned sections stay.
- **New conflict, settled by precedence (brief > project skills > originals):** `diagram-design`'s style guide says "serif + sans + mono: three families… keep Instrument Serif anyway". This site has two families and no mono face. The profile sets every diagram role to Mona Sans.
- **Part A tooling choices:**
  - The bundle zip and `assets-src/` are git-ignored.
  - `@playwright/test` is a devDependency.
  - The `diagram-design` profile is kept as a committed copy plus a home-directory install.
  - `PROMPT.md` and `PRODUCT.md` are committed (AGENTS.md now points at the brief, rule 13).

## Open `TODO(srini)` items and approvals

- From Srinivasan: the head scan (§13); a Sketchfab API key and Freesound downloads if a login is needed. **Neither is requested during Part A.**
- Approvals at checkpoints: the helmet base from the 3 shortlisted and the signature variant (Checkpoint 1); the Livery Wall order, the `/calendar` rounds and the image captions (Checkpoint 2).
- Confirm in Phase 0, done: the Wireshark MR URL is confirmed, and its state is closed, not merged (D1).
- After launch: resubmit the sitemap in Search Console (§17).

## Questions for Checkpoint 0

- **Q1. Upstream contributions (D1).** The APIs show Wireshark !11008 and Pumpkin #3145 as closed and unmerged. Was either one merged another way (for example, a maintainer applied the patch in a different commit)? If yes, send the link. If not, the copy changes to "contributed / proposed upstream", the Partners subline drops "merged", and `grl-wireshark` loses "merged… accepted by the core team". The state badges read "Closed".
- **Q2. The primary button colour (D8).**
  - Option (a): keep `#1F6FFF` everywhere and set primary-button labels as large text (≥ 18.7 px at weight 700). That passes at 3:1.
  - Option (b): fill buttons with `#1365F4` (same OKLCH hue, lightness −0.03; off-white label 4.54:1) and keep `#1F6FFF` for every non-text mark.
  - Recommended: **(b)**. Labels stay a normal size, and the audit's ΔE-10 accent counter still treats both as one blue.
- **Q3. Canonical host (D6).** Recommended: apex `https://srinidevops.com` everywhere (matches what Pages serves and the brief). Should `public/CNAME` change from `www.srinidevops.com` to `srinidevops.com`, or stay as it is? With an Actions deploy the file is ignored; the Pages settings decide. The canonical URLs change either way.
- **Q4. `pi-image-tools` (D5).** Treat it as private like the other 10 (badge, no stats)?
- **Q5. `CLEARANCE_DATA` wording (D9).** "Exactly as in the data" includes "seamless", "Zero-friction" and the AWS region lists. Can I strip the banned words in that block and render the rest verbatim?
- **Q6. `CONTRIBUTIONS` structure.** Rule 12 says to add the Wireshark entry "from `experience.ts`". Its upstream is GitLab, so the `Contribution` type gains `host: "github" | "gitlab"`. Agreed?
- **Q7. Phone field (D3).** Delete `PROFILE.phone` and `phoneHref` outright (recommended), or keep them unused?
- **Q8. impeccable engine.** `/impeccable audit`, `critique` and `polish` (from Phase 1 on) need its launcher, which downloads a SHA-256-pinned binary (v0.1.33) on first use. OK to let it download on this laptop?

## Risks

- **Node 26 locally vs Node 22 in CI.** Mitigation: CI stays the reference; anything Node-26-only (e.g. native TS stripping) isn't used in `scripts/` without a runner that also works on 22. Decide the script runner in Phase 1 (`tsx` vs Node's `--experimental-strip-types`).
- **Unauthenticated GitHub API (60 requests/hour) in Part A.** 4 requests were used in recon. `fetch-github.ts` must batch (GraphQL needs a token, so Part A uses REST per repo) and fall back to the committed `data/github.json`.
- **GitLab notes need a login,** so the Wireshark state comes from the MR's own `state` and `merged_at` only.
- **Placeholder-derived outputs** (renders, 2D frames, SVG helmet outline) must all be re-rendered in Part B. Each is listed in the Part B handoff as it's created.
- **Third-party licence drift:** every new third-party file needs its own `REUSE.toml` annotation before commit, or `provenance.yml` fails.

## Plan for Phase 1 (Part A scope), after approval

- **Main agent:**
  - Persistent app shell: layout, the single canvas mounted only on the 3D path, Lenis, nav, menu, the visor-wipe transition overlay, `trailingSlash`.
  - `BootScript` path decision; the §9 loader (inline SVG gantry, AssetManager, red flag, lite mode).
  - The hero on a placeholder bust with a placeholder helmet on the same neck pivot and API; the 2D path.
  - Fonts (Titillium Web via `next/font`; Mona Sans via `next/font/local`); the tokens in `@theme`; the removals marked Phase 1 above.
- **Subagent C (data):**
  - `scripts/fetch-github.ts` (unauthenticated REST in Part A, with fallback).
  - The rule 12 type extensions and data edits (D2–D4).
  - `lib/data/recommendation.ts`, `education.ts`, a draft `timeline.ts`, and the proposed Livery Wall order.
- **Sketchfab shortlist:** 3 helmet bases from the public search (CC0 / CC-BY, ≤ 80k triangles), links only, no download.
- **Rive:** same-size SVG placeholders wired to the final state-machine input names.
- **Checkpoint 1:** Playwright screenshots at the 5 §4 sizes, Lighthouse labelled "Part A, laptop", `polish-review` with a fresh-subagent critique.

---

## Part B handoff

Filled in at the end of Part A. Known so far:
- **Git-ignored files Part B needs:**
  - the 34 original skills: re-unzip `srinidevops-f1-bundle.zip` at the repo root
  - the `diagram-design` profile: copy `.claude/skills/diagram-craft/diagram-design-profile.md` to `~/.diagram-design/profiles/srinidevops-f1.md`; the `.diagram-design` marker is committed
  - `.env.local` (GitHub token for `fetch-github.ts`)
  - the head scan in `assets-src/`
