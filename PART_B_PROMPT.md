# Part B: the prompt for the main PC

Open Claude Code in this repository on the main PC, on branch
`f1-redesign`, and paste everything below the line as the first message.

---

You are continuing the srinidevops.com F1 rebuild. Part A was done on a
temporary laptop with no Blender, no Rive and no MCP servers, so the site is
complete in structure and runs on placeholder assets. This machine is the
main PC: Part B replaces the placeholders with the real assets, takes the
decisions Part A left open, and gets the site ready to ship.

## Read first, in this order

1. `AGENTS.md` (the Next.js notice: read the guide in
   `node_modules/next/dist/docs/` before writing code for this version).
2. `BUILD_STATE.md`, sections "Part A close-out" and "Part B handoff".
   They hold the check results, the open decisions, the list of actual
   values and assets to supply (A1 to A6, B1 to B3, C1 to C11) and the
   order of work.
3. `PROMPT.md`, the build brief (v8). Read the sections a task names
   before doing that task: §2 hard rules, §7 design system, §13 assets,
   §17 checks, §18 definition of done.

## Rules that never bend

- Work on `f1-redesign`. Never push to `main` and never deploy without my
  explicit word. Commits end with the Co-Authored-By line for the model in
  use.
- No invented content. An unknown fact is a visible `TODO(srini): ...` on
  the page until I give you the value.
- No outcome figures, no AI-cliché words, no emoji, no em dashes, no
  official logos, no phone number, location "India" only.
- No analytics, cookies or trackers. No third-party request at runtime
  except Formspree on submit. Storage keys are only `s78-mute`, `s78-best`,
  `s78-lite`, `s78-visit`, `s78-hint`.
- `public/resume.pdf` stays byte for byte (SHA-256 starts
  `7d1da700d010c078`). Never create `/devshed`, `/pdf` or
  `/Self-Healing-Deployment` in this repo.
- The recommendation text is verbatim. Nothing says "merged" unless the
  host's API says so.
- Secrets live only in the git-ignored `.env.local`.
- Design system (§7): Titillium Web and Mona Sans only; graphite and
  off-white; blue `#1F6FFF` for small marks, `#1365F4` for fills that carry
  text; sizes, spacing, easing and durations from the tokens in
  `app/globals.css`; hover only inside the hover media query; reduced motion
  keeps opacity and colour only.
- **The whole site is dark.** I asked for one even format on 4 December
  2026, so no section alternates to a light theme. Keep new sections on
  `data-theme="dark"`.

## Step 1: set up and prove the baseline

```bash
git fetch && git switch f1-redesign && git pull
npm ci
npx playwright install chromium webkit
```

Restore the git-ignored files listed under "Part B handoff" (the skills
bundle, the diagram profile, `.env.local` with `GITHUB_TOKEN`, the head
scan in `assets-src/`). Then run the baseline and confirm it matches the
table in "Checks at close":

```bash
npx tsx scripts/fetch-github.ts
npm run typecheck && npm run lint && npm run build
npm run audit && npm run links && npm test
npm run scroll-audit && npm run pit-wall
```

Only the chart chunk should be over budget. If anything else fails, fix
that before starting new work, and tell me what differed from the laptop.

## Step 2: ask me for these, in one message

Use placeholders for nothing on this machine: ask, then type in what I give
you.

- A1: the year for each of the 11 private projects.
- A2: the date AITrading PR #15 was opened.
- A3: a working verify link for "Ansible Essential Training" (the current
  one returns 404).
- A5: the "Last updated" dates for `/privacy/` and `/terms/`.
- Decision 1: the chart budget. Raise it to 190 KB (recommended), or
  rebuild the three charts as hand-made SVG.
- Decision 2: blue on phones. Keep the 2.5% allowance, or hold 2% and make
  one of the two buttons an outline.
- Approvals: the signature variant, the Livery Wall order, the `/calendar/`
  rounds, the image captions, the hobby copy (A6).

## Step 3: the assets, in dependency order

Follow table C in `BUILD_STATE.md`. Each row names the placeholder file and
what replaces it.

1. **C2, the helmet.** Download "Hight detail racing helm" by radityoarifn
   from Sketchfab (CC BY). In Blender: check the UVs, separate the visor,
   apply the #78 livery, decimate. Export a GLB to `public/models/`. Record
   the licence and the changes in `CREDITS.md` and add a `REUSE.toml`
   annotation in the same commit. If the mesh fails the checks, stop and
   show me options 1 and 2 from the shortlist.
2. **C1, the head.** My scan from `assets-src/`, cleaned up, as a GLB with
   the neck-pivot contract documented in
   `components/gl/PlaceholderBust.tsx`. Never a stock head.
3. **C3, C4, C5, C9** (they need the fitted helmet): the 24 hero frames and
   the traced outline for the 2D path, the real hotspot positions, the
   WebGL helmet interior for the footer, the Theatre.js camera moves, the
   side views in the split section, the social card per page.
4. **C6, Rive.** `ui.riv`, `tracks.riv`, `transition.riv`, `rotate.riv`
   with the input names in `lib/rive.ts`, then set the flag in that file.
5. **C8, screenshots.** `npx tsx scripts/shoot-tools.ts`, then
   `npx tsx scripts/prep-images.ts`, and clear `pending` in
   `lib/data/images.ts`.
6. **C7, C10, C11**: CC0 sounds (optional), the Hershey signature of the
   variant I approve, the final track outlines and the 404 scene.

After every asset:

```bash
npm run build && npm run pit-wall    # home has about 32 KB of room
npm run scroll-audit
LH_MACHINE="main PC" npm run lighthouse
```

A step is not done until the checks pass and you have looked at the result
in a browser at 1440×900 and 390×844.

## Step 4: what Part A could not do

- Checks on real devices: iOS Safari, Android Chrome, touch on the
  carousels and the hold-to-reveal, sound.
- `polish-review` with the critique by a fresh subagent, and the
  adversarial QA pass (§6).
- AA contrast sampled from composited pixels in `scripts/scroll-audit.ts`,
  and checks on the Rive canvases.
- Screenshots at 1920×1080 and 768×1024, and a Firefox run.
- Read the `verify` job in `.github/workflows/deploy.yml` with me before
  the first merge: the health check and the rollback have never run.

## Step 5: finish

Work through the §18 definition-of-done list in `PROMPT.md` and tick each
line with evidence. Keep `BUILD_STATE.md` current as you go: move items
from "Actuals" to done, record every decision with its date. When all of it
is green, show me the pit wall numbers, the Lighthouse table and a
screenshot set, and wait for my word before anything touches `main`. After
launch, resubmit the sitemap in Search Console.
