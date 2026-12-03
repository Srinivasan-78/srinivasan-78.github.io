# BUILD_STATE: srinidevops.com, F1 edition

The working record for the build described in `PROMPT.md` (v8). Plan, phase status, decisions, open `TODO(srini)` items and risks live here. Part A (laptop) and Part B (main machine) hand over through this file and branch `f1-redesign`.

## Phase status

| Phase | Scope | Status |
|---|---|---|
| −1 | Skills setup | Done (Part A, 2026-12-03). Report below. |
| 0 | Recon | Done (Part A, 2026-12-03). Checkpoint 0 approved. |
| 1 | Foundations + signature moment | **In progress: built and smoke-tested, Checkpoint 1 not yet called.** See "Phase 1 status" below. |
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

## Checkpoint 0 decisions (Srinivasan, 2026-12-03)

- **Q1 → "contributed".** No upstream change is described as merged. State badges come from the APIs ("Closed"). The Partners subline drops "merged", and `grl-wireshark` loses "merged… accepted by the core team". The HUD label "Upstream PRs" (count 3) stays: they are PRs.
- **Q2 → left to Claude; chose (b).** Blue fills that carry text (the primary pill) use **`#1365F4`** (off-white label 4.54:1). `#1F6FFF` stays for every non-text mark (dots, livery stripe, telemetry line, focal strokes). ΔE76 between them is 3.97, so the accent counter treats them as one blue.
- **Q3 → apex.** `https://srinidevops.com` is canonical everywhere (metadataBase, canonical, og:url, JSON-LD, sitemap). `public/CNAME` changed to `srinidevops.com`.
- **Q4 → all 11 no-link projects are private** (badge, no repo link, no GitHub stats), including `pi-image-tools`.
- **Q5 → yes.** Strip "seamless" and "Zero-friction" from `CLEARANCE_DATA`; the rest renders verbatim (minus flags and city).
- **Q6 → yes.** `Contribution` gains `host: "github" | "gitlab"`; the Wireshark entry is added.
- **Q7 → delete.** `PROFILE.phone`, `phoneHref` and the `CONTACT_METHODS` phone entry are removed.
- **Q8 → allowed, after verification.** The impeccable engine v0.1.33 (`impeccable-windows-x64.exe`) has the same SHA-256 (`c65f668e…4366`) in the skill's manifest, in GitHub's release record (official `pbakaus/impeccable`, built by `github-actions[bot]`) and in the downloaded file. Windows Defender found no threats, and the Authenticode signature is valid. The launcher installed it to its version-pinned cache. The detector hook stays off (§4); run `impeccable detect` by hand at checkpoints.
- **Go-ahead given for Phase 1** and for pushing `f1-redesign`.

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

## Phase 1 status (Part A, 2026-12-03)

The session crashed mid-phase (power cut) and was resumed from the files. Subagent C had finished its edits but never returned a report; its output was checked by typecheck, build and reading the diff.

**Built and verified** (`npm run build`, `eslint`, `tsc` green; Playwright Chromium pass at 1440×900, 390×844, 844×390, no-JS and reduced motion):
- **Shell** (`components/shell/`, `lib/shell/`): persistent layout, nav (S78, mute, Resume, menu), fullscreen menu with focus trap and one history entry, visor-wipe page transitions (160 ms cover + 200 ms lift, reversed on back), Lenis on GSAP's ticker, scroll progress bar, nav theme flips, pit radio line, `trailingSlash`.
- **Loader** (`components/loader/`): inline SVG gantry driven by the AssetManager, lights out, the gantry rush, red flag and lite mode, synthesised beep and rev.
- **Hero** (`components/sections/Hero.tsx`, `components/gl/`): one on-demand WebGL canvas on the 3D path only; placeholder bust and placeholder #78 helmet on the neck pivot; rise + 2° dip + look-up; SRINIVASAN slam; the livery reveal as a shader mask (140 px, 24 px edge, damped); keyboard "Show helmet" toggle; Latest ship card from `data/github.json`. 2D path: SVG bust, press-and-hold reveal, the one-time hint, no WebGL context (checked).
- **Data (Subagent C)**: `scripts/fetch-github.ts`, `data/github.json`, `lib/github.ts`, `lib/todo.ts`, rule 12 type extensions and edits, `recommendation.ts`, `education.ts`, draft `timeline.ts`, proposed Livery Wall order (`featuredOrder` 1–14).
- **Removals done**: Analytics, CookieNotice, theme toggle, old Nav/Footer, `template.tsx`, `loading.tsx`, `public/bat/`, the two brand scripts, `tailwind.config.js`, Inter Tight and JetBrains Mono, Plausible in layout, `_headers`, README and `docs/deployment-headers.md`. `public/sw.js` rewritten (`srini-f1-v1`).
- **Guards**: `out/resume.pdf` hash unchanged; no `out/devshed`; no third-party requests at runtime.

