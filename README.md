# srinidevops.com

The portfolio of Srinivasan Vijayaraghavan, Site Reliability & AI Engineer.
A static site with a Formula 1 theme: a start-light loader, one 3D head and
helmet that follows the page, a livery wall where every project gets its
own helmet, and a pit wall that shows the numbers each build shipped with.

This README describes the `f1-redesign` branch. The build brief is
`PROMPT.md`; the running state of the build, including what is still a
placeholder, is `BUILD_STATE.md`.

## What it is

- **Static.** Next.js App Router with `output: "export"`. The build writes
  plain HTML, CSS and JavaScript to `out/`, and GitHub Pages serves it.
  There is no server, no database and no account system.
- **Private by construction.** No analytics, no cookies, no trackers and no
  third-party requests at runtime. The one exception is the contact form,
  which posts to Formspree only when a visitor presses Send. The browser
  stores at most five small flags (`s78-mute`, `s78-best`, `s78-lite`,
  `s78-visit`, `s78-hint`), all listed on `/privacy/`.
- **Readable without JavaScript.** Every page is server-rendered HTML. The
  motion, the 3D canvas and the charts are added on top; with JavaScript
  off, or with reduced motion on, the content is all still there.

## Pages

| Route | What is on it |
| --- | --- |
| `/` | Hero, the horizontal track, the day job / garage split, helmet deep dive, season, livery wall, pit stop, resume, partners, contact |
| `/work/` | Race reports (work), education, languages, certifications, the recommendation, work authorization, telemetry charts. Has a print stylesheet |
| `/garage/` | Every project as a helmet, grouped; hobbies and the game library |
| `/projects/<slug>/` | One page per project: overview, stack, diagram, steps |
| `/season/` | The career as rounds of a season |
| `/crew/` | The recommendation, and changes sent upstream to other projects |
| `/pit-wall/` | This build's script sizes against their budgets, Lighthouse scores and audit results |
| `/privacy/`, `/terms/`, `/thank-you/` | As named |

The old URLs still work: `/projects/`, `/certifications/`, `/hobby/`,
`/contact/` and the v14 renames (`/work/`, `/garage/`, `/season/`,
`/crew/`) are small pages that send the visitor on to the new place.
`/devshed/` is served by a different repository and is never created here.

## How it is put together

```
app/            routes, the root layout, and the stylesheets
  globals.css   tokens (colour, type, spacing, motion), shell, loader, hero
  home.css      the home sections and shared pieces (tags, tabs, drawer)
  pages.css     the inner pages, the reaction test, and the print block
components/
  shell/        nav, menu, page transition, footer: lives in the layout
  loader/       the start-light gantry
  gl/           the one WebGL canvas and the head and helmet rig
  sections/     home sections, the livery wall, the telemetry charts
  pages/        pieces used by the inner pages
  egg/          the reaction test
lib/
  data/         the content, as typed modules (profile, experience, ...)
  projects.ts   the project catalogue
  shell/        scroll, audio, overlay history, GSAP setup, shared state
scripts/        build-time tools (see below)
tests/          browser tests against the built site
public/         resume.pdf, icons, generated images, the service worker
```

Content lives in `lib/data/` and `lib/projects.ts`. Pages render from
those modules, so a fact is written once. Anything not yet known is a
visible `TODO(srini): ...` on the page, never an invented value.

**Design system.** Two typefaces (Titillium Web for display, Mona Sans for
everything else), graphite and off-white, and one red used only for small
marks (`#E8112D`; `#C8102E` where it fills behind text). Sizes, spacing, easings and durations come from the tokens at the
top of `app/globals.css`; the audit below fails the build on values outside
them.

**Motion.** GSAP with ScrollTrigger for scroll-linked motion, Lenis for
smooth scrolling. Pinned stages are CSS `position: sticky`; the scripts
only scrub. With `prefers-reduced-motion` only opacity and colour change.

**3D.** One fixed canvas (three.js through React Three Fiber) mounted by
the shell, so it survives route changes. Phones, lite mode and browsers
without WebGL 2 get a 2D version of the same scenes.

## Running it

```bash
npm ci
npm run dev          # http://localhost:3000
```

The production build and the checks CI runs:

```bash
npm run typecheck
npm run lint
npm run build        # next build, then the post-build and CSP steps
npm run audit        # design and copy audit of out/
npm run links        # internal links and #fragments (add -- --external)
npm test             # browser tests (Playwright) against out/
npm run scroll-audit # walks every page; contact sheets in .cache/
npm run lighthouse   # Lighthouse on four routes, desktop and mobile
npm run pit-wall     # measures script sizes, writes out/pit-wall.json
```

`npx tsx scripts/serve-out.ts 4179` serves `out/` the way the host does.

### Scripts

| Script | What it does |
| --- | --- |
| `scripts/fetch-github.ts` | Public GitHub and GitLab data to `data/github.json`. Weekly contributions need `GITHUB_TOKEN`; without it the committed file is kept |
| `scripts/assets.ts` | Generates helmet liveries, diagrams and signature SVGs into `public/img/` |
| `scripts/prep-images.ts`, `scripts/shoot-tools.ts` | The image set: screenshots of the tools, resized to AVIF and WebP |
| `scripts/icons.ts` | The S78 favicon set and the default social card |
| `scripts/csp.mjs`, `scripts/postbuild.mjs` | Per-page Content-Security-Policy with script hashes; post-build fixes |
| `scripts/audit-tells.ts` | Fails on fonts, sizes, spacing or easings outside the tokens, hover rules outside the hover query, emoji, em dashes, banned words, empty links, third-party requests |
| `scripts/link-check.ts` | Every link and fragment in the build |
| `scripts/scroll-audit.ts` | Dead scroll, text that never becomes visible, too much red, a blank canvas |
| `scripts/lighthouse.ts` | Lighthouse scores, labelled with the machine they were measured on, for the pit wall |
| `scripts/pit-wall.ts` | Script sizes per route measured in a real browser, against the budgets |
| `scripts/health-check.mjs` | After a deploy: every route answers, and an unknown URL gives the 404 |

Secrets live only in a git-ignored `.env.local`. Nothing in the client
bundle reads a token.

## Deploying

A merge to `main` runs `.github/workflows/deploy.yml`: fetch the public
data, build, run the audit and link check, write the pit wall file, publish
to GitHub Pages, then run the health check. If this site's own routes fail
that check, the workflow re-runs the publish job of the last good deploy.
Pull requests run `.github/workflows/ci.yml`, which is the full set of
checks above.

Nothing is pushed to `main` or deployed without Srinivasan's approval.

## Licence and credits

The code is MIT (`LICENSE`). Fonts, the helmet model and other third-party
work are listed with their licences in `CREDITS.md` and annotated in
`REUSE.toml`.

## Contact

srinivasan.shyam2000@gmail.com · [GitHub](https://github.com/Srinivasan-78) ·
[LinkedIn](https://www.linkedin.com/in/srini-solution-architect/)
