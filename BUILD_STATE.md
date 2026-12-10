# BUILD_STATE: srinidevops.com, F1 edition

The working record for the build described in `PROMPT.md` (v15). For the current state, read the last section, "v15"; the rest is history. Plan, phase status, decisions, open `TODO(srini)` items and risks live here. Part A (laptop) and Part B (main machine) hand over through this file and branch `f1-redesign`.

## Phase status

| Phase | Scope | Status |
|---|---|---|
| −1 | Skills setup | Done (Part A, 2026-12-03). Report below. |
| 0 | Recon | Done (Part A, 2026-12-03). Checkpoint 0 approved. |
| 1 | Foundations + signature moment | Built on placeholders (Part A). Checkpoint 1 approvals open: the signature variant. |
| 2 | Home sections | Built on placeholders (Part A, commit `779d2e2`). Checkpoint 2 approvals open. |
| 3 | Pages | Built (Part A, commit `926b18f`). |
| 4 | Hardening | Part A share done: worst-case pass, a11y, no-JS, security, CI/CD, SEO, audits. The rest needs the final assets and real devices (Part B). |
| B1 | Real head and helmet (laptop, light tools) | In progress (2026-12-08). See "Part B1" below. |

**Start here:** "Part B1" (the newest section, just before "Part B handoff"), then "Part A close-out" near the end of this file has the checks, the decisions waiting on Srinivasan, the list of actual values and assets to supply from the main PC, and the Part B steps.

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
- **Mode:** Experience on home (the work and the show lead; the interface recedes). Read on `/work`, `/garage`, `/season`, `/crew` and project pages. Operate on the footer form and `/pit-wall`.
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
| 5 | The day job / The garage | choice | 6 | route to work vs side projects | no |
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
- `AUTHORIZATION_COPY` and `AUTHORIZATION_NOTICE` → the `/work` work-authorization block (cleaned of city and banned words).
- `CONTACT_FORM_FIELDS` and `CONTACT_FORM_COPY` → the footer form, re-worded to §20.
- `PRIVACY_COPY` and `TERMS_COPY` → `/privacy` and `/terms`.
- `NOT_FOUND_*` and `THANK_YOU_*` → replaced by §20 copy.
- The other `*_COPY` objects are retired with their pages.

---

## Old URL → new URL map (rule 7)