**Findings**
- **Next 16.4 export bug:** per-segment prefetch files are written as folders but requested with dots, so every hover prefetch 404s on a static host. `scripts/postbuild.mjs` (chained into `npm run build`, also writes `.nojekyll`) copies them to the dotted names.
- **`app/loading.tsx` removed:** it put the whole page behind a Suspense boundary that only JavaScript resolves, so no-JS visitors saw a skeleton. The start lights replace it.
- **One console warning remains:** `THREE.Clock … deprecated`, raised inside `@react-three/fiber` 9.8.2 with three 0.187. Not ours to fix; revisit when R3F updates.
- **PerfGuard** now has two tiers (`full`, `reduced`) and stores nothing (the old one wrote a `fx` localStorage key, outside the rule 3 list).
- **Latest ship** currently resolves to Cairn (pushed 2 Dec 2026). Projects sharing a repo (devshed, pennywright) tie-break by Livery Wall order.

**Still open before Checkpoint 1**
1. `scripts/signature.ts` and the 3 signature variants (approval is due at Checkpoint 1).
2. `scripts/csp.ts` (meta CSP per page) chained after `postbuild`.
3. Screenshots at 1920×1080 and 768×1024; WebKit and Firefox runs.
4. `npx lighthouse` ("Part A, laptop") and the `polish-review` pass with a fresh-subagent critique.
5. Favicon set redrawn as S78; small-caps check on Mona Sans (§7).
6. The old routes (`/projects`, `/projects/[slug]`, `/certifications`, `/hobby`, `/contact`, `/privacy`, `/terms`, `/thank-you`, 404, error pages) still use the old components and render unstyled against the new stylesheet. They compile and stay reachable; Phase 3 rebuilds them. `/privacy` still mentions Plausible until then.
7. `/on-track`, `/off-track`, `/calendar`, `/partners` are `noindex` stubs so the menu has no dead links.

**Helmet base shortlist** (Sketchfab public search, downloadable, CC-BY, ≤ 80k triangles; UVs and visor separation can only be checked after download in Part B):
1. "Racing helmet" by MizuCorp, 38,039 triangles: https://sketchfab.com/3d-models/none-b92c1426837e47778db2487f2c2d7121
2. "Helmet_full" by Sergey Egelsky, 11,606 triangles: https://sketchfab.com/3d-models/none-71b3fa39a16c4401bced12a1311c5d18
3. "Hight detail racing helm" by radityoarifn, 49,542 triangles: https://sketchfab.com/3d-models/none-dfa7143333504ec094965276b46e12f4

**Decision (Srinivasan, 2026-12-03): helmet base = option 3**, "Hight detail racing helm" by radityoarifn (CC-BY, 49,542 triangles). Part B downloads it, checks UVs and visor separation in Blender, and credits it in `CREDITS.md`. If the mesh fails those checks, come back to him with options 1 and 2.

**Placeholders Part B replaces**
| Placeholder | Final source |
|---|---|
| `components/gl/PlaceholderBust.tsx` | the scanned head GLB (same pivot contract, documented in the file) |
| `components/gl/PlaceholderHelmet.tsx` | the chosen Sketchfab base, prepared in Blender |
| `components/sections/Hero2D.tsx` SVG bust and helmet | 24 rendered frames (`HERO_2D_FRAMES` in `lib/shell/head.ts`) and `scripts/helmet-svg.ts` |
| `components/rive/UiGlyphs.tsx`, `TrackGlyph.tsx`, the CSS visor wipe, the rotate screen glyph | `ui.riv`, `tracks.riv`, `transition.riv`, `rotate.riv` (contract in `lib/rive.ts`) |
| `lib/shell/audio.ts` synthesised beep and rev | CC0 recordings, credited in `CREDITS.md` |

---

## Part B handoff

Filled in at the end of Part A. Known so far:
- **Git-ignored files Part B needs:**
  - the 34 original skills: re-unzip `srinidevops-f1-bundle.zip` at the repo root
  - the `diagram-design` profile: copy `.claude/skills/diagram-craft/diagram-design-profile.md` to `~/.diagram-design/profiles/srinidevops-f1.md`; the `.diagram-design` marker is committed
  - `.env.local` (GitHub token for `fetch-github.ts`)
  - the head scan in `assets-src/`
