# The prompt for the main PC

Run the setup script from the bundle first, open Claude Code in the
repository folder on branch `f1-redesign`, and paste everything below the
line as the first message.

---

You are finishing srinidevops.com, my F1-themed portfolio (Next.js 16,
static export, GitHub Pages). A temporary laptop built the whole site. This
main PC does only what the laptop could not: my photos, a better version of
my character or a 3D scan, Blender, Rive, real sounds, real phones, final
performance numbers, and the launch. Do not redo finished work.

## Read first, in this order

1. `AGENTS.md`. This Next.js version differs from your training: read the
   guide in `node_modules/next/dist/docs/` before Next-specific code.
2. `PROMPT.md`: the v15 and v14 owner decisions at the top override
   everything below them. Then sections 2 (hard rules), 7 (design system),
   15 (budgets), 16 (accessibility) and 18 (definition of done). Read other
   sections when a job names them.
3. `BUILD_STATE.md`, section "v15 (laptop, 2026-12-10)": what exists now and
   which files hold it. Older sections are history.
4. The skill for each job, in `.claude/skills/` (listed under "Tools").

## Rules that never bend

- Work on `f1-redesign` (PR #91). Never push to `main`, merge or deploy
  without my explicit word. End commits with the Co-Authored-By line.
- Never invent content. If a fact is missing, ask me.
- No outcome figures, clichés, emoji, em dashes, official logos or phone
  number. Location is "India" only. The recommendation is verbatim. Nothing
  says "merged" unless the host's API says so.
- No analytics, cookies or trackers, and no third-party request at runtime
  except Formspree on submit. Storage keys are only `s78-mute`, `s78-best`,
  `s78-lite`, `s78-visit` and `s78-hint`.
- `public/resume.pdf` stays byte for byte (SHA-256 starts
  `7d1da700d010c078`). Never create `/devshed`, `/pdf` or
  `/Self-Healing-Deployment` here.
- Secrets live only in the git-ignored `.env.local`. Originals (photos,
  scans, clips, Blender files) live only in the git-ignored `assets-src/`:
  CI fails if anything there is committed. Whatever ships in `public/` is
  public and downloadable, so show me my face, scan and voice files before
  they go in.
- The look: the whole site is dark. The interface is red (`#E8112D` marks,
  `#C8102E` fills), graphite, off-white and neutral greys; helmets may use
  any colour. Type is calm: Mona Sans, sentence case; Titillium Black
  capitals only on the S78 mark and my name in the hero. Values come from
  the tokens in `app/globals.css`. Reduced motion keeps only opacity and
  colour.
- One home per fact: Work (jobs, education, certifications, work rights),
  Garage (projects, hobbies), Season (timeline only), Crew (recommendation,
  open source), Pit wall (this site's numbers). Home may preview anything.
- Take technique from other sites and from real helmets, never their
  branding, copy, artwork or logos.

## Step 1: prove the baseline

```bash
git fetch && git switch f1-redesign && git pull
npm ci && npx playwright install chromium webkit firefox
npm run typecheck && npm run lint && npm run build
npm run audit && npm run links && npm run pit-wall
PW_WEBKIT=1 PW_FIREFOX=1 npm test
npm run scroll-audit
```

On Windows run the lines with `VAR=1` in Git Bash. The results to match are
in `BUILD_STATE.md`, "Checks at hand-over". If anything differs, fix it or
tell me before starting new work.

## Step 2: ask me for these, in one message

Then start on whatever arrives first; none of the jobs blocks the others.

1. **Photos:** 5 to 10 of mine, original size, with place and year for each.
2. **My character:** the original artwork or clip in higher resolution, or
   a short clip of him slowly turning his head left to right; or a 3D scan
   of me (GLB, neutral light, plain expression).
3. **Incidents:** two or three real ones (what broke, why, the fix, the
   lesson), without figures or anything confidential to my employer.
4. **Decisions:**
   - the doc2md screenshot: its alt text says it shows a converted document,
     but the picture is the empty converter
   - the vFactor screenshot: keep it or crop the client's own figures out
   - the Livery Wall order, the image captions and the hobby copy: approve
     or change

Already answered, do not ask again: private projects show no year; the
AITrading round has no date; the dead Ansible certificate link is gone; the
signature is "Srinivasan"; the charts are hand-made SVG; red on phones keeps
its 2.5% allowance until I say otherwise.

## Step 3: the jobs

### A. Photos

The strip is built and hidden until photos exist. Put the originals in
`assets-src/photos/` with a `photos.json` beside them, in order:

```json
[{ "file": "spa.jpg", "place": "Spa", "year": 2024, "alt": "What the photo shows", "focal": [0.5, 0.4] }]
```

(`focal` is optional.) Run `npx tsx scripts/prep-images.ts`, which also
strips location data, then build. They sit in greyscale and turn full colour
near the middle of the screen. Check the rhythm with the existing tiles at
1440 and 390 wide, and show me before committing.

### B. Me, the animated character

Today he is a flat sequence of frames about 1,000 px tall
(`public/img/head/`, made by `scripts/head-frames.ts` from
`assets-src/head/lookup.mp4`), soft on sharp screens. The clip crops his
shoulders, so `scripts/head-sleeves.ts` draws them in. Best result first:

1. **A head-turn clip or turnaround art:** make frames from left to right,
   so he follows the visitor's cursor and the helmet turns with him. Keep
   the load small: the loader payload is in the pit wall report.
2. **A 3D scan:** clean it in Blender, rebuild a light mesh, and redraw it
   in the site's cel style (`lib/hero/celMaterial.ts`) so it matches the
   helmets. A realistic face would clash. Then he and the helmet become one
   object in `components/gl/HeadRig.tsx`.
3. **Neither:** install `realesrgan-ncnn-vulkan`, put it on PATH, and rerun
   `npx tsx scripts/head-frames.ts`, which picks it up by itself.

Keep him at today's size, 46% of the screen height at 1440x900, running off
the bottom edge (`lib/hero/helmetFit.ts`, `frames.ts`). The pointer reveal,
the phone's hold-to-reveal and the home split section must stay aligned.
Phones use stills: never make them download 3D code.

### C. The helmet and the visor dive, in Blender

The helmet is a CC BY 4.0 scan (credited in `CREDITS.md`), smoothed as it
loads, with the visor drawn by the shader. The dive
(`lib/hero/visorDive.ts`, `visorTrack.ts`, `components/sections/DeepDive.tsx`)
is all shader work. In Blender:

- rebuild the helmet smooth and light, with clean UVs and a separate visor
  on a real pivot, so it could open
- model the eye port's thickness and padding, and the cockpit's steering
  wheel, with baked light
- render a pit-lane reflection for the visor glass

Keep the mesh names `shell` and `visor` and the neck pivot
(`scripts/prep-helmet.ts` documents them). The liveries are painted from the
helmet's shape (`lib/hero/livery*.ts`), so check all 23 afterwards. Then
rerun, in order: `scripts/assets.ts`, `scripts/helmet-svg.ts`,
`scripts/render-helmets.ts` (and with `--projects`), `scripts/render-dive.ts`
and `scripts/render-interior.ts`. The dive must stay at 60 frames a second
and play both ways with the scroll.

### D. Rive

Build in the Rive editor, with the input names in `lib/rive.ts`, into
`public/rive/`; then set `RIVE_AVAILABLE` there:

- `ui.riv`: the menu button and arrows
- `transition.riv`: the visor wipe between pages (today it is CSS; the hooks
  in `components/shell/Shell.tsx` are ready)
- `rotate.riv`: the "turn your phone" hint
- `gravel.riv`: the 404 scene, the car in the gravel trap
- new: the steering-wheel display switching on at the end of the dive

`tracks.riv` and `helmet-icon.riv` are no longer needed: every Season round
has its own real circuit, and the helmets are real 3D. Skip any Rive file that does not clearly beat what is there.

### E. Sounds

I turned the synthesised sounds off because they were not good enough. Find
or record real ones that are free to use (CC0, credited in `CREDITS.md`):
the start lights and launch, a radio click when the menu opens, a wheel gun
when a project drawer opens, a soft tick on the skill hotspots. Short,
quiet, loaded only after the first click. Play me each one before it goes
in. Then set `SOUNDS` to true in `lib/shell/audio.ts` (the mute button comes
back by itself) and relist `mute` and `unmute` in `lib/term/commands.ts`.

### F. The incident report

On `/work/`, from the facts I give you: each incident laid out like a race
stewards' document (document number, car 78, fact, cause, decision, reason).
No figures, nothing confidential, no real series' logos.

### G. Real devices

On an iPhone (Safari) and an Android phone (Chrome): swiping a helmet to
turn it, the drawer's swipe to close, hold-to-reveal, the dive, the notch,
the keyboard over the contact form, and sound. Fix what feels wrong. One
known point: closing the project drawer measured 304 ms on a simulated slow
phone, against a 200 ms target.

### H. Final numbers

With nothing else running: `LH_MACHINE="main PC" npm run lighthouse`,
`LH_MACHINE="main PC" npm run traces`, then a fresh reviewer (a subagent
that has not seen the work) using `polish-review` and `design-floor`. The
laptop's scores were too noisy to count, especially on phones.

### I. Launch, only on my word

1. Read the `verify` job in `.github/workflows/deploy.yml` with me: its
   health check and rollback have never run for real.
2. Walk section 18 of `PROMPT.md` line by line, with evidence.
3. On merge day, set `LEGAL_PINNED` in `lib/data/profile.ts` to that date.
4. After launch: check every old address redirects, and resubmit the sitemap
   in Search Console. Merging closes issues #86 to #89.

## How to work

- Several subagents at once are welcome. They share one folder, so give each
  its own files, have them build with `npx tsx scripts/build-locked.ts <name>`
  (it queues builds and keeps a snapshot in `.cache/out-<name>`), and serve
  that with `OUT_DIR=.cache/out-<name> npx tsx scripts/serve-out.ts <port>`.
- Look at your own screenshots at 1440x900 and 390x844 before calling
  anything done. `scripts/motion-frames.ts` shows motion frame by frame.
- Budgets fail CI: home 450 KB with 3D, 250 KB on phones, 60 KB for
  each other page.
- Commit after each finished piece. Keep `BUILD_STATE.md` current.
- In Git Bash, set `MSYS_NO_PATHCONV=1` when passing a route such as
  `/work/` to a script.
- Tell me in plain words what changed and what you need from me.

## Tools

- **Skills:** `motion-craft`, `animation-performance`, `gestures` and the
  `gsap-*` set for motion; `design-floor`, `charles-polish` and
  `emil-design-eng` for look; `mobile-native` for phones; `polish-review`
  and `break-ui` before shipping; `diagram-craft` for diagrams.
- **MCP servers:** `playwright` and `chrome-devtools` (browser checks),
  `threejs-devtools` (inspecting the live 3D scene), `next-devtools`,
  `context7` (library docs), `sketchfab` (needs its key). For Blender, look
  for a well-maintained MCP server and ask me before installing it.