| Old | New | How |
|---|---|---|
| `/` | `/` | new home |
| `/projects` | `/garage/` | static redirect stub (meta refresh + canonical + `location.replace`), `noindex` |
| `/projects/<slug>` (23) | `/projects/<slug>/` | real page; GitHub Pages 301s the no-slash form to the folder |
| `/certifications` | `/work/#certifications` | redirect stub |
| `/hobby` | `/garage/#hobbies` | redirect stub |
| `/contact` | `/#contact` | redirect stub |
| `/on-track/`, `/off-track/`, `/calendar/`, `/partners/` (v14) | `/work/`, `/garage/`, `/season/`, `/crew/` | redirect stubs; the script keeps an incoming `#anchor` |
| `/privacy`, `/terms` | `/privacy/`, `/terms/` | restyled, same content minus Plausible |
| `/thank-you` | `/thank-you/` | restyled, `noindex` |
| (new) | `/work/`, `/garage/`, `/season/`, `/crew/`, `/pit-wall/` | new pages |
| unknown | `404.html` | "Track limits exceeded." |
| `/resume.pdf`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/googled95713cd5a2b1318.html` | same | unchanged path |
| `/sw.js` | `/sw.js` | rewritten, cache `srini-f1-v1`; deletes `sv-swr-v2` on activate |
| `/bat/*` | none | removed (no inbound references) |
| `/devshed/*` | never created here | served by `Srinivasan-78/devshed` |

With `trailingSlash: true`, a stub such as `/projects` is reached as `/projects` → 301 → `/projects/` → stub → `/garage/`. That's two hops, both cheap.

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
- Approvals at checkpoints: the helmet base from the 3 shortlisted and the signature variant (Checkpoint 1); the Livery Wall order, the `/season` rounds and the image captions (Checkpoint 2).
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

**Open items from this list, as of the Part A close-out**
1. The three signature variants exist (`public/img/signature-*.svg`); the choice is still Srinivasan's.
2. Done: `scripts/csp.mjs` writes a per-page CSP after `postbuild`.
3. Not done: screenshots at 1920×1080 and 768×1024, and a Firefox run. WebKit runs in CI.
4. Lighthouse ran ("Part A, laptop"). The `polish-review` critique by a fresh subagent did not.
5. Done: the favicon set is S78. Mona Sans has no small caps.
6. Done in Phase 3: every old route is rebuilt or is a redirect stub, and `/privacy/` no longer mentions Plausible.
7. Done in Phase 3: `/work/`, `/garage/`, `/season/`, `/crew/` are real pages.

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

## Part A close-out (2026-12-03)

Everything Part A can do without the main PC is built, on placeholders, on branch `f1-redesign` (PR #91). Nothing is on `main` and nothing is deployed.

### What exists

- **Phase 2, home:** marquee and signature, statement, the horizontal track, the day job / the garage split, the helmet deep dive with the HUD, the season line, the Livery Wall with the project drawer, the pit stop, the resume callout, partners, and the footer with the contact form. Overlay history gives one Back step per drawer, sheet or dialog.
- **Phase 3, pages:** `/work/` (with a print stylesheet), `/garage/`, `/season/`, `/crew/`, `/projects/<slug>/` for all 23 projects, `/pit-wall/`, `/privacy/`, `/terms/`, `/thank-you/`, the 404, both error boundaries. `/projects/`, `/certifications/`, `/hobby/` and `/contact/` are `noindex` stubs that send visitors on. The reaction test opens on typing `boxbox` or a 1 s press on the S78 mark. The old site's components are deleted.
- **Phase 4, Part A share:** the S78 icon set and a typeset default social card (`npm run icons`); the checks below; `ci.yml` for pull requests; `deploy.yml` with the same gates, the pit wall file, a post-deploy health check and a rollback; a rewritten `README.md`; `CREDITS.md`.

### Checks at close

| Check | Command | Result on the laptop |
|---|---|---|
| Types, lint | `npm run typecheck`, `npm run lint` | clean |
| Copy and design audit | `npm run audit` | 0 tells in 40 pages and 3 stylesheets |
| Links | `npm run links` | 1394 internal links and fragments, none broken |
| External links | `npm run links -- --external` | 1 broken (see actuals A3); LinkedIn refuses automated requests (999), so its links are unverified, not broken |
| Browser tests | `npm test` | 50 passed, 2 skipped (Chromium desktop and phone). WebKit runs in CI only (`PW_WEBKIT=1` to run it locally); Firefox is not run |
| Scroll audit | `npm run scroll-audit` | 715 steps over 22 page walks: no dead scroll, no text stuck dim, no sideways scroll, no blank canvas |
| Script budgets | `npm run pit-wall` | home 418.5 KB of 450; every other route 3 KB or less of 60; loader payload 168 KB; **lazy chart chunk 181.5 KB of 80, over** (decision 1) |
| Lighthouse | `npm run lighthouse` | "Part A, laptop", software GL, placeholder assets, 8 routes. Accessibility, best practices and SEO 100 on every run. Performance, desktop: 97 to 100. Mobile: 86 (home), 89 (`/garage/`), 95 to 99 elsewhere. Not the final numbers: rerun on the main PC. `/thank-you/` is left out: it is `noindex` on purpose, which Lighthouse scores as SEO 66 |
| Guards | in both workflows | `resume.pdf` SHA-256 `7d1da700d010c078…` unchanged; no `out/devshed`; no third-party request at runtime; only the five storage keys are written |

Hand checks done in a browser: every page at 1440×900 and 390×844, no-JS, reduced motion, lite mode, print preview of `/work/`, the longest title and certificate name on a phone, a private project with no GitHub stats, the GitHub API unreachable at build (the committed `data/github.json` is kept), a throttled connection, and going offline after load.

**Found and fixed in this pass:** on a connection so slow that the app's scripts had not arrived, the start lights sat idle with no way out for about 30 s. `components/BootScript.tsx` now shows the red flag itself after 10 s; "Enter lite mode" drops the loader and leaves the server-rendered page, which works without scripts.

### Changes on 4 December 2026 (Srinivasan's review of the dev server)

- **One even format: the whole site is dark.** Srinivasan asked why the site switched between black and white every other section. Every section is now `data-theme="dark"`, the horizontal track no longer fades to off-white halfway, and the nav stays dark. This overrides the brief's alternating dark and light sections (§7 "Theme flips", §10). The light theme tokens stay in `app/globals.css` for print and in case a section needs them later.
- The nav has a backing once the page scrolls (see "Not done in Part A").
- Headings waiting for their scroll reveal are hidden with opacity, not visibility, so they stay in the accessibility tree and in find-in-page.
- `/pit-wall/` holds a screen's height while its telemetry loads, so the footer no longer jumps (layout shift 0.19 to 0).
- `PART_B_PROMPT.md` at the repo root is the first message to paste into Claude Code on the main PC.

### Decisions Srinivasan needs to make

1. **Chart chunk budget.** The brief allows 80 KB gzip for the lazy ECharts chunk. With exactly the brief's own component list (line, bar, grid, tooltip, markArea, aria, SVG renderer) it measures 181.5 KB. Options: (a) raise the budget to 190 KB, since the chunk loads only when the Telemetry section of `/work/` nears the viewport; (b) replace ECharts with hand-built SVG charts (three simple charts; loses the library's tooltips and aria descriptions). **Until this is decided `npm run pit-wall -- --gate` fails, and so does the last step of `ci.yml`.** Recommendation: (a).
2. **Blue on phones.** §7 caps blue at 2% of a viewport. At 390×844 one primary button with a three-word label is 2.2% by itself, and the nav's Resume pill alone was 2.0–2.2% before it was made compact on phones. `scripts/scroll-audit.ts` allows 2.5% on the phone viewport and keeps 2% on desktop. Say so if phones should hold 2% too; the fix would be an outline (secondary) style for one of the two buttons.
3. **Print.** "One race report per page break" is implemented as "a race report never splits across pages" (`break-inside: avoid`). A forced break after every report gave 28 mostly empty pages.
4. **Upstream states.** Wireshark MR 11008 and Pumpkin PR 3145 show "Closed", because that is what the hosts' APIs return. Nothing on the site says "merged".
5. **Checkpoint approvals still open:** the signature variant (`public/img/signature-full.svg`, `-srini.svg`, `-srinivasan.svg`); the Livery Wall order (repo2graph, self-healing-deployment, doc2md-action, cairn, pennywright, tokenmiser, authormark-watch, multi-cloud-free-tier-platform, vfactor-solutions, pdf-tools, minecraft-server-setup, brainrot-study, multi-ai-toolkit, azure-pipeline-trigger); the `/season/` rounds (`lib/data/timeline.ts`); the image captions (`lib/data/images.ts`).

### Actuals: what to supply from the main PC

Each item is a visible `TODO(srini): …` on the site, or a placeholder asset, until it is supplied.

**A. Facts to type in**

| # | What | Where |
|---|---|---|
| A1 | The year for 11 private projects: multi-ai-toolkit, zim-assistant, simple-actions, wix-installer-template, pi-image-tools, matter-test-harness-image-builder, imgautomation, azure-pipeline-trigger, pi-image-shrink, local-photo-browser, speedtestdd | `lib/projects.ts`, each `year: "TODO(srini): year"` |
| A2 | The date AITrading PR #15 was opened (the upstream repo is private) | `lib/data/timeline.ts`, line 130 |
| A3 | A working verify link for the LinkedIn certificate "Ansible Essential Training": the current URL returns 404 | `lib/certs.ts`, line 33 |
| A4 | Check by hand that the LinkedIn profile and certificate links open: LinkedIn blocks the link checker | `npm run links -- --external` lists them as "refused" |
| A5 | The "Last updated" dates: `/privacy/` says 3 December 2026 (rewritten in this build), `/terms/` says 18 August 2026. Set both to the launch date if the text is final | `lib/data/profile.ts`, lines 522 and 616 |
| A6 | Read the hobby line "The reason the first two genres in the library below are puzzle and detective games." and the other Pursuits copy | `lib/data/gaming.ts` |

**B. Tokens and logins (never committed)**

| # | What | Why |
|---|---|---|
| B1 | `GITHUB_TOKEN=…` in `.env.local` (a fine-grained token with public read access is enough) | `npx tsx scripts/fetch-github.ts` needs it for the weekly contribution data. Until then the first Telemetry chart shows a `TODO(srini)` line. In CI the workflow's own token is passed; check on the first run that the contribution query succeeds with it, and if not add a repository secret |
| B2 | A Sketchfab login | to download the helmet model |
| B3 | Nothing for Formspree | the form posts to the existing endpoint in `lib/data/profile.ts` |

**C. Assets**

| # | Placeholder now | Final | How |
|---|---|---|---|
| C1 | `components/gl/PlaceholderBust.tsx` (primitives) | Srinivasan's head scan as a GLB in `public/models/` | Scan, clean up in Blender, keep the neck-pivot contract documented in the file |
| C2 | `components/gl/PlaceholderHelmet.tsx` | "Hight detail racing helm" by radityoarifn (CC BY) | Download, check UVs and visor separation, apply the #78 livery, decimate; fill in the `TODO(srini)` in `CREDITS.md` and add a `REUSE.toml` annotation. If the mesh fails the checks, options 1 and 2 are in "Helmet base shortlist" above |
| C3 | SVG bust and helmet in `components/sections/Hero2D.tsx` | 24 rendered frames (`HERO_2D_FRAMES` in `lib/shell/head.ts`) and a traced outline (`lib/livery.ts`, `public/img/helmet-mask.svg`) | Render from the fitted model |
| C4 | Hotspot positions in `components/sections/DeepDive.tsx`; the flat visor frame in the footer; the CSS stand-ins for the camera moves in `DeepDive.tsx` and `Season.tsx` | Positions on the real helmet; the WebGL helmet interior; Theatre.js camera moves (Theatre.js is not installed yet) | After C2 |
| C5 | Side views drawn in code in `components/sections/Split.tsx` | Renders of the fitted helmet | After C2 |
| C6 | `components/rive/UiGlyphs.tsx`, `TrackGlyph.tsx`, the CSS visor wipe, the rotate glyph | `ui.riv`, `tracks.riv`, `transition.riv`, `rotate.riv` in `public/rive/` | Build in Rive with the input names in `lib/rive.ts`, then set the flag on line 42 of that file |
| C7 | Synthesised beep and rev in `lib/shell/audio.ts` | CC0 recordings | Optional. List each file and source in `CREDITS.md` |
| C8 | Five screenshot tiles that read `TODO(srini): screenshot of …`: self-healing-dashboard, pdf-tools-app, doc2md-site, vfactor-site (desktop), pdf-tools-phone (phone); the three menu images come from the same set | Real screenshots as AVIF and WebP | `npx tsx scripts/shoot-tools.ts`, then `npx tsx scripts/prep-images.ts`; clear `pending` in `lib/data/images.ts` |
| C9 | `public/og.png`, a typeset card | A helmet render per page | After C2; `scripts/icons.ts` writes the current one |
| C10 | The signature path from `lib/signature.ts` | The Hershey single-line version of the approved variant | `scripts/assets.ts` |
| C11 | Track outlines on `/season/` (invented shapes, not real circuits) and the gravel scene on the 404 | Final drawings, or approve these as they are | `components/rive/TrackGlyph.tsx`, `app/not-found.tsx` |

### Not done in Part A, by design or by limit

- Real-device checks: iOS Safari, Android Chrome, touch feel of the carousels and the hold-to-reveal, sound.
- `polish-review` with a critique by a fresh subagent, and the QA subagent's adversarial pass (§6). No subagents were run in the resumed sessions.
- AA contrast sampled from composited pixels in the scroll audit; Rive canvas checks (there are no `.riv` files yet).
- Screenshots at 1920×1080 and 768×1024, and a Firefox run.
- The deploy workflow's health check and rollback have never run: they first run on a real deploy. Read the `verify` job in `.github/workflows/deploy.yml` before the first merge to `main`.
- Done 4 December: the nav gets a solid graphite backing with a hairline once the page scrolls past 8 px, so page text no longer runs through it.
- Console noise that is not ours: `THREE.Clock` deprecation from `@react-three/fiber` 9.8.2 with three 0.187, and "preloaded but not used" warnings for fonts on a few pages.
- Mona Sans has no small-caps feature, so the §7 small-caps option is unused.
- Home loads 418 KB of script against a 450 KB budget. The GLTF and Rive loaders arrive in Part B and have about 32 KB of room; measure with `npm run pit-wall` after adding each.

## Part B1 (laptop, 2026-12-08)

Brief: `PROMPT.md` **v13** (from the bundle; v8 was in the repo). v13 replaces the head scan with a frame sequence from Srinivasan's clip, makes the helmet cel-shaded, and splits Part B into B1 (this laptop, light tools) and B2 (main PC: Rive, optional Blender).

### Setup
- The bundle had been unzipped into `srinidevops-f1-bundle/`, not the repo root. Its 34 original skills were copied into `.claude/skills/`, the clip into `assets-src/head/lookup.mp4`, the diagram profile into `~/.diagram-design/profiles/`. `srinidevops-f1-bundle/` is git-ignored (it holds the watermarked clip) and ESLint ignores it.
- **ffmpeg 9.1** (Gyan essentials) installed to `%LOCALAPPDATA%\Programs\ffmpeg-9.1-essentials_build\bin` and the user PATH. winget failed: this network times out on GitHub's release-asset host, so the same build came from gyan.dev, SHA-256 checked against gyan.dev's published sum.
- **Context7:** the remote endpoint `mcp.context7.com` times out on this network; replaced in the user config by the local stdio server (`npx -y @upstash/context7-mcp`), which connects.
- Baseline (Step 1) matched Part A's table; the only difference was lint on the unzipped bundle, now ignored.
- Not installed: `realesrgan-ncnn-vulkan` (Intel UHD only). Lanczos used instead: **B2 rerun**.

### Done
- **Head (C1, now the clip):** `scripts/head-frames.ts`. Source 720×1280, 24 fps. Look-up starts at source frame 5, hold frame 60 (thresholds relative to the largest frame-to-frame change: start 15%, hold under 10% for 0.5 s). Crop y 160–1132, ending above the sparkle watermark (top at y ≈ 1135; cut off, never painted out). 48 px eased fade at the bottom and the sides. Desktop: 27 look-up frames + hold at 741×1000, **917 KB total, largest 34.4 KB** (budget 45 KB each, 1.3 MB). Phone: 24 frames at 720×900, 654 KB.
  - **Key:** ffmpeg's `chromakey` works on chroma only and removed the black hair, eye whites and navy suit (the green is unsaturated). Replaced by a green-difference matte with despill in the script, then the 1 px choke and 1 px feather. Contact sheets on dark and light (`.cache/head/`): no fringe, patches legible.
  - Played from `ImageBitmap`s into one texture (3D) or one canvas (2D) (`lib/hero/frames.ts`); other bitmaps are closed once the hold frame shows. Frame 0 and the hold frame decode first. Off home, after the loader, or with reduced motion only the hold frame is fetched.
  - The hold frame is also the no-JS hero (`<picture>` under the 2D canvas), section 5's head and the JSON-LD `Person` image.
- **Pose:** `headPose` is now `{ rise, look, dip }`. The look-up runs linearly through the frames (the clip has its own easing); the 2° dip rotates the plane about the neck pivot (x 365, y 695 on the hold frame). The reveal arms only on the hold frame.
- **Helmet (C2):** "Hight detail racing helm" by radityoarifn, **CC BY 4.0** (from the GLB's metadata), via the Sketchfab MCP, no key needed. `scripts/prep-helmet.ts` → `public/models/helmet.glb`, 337 KB, 49,542 triangles, meshes `shell` + `visor`, meshopt. UVs are a non-overlapping scan atlas; the visor was painted in the texture and was split along triangle edges (ragged). Credited in `CREDITS.md`, `REUSE.toml`, `LICENSES/CC-BY-4.0.txt`. Loader and decoder are dynamic imports (outside the home bundle).
- **Cel look:** `lib/hero/celMaterial.ts`. MeshToonMaterial with a 3-band hard ramp; inverted-hull ink outline in view space, width 0.278% of the head frame's height (2.78 px at 1,000 px, measured on the hold frame). Visor, livery and crown stripe are drawn in the shader from helmet-space position (UVs not used): a rounded visor with one hard highlight, the side-view livery projected planar from both sides (right side mirrored with "78" redrawn so it reads), the blue stripe over the crown.
- **Fit:** `lib/hero/helmetFit.ts` (position −0.01, −0.06, 0; scale 1.35; pivot space). Checked with the full reveal at 1440×900 and 1920×1080: the shell covers the hair, the chin bar closes under the jaw, the visor sits on the eyes.
- **2D helmet (C3):** `scripts/helmet-svg.ts` traces the hold frame's silhouette → `lib/hero/helmet2d.ts`, `public/img/helmets/s78-front.svg`, `s78-34.svg`. Cel fills, two shade bands, ink 2.6 px at 900 px. Used by `Hero2D`. Fit check: 0 head pixels outside the shell.
- **Renders (C5, C9):** `scripts/render-helmets.ts` (esbuild harness + Playwright, same lib/hero modules). `public/img/head/helmet-over.*` for section 5 (the crossfade now fades only the helmet in), `public/og.png` and `public/img/og/{work,garage,season,crew,pit-wall}.png`, wired through `pageMetadata` by canonical path.
- **Screenshots (C8):** all five tiles captured and prepared, none pending. `shoot-tools.ts` now declines consent banners (vfactor showed one).
- Deleted: `components/gl/PlaceholderBust.tsx`, `PlaceholderHelmet.tsx`.

### Open (B1)
- C4 is done on the laptop: hotspots on the real helmet (`lib/hero/hotspots.ts`), the WebGL helmet interior in the footer (`components/gl/HelmetInterior.tsx`), Theatre.js camera keyframes (`lib/hero/theatre-state.json`).
- Chrome DevTools traces against §15 ("B1, laptop"), Checkpoint 1b, then Phase 4 minus Rive.
- Per-project social cards (§6: each project's livery) are not rendered; `render-helmets.ts` needs a livery option.
- `render-helmets.ts` reads Titillium Web from the `next/font` build output, so it must run after a build; vendor the font if it should run on a clean checkout.
- The ink outline shows small marks in a few concave spots near the crown, and crosses the "7" on the cheek. Tune at Checkpoint 1b.

### B2 reruns added
- Real-ESRGAN upscale of the head frames (`head-frames.ts` uses it automatically when `realesrgan-ncnn-vulkan` is on PATH).
- Optional Blender: a modelled visor and a livery UV layout (the shader projection makes both optional).

### Reference pass and full check (2026-12-08)

Srinivasan asked whether the site is similar to landonorris.com and to make it similar within the skill rules, smooth the scrolling and add realistic detail. Compared at matching scroll depths (Playwright, 1440×900). Same structure and stack (Lenis lerp 0.1, ScrollTrigger, Rive); the gaps were execution. Techniques were matched; no branding, copy, colours or assets were taken from it.
- **Scroll:** frame times measured on the laptop's Intel UHD (production build): 60 fps median in every section, but first-pass stalls of 417 ms (track), 183 ms and 83 ms. They were first-time image decodes and GPU uploads; a second pass had none. `lib/shell/warm.ts` now decodes each section's images within 1.5 viewports. The carousel bend is written to each card's transform instead of a CSS variable on the row (motion-craft §1.4). The track moves 1.6 px sideways per px scrolled. Page height 24,730 → 22,697 px (reference 13,581).
- **Helmet hall of fame:** every project's livery rendered on the 3D cel helmet (`scripts/render-helmets.ts --projects`, 23 renders, 8.6–15.7 KB AVIF), on a raised graphite plate with a hairline ring so dark liveries stay visible. Per-project social cards wired for rendered projects only.
- **Surface detail:** `scripts/contours.ts` generates survey-map contour lines (seeded, own) behind statement, pit stop, partners and footer at 6%, and a static film grain over the page at 3.5%.
- **Full check:** typecheck, lint, audit (0 tells), links (1,462, none broken), pit wall (home 432.8 KB of 450), scroll audit (721 steps), Playwright on Chromium and WebKit, and a sweep of 38 routes at 1440×900 and 390×844 (console, failed or third-party requests, broken images, alt, sideways scroll, CLS, h1).
  - WebKit failed 17 tests: the CSP's `upgrade-insecure-requests` makes WebKit rewrite `http://127.0.0.1` to https (Chromium exempts localhost), so nothing loaded. `scripts/lib/serve.ts` drops that directive from HTML on the local HTTP server only; production is unchanged. This also affected CI's WebKit job.
  - One test read `overscrollBehaviorY`, which WebKit doesn't expose; now `getPropertyValue`, guarded by `CSS.supports`.
  - The sweep caught a transient sideways overflow on `/crew/` mid-animation; `body` now has `overflow-x: clip`.

### Asked of Srinivasan (reference pass)
- Real photographs of him (5–10, his own or with rights), each with place and year, for the horizontal strip: the reference's strongest detail is real photography, and the design rules rank real photos above renders.
- Approve a signature variant (`public/img/signature-*.svg`), so the drawn signature can replace the placeholder.

### Decisions for Srinivasan (from B1)
- The doc2md screenshot shows the empty converter (drop zone and options), but its alt says "showing a document converted to Markdown". Suggested alt: "The Doc2MD Converter in the browser, with its drop zone and OCR options."
- The vfactor screenshot shows the client's own figures ("35+ yrs", "5–7 days", "100%"): their site's content, not our captions. Keep, or crop?
- The social cards show the helmet turned ~69°, not 35°, so the "78" on the cheek is visible.

---

## Part B handoff

On the main PC, in this order:

1. `git fetch && git switch f1-redesign && npm ci && npx playwright install chromium webkit`.
2. Restore the git-ignored files:
   - the 34 original skills: unzip `srinidevops-f1-bundle.zip` at the repo root
   - the `diagram-design` profile: copy `.claude/skills/diagram-craft/diagram-design-profile.md` to `~/.diagram-design/profiles/srinidevops-f1.md` (the `.diagram-design` marker is committed)
   - `.env.local` with `GITHUB_TOKEN` (B1)
   - the head scan into `assets-src/`
3. `npx tsx scripts/fetch-github.ts && npm run build && npm run audit && npm run links && npm test && npm run scroll-audit && npm run pit-wall`. All but the pit wall gate should pass as they do here.
4. Type in the facts (A1 to A6) and make the five decisions above.
5. Assets in dependency order: C2 and C1 (model and scan), then C3, C4, C5, C9; C6 (Rive) and C8 (screenshots) are independent; C7 is optional.
6. After each asset: `npm run build && npm run pit-wall` (budgets), `npm run scroll-audit`, and `npm run lighthouse` with `LH_MACHINE="main PC"`.
7. Re-render everything derived from the placeholders: hero frames, helmet outline, liveries (`npx tsx scripts/assets.ts`), social cards.
8. Run the checkpoint reviews that Part A could not (`polish-review` with a fresh critique, real devices), then the §18 definition-of-done list in `PROMPT.md`.
9. Merge and deploy only on Srinivasan's word. After launch: resubmit the sitemap in Search Console (§17).

**On the temporary laptop, before handing it back:** sign out of Claude Code (`/logout`) and of GitHub (`gh auth logout`, and the Git credential in Windows Credential Manager), and delete this folder and `~/.claude/projects/` if the laptop is not yours.

---

## v14 (laptop, 2026-12-09)

Owner decisions are in the top block of `PROMPT.md` (v14). Work landed on the laptop, in parallel agents with a shared build lock (`scripts/build-locked.ts`):

- **Circuit-board textures** replace the survey contours: `scripts/pcb-traces.ts` writes `public/img/pcb/{statement,pit,partners,footer}.svg`, a different seed per section.
- **Season circuits:** every round has a different real circuit (`scripts/circuits.ts`, `data/circuits.geojson` from bacinger/f1-circuits, MIT), drawn on in CSS; credited in `CREDITS.md` and `REUSE.toml`.
- **Reference pass:** ghost helmet outline and a reshaped reveal; red visor page wipe and page-head entrances; head at about 58% of viewport height; display-size Statement; real diagram on livery card hover with a red trace; helmet art in inner page heads (1024 px and up); 404 kerb; footer link hover.
- **Routes renamed:** `/work/` (Work), `/garage/` (Garage), `/season/` (Season), `/crew/` (Crew); `/pit-wall/` and `/projects/<slug>/` unchanged. The home split reads THE DAY JOB / THE GARAGE ("See the work", "Open the garage"). The old names are `noindex` redirect stubs that keep an incoming `#anchor`; `/projects/`, `/certifications/` and `/hobby/` go straight to the new paths. OG cards renamed and re-titled (`public/img/og/{work,garage,season,crew}.png`).
- **Photo strip (ready, empty):** greyscale at rest, full colour near the viewport centre, small parallax, caption "PLACE, YEAR". With no photos the track is unchanged.

### Photos (Srinivasan supplies them on the main PC)

1. Put the originals in `assets-src/photos/` (git-ignored; metadata including GPS is stripped on prep).
2. Beside them, `photos.json`, in track order: `[{ "file": "...", "place": "...", "year": 2024, "alt": "...", "focal": [0.5, 0.4] }]` (`focal` optional).
3. `npx tsx scripts/prep-images.ts`, then build, then commit `public/img/photos/` and `lib/data/images.ts`.

---

## v15 (laptop, 2026-12-10)

The state at hand-over to the main PC. Owner decisions: the top block of `PROMPT.md`. What is left: `PART_B_PROMPT.md`. Where this section and an older one disagree, this one is right.

### What exists

- **Pages:** `/`, `/work/`, `/garage/`, `/season/`, `/crew/`, `/pit-wall/`, 23 project pages, privacy, terms, thank-you, a 404 that suggests the nearest page, and redirect stubs for every old address. Each fact has one page (`tests/dedupe.spec.ts`).
- **Type:** the scale is in `app/globals.css`; Mona Sans, sentence case. **Menu:** `components/shell/Menu.tsx`, `menu.css`.
- **Hero:** `components/sections/Hero.tsx`, `Hero2D.tsx`, `lib/hero/helmetFit.ts`; the suit's missing sleeves come from `scripts/head-sleeves.ts`.
- **Visor dive:** `lib/hero/visorDive.ts`, `visorTrack.ts`, `DeepDive.tsx`; the phone's stills from `scripts/render-dive.ts`.
- **Helmets:** paint in `lib/hero/livery*.ts` (API at the top of `liveryTexture.ts`; a new project needs an entry in `liveryArt.ts`), shading in `celMaterial.ts`. Turning on hover: `components/helmet/`.
- **3D loading:** home starts it at once (`components/gl/stageLoader.ts`); other pages after they settle (`Shell.tsx`). No WebGL, phones and lite mode take the 2D path.
- **Also:** the team-radio terminal (backtick), pit wall laps and history, spec sheets and print sheets, the helmet morph, the timing tower, charts as build-time SVG.
- **Off or hidden on purpose:** sounds (`SOUNDS`), Rive (`RIVE_AVAILABLE`), the photo strip (until photos exist).

### Checks at hand-over

| Check | Result |
|---|---|
| Typecheck, lint, build | pass |
| Copy and design audit | 0 tells, 44 pages |
| Links | 1,960 internal, none broken |
| Scroll audit | 526 steps on 12 walks, no findings |
| Budgets | home 441.7 of 450 KB (3D), 232.2 of 250 KB (phone), other pages at most 24.5 of 60 KB |
| Tests | Chromium, WebKit and Firefox, no retries: 316 passed, 18 skipped, 3 failed; the causes were fixed or did not recur |

The laptop stalls for up to a minute under load, which times out a random page-load test now and then; the same tests pass when repeated. If that happens on the main PC, it is a real bug.

Unused files that can go: `public/img/helmets/s78-ghost.svg`, `s78-34*.svg`.
