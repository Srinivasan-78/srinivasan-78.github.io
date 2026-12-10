# Part B: the prompt for the main PC

Open Claude Code in this repository on the main PC, on branch
`f1-redesign`, and paste everything below the line as the first message.

---

You are continuing the srinidevops.com F1 rebuild. Part A was done on a
temporary laptop with no Blender, no Rive and no MCP servers, so the site is
complete in structure and runs on placeholder assets. Part B is split in
two. Part B1 ran on the same laptop with light tools (ffmpeg, Playwright,
the Sketchfab MCP) and already replaced most placeholders: the head frames,
the helmet, the 2D path, the renders, the screenshots, the footer interior
and the camera moves. This machine is the main PC: Part B2 does what needs
the Rive app, the GPU and real devices, takes the decisions still open, and
gets the site ready to ship. Do not redo the B1 work.

## Read first, in this order

1. `AGENTS.md` (the Next.js notice: read the guide in
   `node_modules/next/dist/docs/` before writing code for this version).
2. `BUILD_STATE.md`, sections "Part B1", "Part A close-out" and "Part B
   handoff". They hold the check results, the open decisions, the list of
   actual values and assets to supply (A1 to A6, B1 to B3, C1 to C11), what
   B1 finished, the B2 reruns and the order of work.
3. `PROMPT.md`, the build brief (v13; "Two-machine mode" in §5 defines B1
   and B2). Read the sections a task names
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
  off-white (`#0F0F10`, `#F5F5F4`), neutral greys; red `#E8112D` for small
  marks, `#C8102E` for fills that carry text (5.4:1 with the off-white),
  never more than 2% of a viewport; sizes, spacing, easing and durations from the tokens in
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
bundle, the diagram profile, `.env.local` with `GITHUB_TOKEN`, and the
head clip at `assets-src/head/lookup.mp4`, which is in the bundle zip; it
is needed only for the Real-ESRGAN rerun). Then run the baseline and confirm it matches the
table in "Checks at close":

```bash
npx tsx scripts/fetch-github.ts
npm run typecheck && npm run lint && npm run build
npm run audit && npm run links && npm test
npm run scroll-audit && npm run pit-wall
```

Compare with "Reference pass and full check" under "Part B1" as well.
Only the chart chunk should be over budget. If anything else fails, fix
that before starting new work, and tell me what differed from the laptop.

## Step 2: ask me for these, in one message

Use placeholders for nothing on this machine: ask, then type in what I give
you.

- Two or three real incidents I have handled (what broke, why, the fix, the
  lesson; no outcome figures, nothing confidential to my employer), for a
  race-steward-style incident report on `/work/`.

Already answered on 10 December 2026, do not ask again: private projects
show no year; the AITrading round has no date; the dead Ansible certificate
link is gone; the signature is the "Srinivasan" one; and the "Last updated"
date on `/privacy/` and `/terms/` is the day the PR is merged (pin it in
`LEGAL_PINNED`, `lib/data/profile.ts`, at merge).

- Decision 1: the chart budget. Raise it to 190 KB (recommended), or
  rebuild the three charts as hand-made SVG.
- Decision 2: red on phones. Keep the 2.5% allowance, or hold 2% and make
  one of the two buttons an outline.
- The decisions B1 added ("Decisions for Srinivasan (from B1)"): the
  doc2md alt text, the vfactor screenshot (keep or crop), the social-card
  angle.
- Approvals: the Livery Wall order, the `/season/`
  rounds, the image captions, the hobby copy (A6).

## Step 3: the assets, in dependency order

Follow table C in `BUILD_STATE.md`. Each row names the placeholder file and
what replaces it. B1 already did several rows on the laptop; they are
listed first so you do not repeat them.

Done on the laptop (B1), do not redo:

- **C2, the helmet.** "Hight detail racing helm" by radityoarifn (CC BY
  4.0), downloaded through the Sketchfab MCP and prepared by
  `scripts/prep-helmet.ts` into `public/models/helmet.glb` (meshes `shell`
  and `visor`). Credited in `CREDITS.md`, `REUSE.toml` and
  `LICENSES/CC-BY-4.0.txt`. The cel look is `lib/hero/celMaterial.ts`; the
  livery and visor are drawn in the shader, so Blender is not needed.
- **C1, the head.** No longer a scan: brief v13 uses a frame sequence from
  my clip. `scripts/head-frames.ts` writes `public/img/head/` (look-up
  frames and the hold frame). Never a stock head.
- **C3.** The 2D-path frames in `public/img/hero-2d/` and the traced
  helmets from `scripts/helmet-svg.ts` (`lib/hero/helmet2d.ts`,
  `public/img/helmets/s78-front.svg`, `s78-34.svg`).
- **C4.** Hotspot positions on the real helmet (`lib/hero/hotspots.ts`),
  the WebGL helmet interior in the footer
  (`components/gl/HelmetInterior.tsx`, `lib/hero/interior.ts`) and the
  Theatre.js camera moves (`lib/hero/theatre.ts`, keyframes in
  `lib/hero/theatre-state.json`).
- **C5, C9.** `scripts/render-helmets.ts`: the helmet render for section 5
  (`public/img/head/helmet-over.*`), `public/og.png`, the social card per page in `public/img/og/`,
  and per-project cards in `public/img/og/projects/`.
- **C8, screenshots.** All five captured with `scripts/shoot-tools.ts` and
  prepared with `scripts/prep-images.ts`; none is `pending` in
  `lib/data/images.ts`.

Still to do here (B2):

1. **B2 reruns.** Real-ESRGAN: put `realesrgan-ncnn-vulkan` on PATH and
   rerun `npx tsx scripts/head-frames.ts` (the laptop used Lanczos; the
   script picks the upscaler up by itself). Blender: rebuild the helmet
   mesh smooth, with clean UVs and a separate visor on a real pivot (today
   the scan is smoothed as it loads, and the visor is drawn by the shader). If the frames change, rerun `scripts/helmet-svg.ts` and
   `scripts/render-helmets.ts` after a build.
2. **C6, Rive.** `ui.riv`, `tracks.riv`, `transition.riv`, `rotate.riv`
   with the input names in `lib/rive.ts`, then set `RIVE_AVAILABLE` in
   that file.
3. **C7, sounds.** I turned the synthesised sounds off on the laptop
   because they were not good enough. Find or record real ones, free to use
   (CC0, credited in `CREDITS.md`): the start lights and launch, a radio
   click when the menu opens, a wheel gun when a project drawer opens, and
   a soft tick on the skill hotspots. Keep them short and quiet, load them
   only after the first click, let me hear each one before it goes in, then
   set `SOUNDS` to true in `lib/shell/audio.ts`: the mute button comes
   back by itself. Restore the terminal's mute and unmute commands.
4. **C11**: the animated 404 scene (Rive). The track outlines are done: each
   Season round has its own real circuit.

After every asset:

```bash
npm run build && npm run pit-wall    # home has about 32 KB of room
npm run scroll-audit
LH_MACHINE="main PC" npm run lighthouse
```

A step is not done until the checks pass and you have looked at the result
in a browser at 1440×900 and 390×844.

## Step 4: what the laptop could not do

- Reference-machine numbers: `LH_MACHINE="main PC" npm run lighthouse` and
  `LH_MACHINE="main PC" npm run traces` against §15. The laptop's runs are
  labelled "B1, laptop" (Intel UHD) and are not the final numbers.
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
