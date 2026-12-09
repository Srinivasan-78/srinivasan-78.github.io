# srinidevops.com, F1 Edition: final build prompt (v13)

> **How to run:** unzip `srinidevops-f1-bundle.zip` into the root of `github.com/Srinivasan-78/srinivasan-78.github.io` (it adds this file as `PROMPT.md`, 38 skills in `.claude/skills/` and the head clip in `assets-src/head/`), then open Claude Code there (start it after unzipping, so the skills load), and say: *"Read PROMPT.md and start with Phase −1."*
> **Split across two machines:** say *"Read PROMPT.md and start Part A."* on a laptop with no MCP servers or 3D apps, then *"Read PROMPT.md and BUILD_STATE.md, then start Part B1."* on the same laptop with a few light tools, and finally *"…then start Part B2."* on the main machine (see "Two-machine mode" in §5).
> Claude Code works in phases and **stops at every checkpoint** for Srinivasan's approval. Nothing is pushed to `main` or deployed without an explicit "go".

**Contents:**
1. Mission & north star
2. Hard rules
3. Facts
4. Toolchain
5. Execution plan
6. Architecture
7. Design system
8. Global UI
9. Loader
10. Home
11. Pages
12. Mobile
13. Assets
14. UX laws
15. Budgets
16. Accessibility
17. CI/CD
18. Definition of done
19. Deliverables
20. Copy deck

---

## 1. Mission & north star
Rebuild **srinidevops.com** as an F1-themed personal portfolio for **Srinivasan Vijayaraghavan, Site Reliability & AI Engineer**. The career is told as a racing season. Interaction patterns are modelled on landonorris.com (built by OFF+BRAND): a sticky 3D hero, scroll-scrubbed vector animation, a horizontal photo track and a helmet gallery. Every asset, logo and line of copy is original. Use the reference for patterns only, never its code, Rive files, images or wording.

**North star:** a recruiter or engineering lead should, within 10 seconds, know who he is (SRINIVASAN, #78, SRE & AI engineer), have watched the lights-out → head-looks-up sequence, and be one click from the resume. Within 60 seconds, they should have seen the work that proves it.

**The race weekend, in six beats** (the emotional arc every section serves):
1. **Lights:** five red lights hide the loading. Anticipation.
2. **Lights out:** the rush through the gantry, the head looks up, the name slams in. Arrival.
3. **Formation lap:** marquee, signature, statement, image track. Who he is.
4. **Qualifying:** On Track / Off Track, then the helmet. What he does.
5. **The race (peak):** the dive through the visor into telemetry, the cockpit and the season track. Proof.
6. **Parc fermé:** the Livery Wall, the pit-stop release flow, resume and partners, and the scroll ends back inside the helmet at contact. The ask.

**Engineering north star:** it works like a vending machine. Static files, no server, no tracking, instant rollback, and every claim backed by a script that checks it.

## 2. Hard rules (never break these)
1. **No invented content.** No made-up quotes, metrics, dates, titles or testimonials. If something is missing, insert a visible `TODO(srini): …` placeholder and list it in the checkpoint report.
2. **Impact stays generic (decided).** Strip every work-outcome figure when reusing content, including those on the current site: no hours saved, percentages, RTOs, latency numbers, microservice counts or "Nx faster". Say what was built and why it mattered, in plain words.
   - **Allowed numbers:** counts of public things (repos, upstream contributions, the 24 certifications), dates, years of experience, and the stated recognition "2 awards and a promotion at 6 months" at Granite River Labs.
   - Numbers inside Vikram Bhat's verbatim recommendation stay as written.
   - No AI-cliché copy: "delve", "leverage", "seamless", "robust", "supercharge", "in today's fast-paced world", "unlock", "elevate". Write plain, specific sentences from §3 facts.
3. **Privacy:**
   - Zero analytics, zero tracking cookies, zero third-party trackers.
   - Browser storage is for functional flags only: mute and the reaction-test best time (`s78-best`) in localStorage; lite mode, the repeat-visit flag and the "hold hint shown" flag (`s78-hint`) in sessionStorage. No other keys.
   - **Remove the current site's analytics (Plausible).**
     - Delete `components/Analytics.tsx` and `components/CookieNotice.tsx`, and their imports in `app/layout.tsx`.
     - Remove the `plausible.io` `preconnect`/`dns-prefetch` links in `app/layout.tsx`, the `plausible.io` entries in the CSP in `public/_headers`, and the Plausible paragraphs in `README.md`.
     - Rewrite the privacy page to say there is no analytics at all, and that the contact form's three fields go to Formspree (a third-party processor) only when the visitor presses Send.
     - There is no cookie notice any more, because nothing sets cookies.
   - No runtime requests to third-party hosts, except Formspree when the form is submitted. Self-host the Rive WASM (`RuntimeLoader.setWasmUrl`), the Draco/Meshopt/Basis (KTX2) decoders under `/public/decoders/` (drei defaults to a CDN; override it), and all fonts.
4. **No official logos:** no F1, FIA, team, sponsor or employer logos. Names are set in type.
5. **Reuse the existing `resume.pdf`.** It's already in this repo and live at `https://srinidevops.com/resume.pdf`.
   - Keep the same file, byte for byte, at the same root URL; outreach messages link to it.
   - Don't regenerate or edit it. If a build would drop it, block deploy.
   - **Decided: keep it as it is.** The PDF shows a city, a phone number and outcome figures that the site itself leaves out; that difference is accepted. Don't flag it again.
6. **Preserve everything under `/devshed/`, untouched.** Live demos are served there today:
   - `/devshed/self-healing-deployment/dashboard/`
   - `/devshed/browser-pdf-tools/`
   - `/devshed/doc2md-action/site/`
   - `/devshed/` is not in this repo: it's published by the separate `Srinivasan-78/devshed` repo as a GitHub Pages project site under the same domain. This rebuild must not create an `out/devshed/` folder or a `/devshed` route, or it will shadow those demos. Phase 0 confirms every demo URL above still returns 200 before and after the first production deploy.
   - Also check whether the older `/pdf/` and `/Self-Healing-Deployment/` paths still respond. If they do, never create routes that collide with them.
   - Keep the existing `CNAME` (srinidevops.com).
7. **Keep every existing URL working.** Old routes keep resolving: `/projects`, `/projects/<slug>` (23 project pages), `/certifications`, `/hobby`, `/contact`, `/privacy`, `/terms`.
   - `/projects/<slug>/` stays a real, statically generated project page with the drawer's content as a full page. It's the deep-link and SEO target for each helmet.
   - The other old routes become static redirect pages (`meta refresh` + `rel=canonical` + `location.replace`):
     - `/projects` → `/off-track/`
     - `/certifications` → `/on-track/#certifications`
     - `/hobby` → `/off-track/#hobbies`
     - `/contact` → `/#contact`
   - `/privacy` and `/terms` are restyled pages with the same content.
8. **Git and deploy:** work on branch `f1-redesign` with one PR per phase. Never push to `main` or deploy without Srinivasan's explicit approval.
9. **Secrets:** in Actions, use the default `GITHUB_TOKEN` (enough for public repo data); locally, a git-ignored `.env.local`. The token never reaches the client bundle.
10. **Content exclusions:**
    - Exclude the `Ubisoft_spool` repo and forks.
    - **Private repos stay** if the current site already features them (10 entries carry a "No public link" comment and render as "Private repository"). Show them the same way: a "Private repository" badge, no repo link and no GitHub stats.
    - The current site's AI chat is intentionally dropped.
11. **Inventory before removing.** Before deleting anything from the current site, list what will be removed in the Phase 0 report.
12. **Reuse the existing typed content modules; don't rewrite them from scratch.** They are already in this repo, typed in TypeScript, and stay the single source of truth. Extend their types rather than converting them to JSON:
    - `lib/projects.ts`:
      - `PROJECTS`: 23 builds with `slug`, `title`, `client`, `category`, `status`, `teaser`, `tags`, `stack`, `overview`, `architecture: {label, body}[]`, `highlights`, `demo?` and `links`.
      - `CONTRIBUTIONS`: the upstream PRs.
    - `lib/certs.ts` (`CERTS`, 24 with verify URLs)
    - `lib/data/experience.ts` (`INITIATIVES`, 20 case studies; `TENURE`)
    - `lib/data/skills.ts` (`SKILL_DOMAINS`, 7 domains / 47 skills with project proof links; `TOOLING_STRIP`)
    - `lib/data/pipeline.ts` (`RELEASE_FLOW`, `RELEASE_FLOW_RETURN_PATH`, `PIPELINE_STEPS`)
    - `lib/data/authorization.ts` (`CLEARANCE_DATA`)
    - `lib/data/gaming.ts` (`BY_GENRE`, `FAVOURITES`, `PURSUITS`)
    - `lib/data/profile.ts` (`PROFILE`, `STATS`, `TRUST_MARKS`, `HOME_COPY`)
    - **Required edits to the data:**
      - `PROFILE.location` → `"India"`, `locationShort` → `"IN"`, `role` → `"Site Reliability & AI Engineer"`. Drop `phone` from every rendered surface (keep the field unused or delete it).
      - Every `STATS` entry and any text in `INITIATIVES`, `PROJECTS` and `pipeline.ts` captions that states an outcome figure (hours saved, %, RTO, latency, microservice counts) is rewritten without the number (rule 2). Technical parameters, such as "5 retries at 2 s", are not outcome claims and may stay.
      - Any authorization copy that names a city ("Based in Bangalore…") becomes "Based in India".
      - `CLEARANCE_DATA`: don't render the `flag` emoji fields (rule: no emojis), and remove "Bangalore HQ" from the India `deploymentRegions` (no city).
      - `CONTRIBUTIONS` holds only Pumpkin PR #3145 and AITrading PR #15. Add the Wireshark MR #11008 entry from `experience.ts` (`grl-wireshark`). Find its URL on `gitlab.com/wireshark/wireshark` and confirm its state before linking; if it can't be confirmed, leave the link out and add a `TODO(srini)`.
      - Contribution states come from the hosts at build time (`fetch-github.ts`, plus GitLab's API for Wireshark): show "merged" only where the API says so. AITrading's upstream is private, so it has no link and no state badge.
      - `TENURE` in `experience.ts` is hard-coded and stale ("3 yrs 3 mos · Bangalore, India"), and `TENURE_ROLE_LABEL` is "DevOps Engineer" for both companies. Replace both with start/end dates and the role history from §3, compute durations at build time, and drop the city.
    - **Where every other export goes** (so nothing is dropped silently or placed by guesswork):
      - `PIPELINE_STEPS` → the Pit stop section: tapping a stage opens its full description, tools and safety check in the drawer.
      - `FAVOURITES` → a "Favourites" row at the top of `#hobbies` (iRacing first). `PURSUITS` (painting, digital art, puzzles) follows sim racing.
      - `HOME_COPY.headline` → the home meta description. `HOME_COPY.bio` → the /on-track intro, updated to the Jul 2026 role with figures stripped. `HOME_COPY.bioSecondary` (the repo2graph line) → the /off-track intro.
      - `CONTRIBUTIONS` → /partners and the HUD's "Upstream PRs" count.
      - **Dropped:** `TRUST_MARKS` and `TOOLING_STRIP`. They repeat the HUD and the hotspots, and the duplicate detector would flag them. Also drop `scripts/gen-brand-paths.mjs` and `scripts/make-brand-assets.mjs` if Phase 0 confirms nothing else uses them. All of these go on the rule 11 removal list.
    - **New fields** go on the existing types: `Project.private`, `Project.year`, `Project.group`, `Project.livery` (seed + palette index), `Project.featuredOrder?` and `Project.repo?`.
13. **Agent files:** the repo already has `CLAUDE.md` (which imports `AGENTS.md`) and `AGENTS.md` (the Next.js-generated `nextjs-agent-rules` block).
    - Keep both. Commit the `nextjs-agent-rules` block exactly as `next dev` writes it; don't delete it from diffs.
    - Append one line to `AGENTS.md`: "Build brief: `PROMPT.md`. Read the sections named in your task before writing code."
    - Every subagent brief lists the `PROMPT.md` sections it must read (e.g. Subagent B: §4 Rive row, §7, §13 Rive files, §20).

## 3. Facts (source of truth for copy)
- **Name and number:** Srinivasan Vijayaraghavan. Hero name: **SRINIVASAN**. Driver number: **78** (from the handle Srinivasan-78).
- **Hero eyebrow:** "SRE & AI Engineer · on track since 2021"
- **Availability chip:** "Open to SRE & AI roles". It's a small, non-clickable status chip beside the hero eyebrow, repeated in the footer. It uses a tint with a small red dot and doesn't count against the hero's button/link budget.
- **Location:** shown publicly as **"India"** only, never a city. JSON-LD uses `addressCountry: "IN"` with no locality.
- **Work rights:** US and India, shown as the "Deployment regions" health check.
- **Links:**
  - GitHub: `github.com/Srinivasan-78`
  - GitLab: `gitlab.com/Srinivasan-78`
  - LinkedIn: `https://www.linkedin.com/in/srini-solution-architect/` (note: not `Srinivasan-78`)
- **Contact:**
  - Formspree endpoint `https://formspree.io/f/xrpzzlaz`.
  - Public email: **srinivasan.shyam2000@gmail.com** (from `PROFILE.email`). Show it as readable text with a `mailto:` link beside the form and in the print view. **No phone number anywhere on the site** (it stays on the resume only).
- **Statement quote:** "This site works like a vending machine."
- **Thomson Reuters:**
  - Site Reliability & AI Engineer (Jul 2026 – present); DevOps Engineer (Jun 2023 – Jul 2026).
  - Owns end-to-end CI/CD, configuration management and disaster-recovery automation for production microservices across AWS and Azure.
  - Highlights:
    - parallelised large-scale data-migration framework (Azure Storage, custom runners, delta detection, AzCopy)
    - GitHub Actions automation suite (provisioning, config promotion, multi-instance ops, DR failover/failback)
    - automated rollback/recovery pipelines
    - GitHub Actions ↔ Azure Pipelines bridge
    - centralised variable/secret management
    - Jinja2 BYOK config logic
    - fail-fast Apache/NLB validation framework
    - Datadog dashboards and alerting in pipelines
    - DNS cutovers via Python + the Akamai API
    - Solr/app-server sync frameworks
- **Granite River Labs:**
  - DevOps Engineer (Sep 2021 – Jun 2023). Received 2 awards and a promotion at 6 months.
  - Built CI/CD and deployment tooling from scratch across Linux, Windows and cloud: Docker image pipelines, WiX installer test pipeline (signed release-ready builds), dpkg CI, repo quality gates, ARM machine images, Matter (CSA) deployment pipelines, a Wireshark THREAD installer.
- **Education:** B.E. Electronics & Communication, Madras Institute of Technology, Anna University (2017–2021). University projects, both at MIT:
  - Weather monitoring system using IoT with green energy (Nov 2020 – Mar 2021). In his words: a device that monitors the weather, collects the readings and builds data from them.
  - Wireless temperature measuring device (Jul 2020 – Oct 2020). In his words: a device that measures temperature wirelessly, built during COVID to test the theory behind how such a system is set up.
  - Use these as the one-line summaries (first person, lightly edited for length only). Add no specs, sensors, results or claims beyond them.
- **Languages:** Tamil (native), English (professional), Hindi (limited), Kannada (elementary).
- **Courses (decided):** only completed certifications are shown. Nothing in progress appears anywhere on the site. When Srinivasan finishes a course, he'll supply it and it's added to `CERTS` like the others.
- **Certifications:** **24**, all issued by LinkedIn Learning, each with a permanent "Verify" link. The current site's data has the URLs; copy them exactly.
  - **2026:**
    - Learning Chef (Aug)
    - Learning Puppet (Aug)
    - Microsoft Azure: Networking Concepts (Jul)
    - Software Architecture Foundations (Jul)
    - Learning Apache Tomcat (Apr)
    - Learning GitLab (Mar)
    - Networking Foundations: Networking Basics (Mar)
    - Advanced GitHub Actions (Mar)
    - Building Infrastructure as Code (IaC) with Azure Bicep: Part 1 (Mar)
  - **2025:**
    - Monitoring and Observability with Datadog (Jul)
  - **2023:**
    - Asking for Feedback as an Employee (Dec)
    - Installing Apache, MySQL, and PHP (Jun)
    - Apache Web Server: Administration (Jun)
    - DevOps Foundations: Continuous Delivery/Continuous Integration (Jun)
    - Azure Essential Training for Developers (Jun)
    - Learning Azure DevOps (Jun)
    - Red Hat Certified Engineer (EX294) Cert Prep: 3 Managing Systems with Ansible (Jun)
    - Red Hat Certified Engineer (EX294) Cert Prep: 2 Using Ansible Playbooks (Jun)
    - Red Hat Certified Engineer (EX294) Cert Prep: 1 Foundations of Ansible (Jun)
    - Learning Ansible (Jun)
    - Ansible Essential Training (Jun)
  - **2021:**
    - Introduction to Linux (Sep)
    - Learning Cloud Computing: Core Concepts (Sep)
    - Cloud Architecture: Core Concepts (Aug)
- **Recommendation (verbatim; store as `RECOMMENDATION` in `lib/data/recommendation.ts`, never edit a word):**
  - **Attribution line:** "Vikram Bhat, Architect · managed Srinivasan directly at Granite River Labs · June 6, 2023"
  - **Display:**
    - On /on-track, show a pull-quote excerpt, which must be an exact substring of the text below, with an ellipsis where trimmed.
    - Then a "Read the full recommendation" disclosure with the complete text.
    - Keep the original spellings ("Srinivas", "CI/ CD"), because it's a quotation.
  - **Suggested excerpt:** "His expertise in setting up and managing GitHub Actions was truly impressive."
  - **Full text:**
    > I am pleased to write this recommendation for Srinivasan, who worked as a DevOps Engineer at Granite River Labs. Srinivasan played a crucial role in our team, specifically focusing on GitHub Actions and CI/CD pipelines. Throughout our time working together, Srinivasan consistently demonstrated a deep understanding of DevOps methodologies and a strong command over the tools and technologies involved. His expertise in setting up and managing GitHub Actions was truly impressive. Srinivas was responsible for implementing efficient CI/ CD pipelines that significantly improved our development processes and accelerated our time to market. Srinivasan consistently showed a proactive and problem-solving attitude. He was always quick to identify areas for improvement and took the initiative to propose and implement innovative solutions. His ability to optimize existing workflows and automate repetitive tasks greatly contributed to the overall efficiency and productivity of our team. Beyond technical skills, Srinivasan was an excellent team player. He effectively collaborated with various stakeholders, including developers, testers, and project managers, to ensure smooth integration and deployment processes. Srinivas was always approachable and willing to lend a helping hand to his colleagues. His strong communication skills and willingness to share knowledge were instrumental in fostering a collaborative work environment.
- **Hobbies (Off Track):**
  - Sim racing: iRacing, F1 25, Assetto Corsa / ACC. This is the natural F1 tie-in for the site.
  - Painting, digital art, puzzle and detective games.
  - A library of 219 games across 15 genres (the current `/hobby` data). Game names are listed as text only; no game logos or cover art.
- **Upstream contributions:**
  - Wireshark MR #11008: Windows installer for THREAD protocol inspection, packaged with WiX.
  - Pumpkin PR #3145: vehicle movement honours per-player movement locks.
  - AITrading PR #15: reworked market-data caching layer.

## 4. Toolchain (all installed; verify first)
Run `claude mcp list` at the start. Report any missing server and carry on with what is available. In Part A of two-machine mode (§5), no servers are expected; use the fallbacks listed there.

### MCP servers: what to use each one for
| Server | Use it for | Rules |
|---|---|---|
| **Context7** | Version-specific docs for R3F, drei, postprocessing, Theatre.js, GSAP, Lenis and the Rive runtime | Query it before writing code against any of these libraries. |
| **Next.js DevTools MCP** | Inspecting routes, build and runtime errors on the running Next.js 16 dev server | Also read `node_modules/next/dist/docs/` for the installed version before coding. Keep and commit the generated `<!-- BEGIN:nextjs-agent-rules -->` block. |
| **Blender MCP** | Optional, helmet only: base prep (UVs, separate visor mesh, origin, scale, GLB export) when the chosen Sketchfab model needs it. Not used for the head, which is a frame sequence from his clip (§13). | Blender must be running with the MCP add-on started. If it isn't reachable, pause the 3D-asset tasks, carry on with other work and report. Only one agent drives Blender at a time. Keep source files out of git (or use Git LFS); commit only optimised GLBs. |
| **Sketchfab MCP** | Finding the helmet base model | Downloadable, licence CC0 or CC-BY only (attribution in `CREDITS.md`), clean UVs, ≤ 80k triangles (§15). Shortlist 3 at a checkpoint and let Srinivasan pick. |
| **Rive MCP (official, inside the Rive desktop app)** | Building `.riv` files: UI, transition, track outlines, helmet icon, rotate screen, 404 gravel trap | The Rive app must be open. If it isn't reachable, pause the Rive tasks, ship same-size static SVG placeholders, carry on and report. Only one agent drives Rive at a time. |
| **Three.js DevTools MCP** | Live tuning of materials, lights, shaders and camera; fitting the helmet over the hold frame of the head clip (§13); draw-call and memory inspection | Copy every tuned value back into code. Nothing lives only in the browser. |
| **Playwright MCP** | Visual QA and flows; all browsing and page lookups | Screenshots at 1440×900, 1920×1080, 768×1024, 390×844, plus a phone in landscape. Flows: loader → hero, menu, page transitions, helmet drawer, contact form. |
| **Chrome DevTools MCP** | Performance traces (LCP, CLS, INP, long tasks, scroll FPS), console errors, network waterfall for loader weights | Run a trace at every checkpoint and compare against the §15 budgets. |
| **ElevenLabs MCP** | Not used | Sounds are CC0 by decision. |

### Skills (in `.claude/skills/`; set up in Phase −1)
The zip puts 38 skills in `.claude/skills/`. `.claude/skills/VENDORED.md` lists every one, with its source repo, commit and licence, and records what was left out and why.
- **34 original skills, byte for byte** from their repos:
  - **GSAP's official set:** `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-react`, `gsap-performance`, `gsap-frameworks`.
  - **Emil Kowalski's web set:** `animate`, `review-animations`, `choreograph`, `gestures`, `animation-performance`, `mobile-native`, `emil-design-eng`, `apple-design`, `animation-vocabulary`, `improve-animations`, `remove-animations`, `find-animation-opportunities`, `break-ui`, `learn-taste`, `prototype`, `pick-ui-library`, `ask-emil`.
  - **Design and review:**
    - `impeccable`
    - `design-taste-frontend` (Taste Skill)
    - `charles-unslop`, `charles-polish`, `charles-unreasonable-craft`
    - `landing-page-design`
    - `scroll-craft`
    - `ui-ux-pro-max`
    - `diagram-design`
- **4 project skills**, which record this site's decisions on top of the originals:
  - **`design-floor`:** direction, colour, type, layout, copy, icons, imagery and the owner's mobile rules. Load it before building any section, and write its five-line direction (product, character, world, mode, signature) into `BUILD_STATE.md` in Phase 0.
  - **`motion-craft`:** whether and how anything animates, scroll choreography, GSAP/React rules and the motion review. Load it for every piece of motion; its "Reviewing motion" section runs on every motion PR.
  - **`diagram-craft`:** every diagram on the site (project architecture diagrams, the pit-stop flow, the season track and the calendar line). Load it, together with `diagram-design`, before touching `scripts/diagrams.ts` or drawing any flow.
  - **`polish-review`:** audit, critique, polish pass, final zero-mistakes pass and red flags. Run it at every checkpoint, with the critique done by a fresh subagent that didn't build the work.
- **When to reach for which original:**
  - Motion: `animate` to build it and `review-animations` to check it. `choreograph` for any group that moves together (the name slam, the HUD, the menu). `gestures` for the phone drawer and press-and-hold. `animation-performance` when a scene drops frames.
  - GSAP: `gsap-scrolltrigger`, `gsap-react` and `gsap-plugins` (SplitText, DrawSVG, Flip, Inertia) before writing that code.
  - Phones: `mobile-native` for the phone polish pass.
  - Review: `/impeccable audit`, `/impeccable critique` and `/impeccable polish` at checkpoints. `break-ui` for worst-case data. `charles-polish` for the details table and frame checks. `ui-ux-pro-max`'s pre-delivery checklist before Checkpoint 4.
  - Diagrams: `diagram-design` (onboarded to this site's tokens) for every diagram.
  - Scroll pages: `scroll-craft` for the feeling curve, one peak and the scroll verification.
  - Corrections: `learn-taste` after each checkpoint (Phase −1 explains).
- **API details** come from the official docs via Context7 (GSAP, R3F, drei, Theatre, Rive, Next.js), not from memory.
- **Precedence when anything disagrees:** this prompt (§2 hard rules, §3 facts, §7 design system) → the 4 project skills → the originals.
- **Conflicts already settled for this site** (`VENDORED.md` has the full table; record any new ones in `BUILD_STATE.md`):
  - **`design-taste-frontend`:** don't invoke it to build or check this site, and never run its finish gate (`scripts/gate.mjs`, wired as a Stop hook in its frontmatter). It enforces company-site rules (no carousels, no tilt, no scroll-linked motion, no image captions) that contradict this brief. Reading its `references/` for ideas is fine.
  - **`scroll-craft`:** use its process, design floor, refuse list and verification ideas, never its `scrollcraft.js` engine or workspace scripts. This site has exactly one scroll system: GSAP ScrollTrigger + Lenis driving R3F/Theatre.
  - **`impeccable`:** don't use its `animate` command (Emil's skills and `motion-craft` own motion). When `init` or `document` ask for product and design context, answer from §3 and §7, never invent. Leave its detector hook off unless Srinivasan turns it on.
  - **`ui-ux-pro-max`:** its style, palette and font search results never override §7; use its UX guidelines and checklist.
  - **`diagram-design`:** onboard it to this site's tokens (Mona Sans, graphite/off-white, the red accent on ≤ 2 elements) before the first diagram. Never use its default fonts or palette.
  - **`landing-page-design`:** no gradient hero text, and ignore its one-offer page structure.
  - **`charles-unreasonable-craft`:** its "load `interface-craft` first" step can't be done (that skill isn't included); skip it.
  - **Eyebrows:** only three are allowed: the hero eyebrow, the "Latest ship" label and the track captions. No other section gets one.
  - **Uppercase F1 lockups** (SRINIVASAN, ON / OFF TRACK, LIVERY WALL) are allowed, because the borrowed real-world object (livery and broadcast type) is uppercase. Everything else is sentence case.
  - **Titillium Web 900** only on those display lockups. Body text is 380 on dark sections (optical compensation).
  - **The HUD stats** are diegetic (inside the visor) and use real numbers, so they aren't the banned "hero metric" template.
  - **The loader beeps** still try to autoplay (the owner's decision), with mute remembered.
  - **The carousel, the tilted helmet cards (≤ 6°) and the pinned scroll sections stay.**
  - **Diagram fonts and colours** are this site's, not `diagram-design`'s defaults.

### Libraries
- **Core:** Next.js 16 (App Router, static export), React 19, `three`, `@react-three/fiber` v9, `@react-three/drei`, `@react-three/postprocessing`.
- **Animation and scroll:** `gsap` (all plugins are free: ScrollTrigger, SplitText, DrawSVG, CustomEase, Flip, MotionPathPlugin, InertiaPlugin) with `@gsap/react`, `lenis`, and `@rive-app/react-canvas-lite`. Use the full `@rive-app/react-canvas` only if a `.riv` file needs features the lite runtime lacks, and say why.
- **Camera choreography:** `@theatre/core`, plus `@theatre/studio` in dev only.
- **Asset tooling:** `@gltf-transform/cli`, `gltfjsx`, `sharp`.
- **Charts:** Apache ECharts, used **only** for the /on-track Telemetry section (§11).
  - Tree-shaken imports only: `echarts/core` + `LineChart`, `BarChart`, `GridComponent`, `TooltipComponent`, `MarkAreaComponent`, `AriaComponent`, `SVGRenderer`. Never `import * as echarts from 'echarts'`.
  - Lazy-load it when the section nears the viewport. Theme it from the design tokens (fonts, graphite/off-white, red accent, brand easing).
- **React Bits** (reactbits.dev): copy components into `components/fx/` via its shadcn/jsrepo CLI as source, never as a runtime package. Check each component's licence header when copying. Allowed components only:
  - `Noise`: the §7 film grain.
  - `TiltedCard`: helmet cards; ≤ 6° tilt, fine pointer only. Restructure it so the pointer listener sits on a static outer wrapper and only an inner child tilts. Tilting the hovered element itself makes hover flicker at the edges.
  - `GlareHover`: edge light on the hero/deep-dive visor only. It's not used on the cards, because of the §7 effect budget.
  - `PixelTransition`: Hall of Fame livery → diagram swap.
  - Restyle every component with the design tokens and port any `motion`/`framer-motion` code to GSAP. No other React Bits components, and especially none of its background effects (Aurora, Orb, Lightning, Plasma, Galaxy, Iridescence, Threads and Particles all break the no-glow rule).
- **Not used, on purpose:**
  - **Anime.js:** GSAP is the only animation engine; a second one breaks the single easing system and adds weight.
  - **Watermelon UI and Coconut UI:** pre-made layouts and components produce the templated look the §7 rules ban. Everything here is built from the design system.
- **Theatre.js caveat:** do **not** use `@theatre/r3f`. It is pre-release and was built for R3F v8 / React 18. Use `@theatre/core` sheet objects and apply their values to the camera/lights inside `useFrame`. If `@theatre/core` or `@theatre/studio` fail under React 19 / Next 16, fall back to GSAP timelines over `CatmullRomCurve3` camera paths and report it.

## 5. Execution plan (phases, parallel bounded subagents, checkpoints)
Track progress in `BUILD_STATE.md` (plan, phase status, decisions, open `TODO(srini)` items, risks).

**Known open items at the start** (seed `BUILD_STATE.md` with these; every checkpoint report lists the ones still open):
- **From Srinivasan:**
  - optional: a higher-resolution version of the head clip (§13). The pipeline reruns unchanged on a new file.
  - Sketchfab API key and Freesound downloads if a login is needed (§4, §13)
- **Approvals at checkpoints:**
  - helmet base from the 3 shortlisted and the signature variant (Checkpoint 1)
  - the Livery Wall order, the `/calendar` rounds and the image captions (Checkpoint 2)
- **Confirm in Phase 0:** the Wireshark MR URL and state (rule 12).
- **After launch:** resubmit the sitemap in Search Console (§17).

**Subagent contract.** Every subagent gets a goal, inputs (paths), exact output paths, constraints and done criteria.
- It writes only inside its own directories and never edits shared layout or components; changes to shared code go through the main agent.
- It returns a summary plus the list of files it changed.
- No two subagents use Blender MCP or Rive MCP at the same time.

**Checkpoint report (end of every phase), then STOP and wait for approval:**
- what was done, with Playwright screenshot paths and the latest scroll contact sheets (§17)
- Chrome DevTools metrics against the budgets
- open `TODO(srini)` items and questions
- the plan for the next phase

**Two-machine mode (Part A now, Part B later).** Use this when Srinivasan says "start Part A". Part A runs on a temporary laptop that has only Git, Node 22, Python 3, Chrome and Claude Code: no MCP servers, no Blender, no Rive. Part B runs later on his main machine, with everything in §4. Only the repo (branch `f1-redesign`) and `BUILD_STATE.md` carry the work between them.
- **Part A covers:**
  - Phase −1 and Phase 0 in full.
  - Phase 1 without Subagents A and B:
    - the app shell, the loader, and the hero on a placeholder head, wearing a placeholder helmet (Part B replaces both, §13)
    - Subagent C in full
    - the shortlist of 3 helmet bases from Sketchfab's public search (no key; search only, no download), linked at Checkpoint 1 so he can pick
  - Phase 2 in full. `render-helmets.ts` renders from the placeholders for now; list every placeholder-derived output in `BUILD_STATE.md` so Part B re-renders it.
  - Phase 3 in full.
  - From Phase 4, only what doesn't depend on final assets or on real-device timing: the `break-ui` worst-case pass, accessibility, no-JS, security, CI/CD and SEO.
  - Rive: ship the same-size SVG placeholders (§13), already wired to the final state-machine input names, so Part B only swaps files.
- **Fallbacks for the MCP servers in Part A:**
  - Context7: the installed packages' own docs and types in `node_modules`, plus the libraries' official docs pages.
  - Next.js DevTools: `next dev` and `next build` output, plus `node_modules/next/dist/docs/`.
  - Playwright MCP: the Playwright library (Chromium is installed in Phase −1) for the checkpoint screenshots at the §4 sizes and the flows.
  - Chrome DevTools MCP: `npx lighthouse` for LCP, CLS and TBT, labelled "Part A, laptop" in reports. INP, scroll FPS and the §15 budget sign-off wait for Part B.
  - Blender, Sketchfab downloads, Rive and Three.js DevTools wait for Part B.
  - In Part A, don't install MCP servers or desktop apps on this laptop, and don't ask for API keys. `fetch-github.ts` runs without a token (unauthenticated GitHub API, 60 requests an hour); if it hits the limit, defer the refresh to Part B.
- **End of Part A (handoff):**
  - Commit and push everything to `f1-redesign` (never `main`).
  - Add a **Part B handoff** section to `BUILD_STATE.md`:
    - every deferred task, in order
    - every placeholder file to replace, with its final source
    - every git-ignored file Part B needs and how to recreate it: the 34 original skills (from the bundle zip), `.env.local`, the head clip in `assets-src/head/` (also in the bundle zip)
    - the open `TODO(srini)` items and the approvals still pending
  - End the report by reminding Srinivasan to sign out of Claude Code and GitHub on the laptop.
- **Part B is split in two.** Start each from `BUILD_STATE.md`'s handoff list, re-run the Phase −1 checks (the skills come from the bundle zip on each machine) and `claude mcp list`.
- **Part B1** (the same laptop, light tools only):
  - Available: ffmpeg, plus the MCP servers that need no desktop app: Context7, Next.js DevTools, Playwright, Chrome DevTools, Three.js DevTools and Sketchfab. No Rive, no Blender.
  - Do, in order:
    - replace the Part A placeholder head with the clip's frame sequence (`head-frames.ts`, §13). If Real-ESRGAN can't run on this laptop's GPU, use Lanczos and list the upscale as a B2 rerun.
    - the helmet download, the cel-shaded material and the fit over the hold frame (Subagent A, §13). If the chosen base lacks a separate visor or clean UVs, use the shader projection for the livery and list Blender prep as optional B2 work.
    - re-render every placeholder-derived output
    - live tuning with Three.js DevTools
    - Chrome DevTools traces against §15, labelled "B1, laptop"
    - Checkpoint 1b (the hero on the real assets), then Phase 4 except the Rive work, the final art-director pass and Checkpoint 4
  - End: push to `f1-redesign`, update the handoff list, and remind Srinivasan to remove the Sketchfab server (`claude mcp remove sketchfab`) and sign out of Claude Code and GitHub on the laptop.
- **Part B2** (main machine, with the Rive desktop app; Blender only if B1 listed it):
  - the `.riv` files (Subagent B), replacing the SVG placeholders
  - any B2 reruns from the handoff list (upscale, Blender helmet prep)
  - a final trace pass against §15, the §7 art-director pass, then Checkpoint 4. Deploy only with approval.

**Phase −1: Skills setup (do this first, before anything else)**
- **Check the folder:** `.claude/skills/` must hold the 38 folders listed in `.claude/skills/VENDORED.md`. Each one's `SKILL.md` starts with `---` and its `name:` matches the folder. List what Claude Code actually loaded (its skills list) and compare. If anything is missing, stop and report; don't fetch replacements from the internet.
- **Keep the originals out of git:**
  - Add the 34 original skill folders to `.gitignore` (list each folder by name; don't ignore `.claude/skills/` as a whole).
  - Commit only `design-floor`, `motion-craft`, `diagram-craft`, `polish-review` and `VENDORED.md`.
  - Reasons: the originals are third-party (MIT/Apache-2.0, with their own copyright lines, which the repo's blanket MIT annotation in `REUSE.toml` would misstate). `design-taste-frontend` alone carries 38 MB of kit assets. And they're local tooling, not part of the site.
- **Install the runtimes the originals call:**
  - Node 22 (already used)
  - Python 3 (`ui-ux-pro-max` search, `diagram-design` checks)
  - Playwright Chromium (`npx playwright install chromium`)
  - ffmpeg (optional)
  - Report anything you can't install.
- **Initialise:**
  - Run `/impeccable init`, answering from §3 and §7.
  - Onboard `diagram-design` to the §7 tokens.
  - Don't invoke `design-taste-frontend` (§4 settled conflicts).
- **Learn from corrections:** after every checkpoint where Srinivasan corrects something, run `learn-taste`. It turns each correction into a written rule with its reason in `BUILD_STATE.md` (and a lint check in `audit-tells.ts` where one can catch it), written only after he approves the wording.
- **Watermark guard:** add the 34 original folders and the 4 project skills to the authormark bot's ignore list (`.authormark.json`, where present). A header stamped above a `SKILL.md`'s frontmatter stops the skill loading.
- Report the result as the first part of Checkpoint 0.

**Phase 0: Recon (main agent)**
- Read the repo and confirm what's already known about it (pulled from `main` on 2026-11-28, commit `6576ae4`):
  - **Stack:** Next 16.4.6, React 19.3, Tailwind CSS 4.3 (tokens in `app/globals.css` via `@theme inline`), TypeScript 6, ESLint 10. CI runs on Node 22.
  - **Routes:** `/`, `/projects`, `/projects/[slug]` (23), `/certifications`, `/hobby`, `/contact`, `/thank-you`, `/privacy`, `/terms`, plus `not-found`, `error`, `global-error`, `loading`, `robots`, `sitemap`, `manifest`.
  - **Content modules:** see rule 12.
  - **Existing helpers to reuse:**
    - `components/BootScript.tsx` (blocking head script)
    - `lib/usePerfTier.ts` and `components/primitives/PerfGuard` (device tier)
    - `lib/haptics.ts` (vibration feedback on touch)
    - the `CountUp` pattern, which renders the true value server-side and animates only after mount
    - **Logic to keep, restyled:**
      - `ContactForm.tsx` (Formspree, honeypot, states)
      - `CopyEmailCard.tsx` (copy-to-clipboard email)
      - `components/gaming/GameBoard.tsx` (genre filter)
      - `components/legal/LegalSections.tsx` (privacy and terms text, minus the Plausible parts)
      - `primitives/Disclose.tsx` (the /on-track "More" disclosures)
      - `primitives/Icon.tsx` + `home/icon-token.ts` (icon tokens used in the data)
    - **Build script:** `package.json`'s `build` already writes `out/.nojekyll`. Keep that, and chain the new post-build steps (`csp.ts`, then `pit-wall.ts` in CI) after it.
    - **Tailwind:** `app/globals.css` still has `@config "../tailwind.config.js"` pointing at an almost-empty legacy file. Move anything left in it into `@theme`, then delete both.
  - **To delete:**
    - the theme toggle (`lib/useTheme.ts`, `ThemeToggle`), because section themes replace it
    - `public/bat/`, after confirming nothing else uses it
    - the old primitives once nothing imports them
  - **Public files to keep:** `public/CNAME`, `public/resume.pdf`, `public/googled95713cd5a2b1318.html` and the favicon set (redrawn as S78, same filenames).
  - `public/sw.js` and `public/_headers` are rewritten (§6).
  - `/devshed/` is not in this repo; it's served by `Srinivasan-78/devshed`.
  - Read `docs/redesign-todo.md` and `docs/design-contingency.md` for lessons from the last redesign: the duplicate and accent audits, and the review feedback ("same data shown more than once", "font is skinny", "no style").
  - Draft the old-URL → new-URL map for rule 7.
- Verify the MCP servers, read the Next docs and create the branch.
- Draft `BUILD_STATE.md`, including the **section score**: for every home section, the intended feeling, an intensity from 1 to 10, and its one job.
  - The score must rise to one peak (the visor dive, intensity 10), with a valley of intensity ≤ 3 before it (the statement) and an ending of intensity ≥ 8 (the footer inside the helmet).
  - The site's one signature move is "lights out → rush through the gantry → the head looks up". No other section competes with it for novelty.
- → Checkpoint 0.

**Phase 1: Foundations + signature moment**
- **Main agent:** persistent app shell (layout, single canvas, Lenis, nav, menu, page transitions), the loader, and the hero integration.
- **Subagent A, hero assets** (Sketchfab, Three.js DevTools; Blender only if the helmet base needs it): the head frames from the clip (§13), shortlist of 3 helmet bases, the cel-shaded helmet fitted over the hold frame, then the phone SVG helmets traced from that frame (§12).
- **Subagent B, Rive:** `ui.riv`, `transition.riv`, `rotate.riv`, `helmet-icon.riv`, `tracks.riv`, `gravel.riv`.
- **Subagent C, data:** `scripts/fetch-github.ts`, the type extensions and data edits from rule 12, the new `education.ts` and draft `timeline.ts` (§6), and the proposed Livery Wall order.
- → Checkpoint 1 (loader + hero on desktop and mobile).

**Phase 2: Home sections**
- **Subagent D:** livery, thumbnail, SVG-helmet and diagram pipeline (`liveries.ts`, `render-helmets.ts`, `helmet-svg.ts`, `diagrams.ts`), plus `shoot-tools.ts` (§13).
- **Subagent E:** Theatre sequences (visor dive, cockpit, season track).
- **Subagent F:** footer + contact form + "Deployment regions" check.
- **Main agent:** the remaining sections and integration.
- → Checkpoint 2 (including the proposed Hall of Fame order for approval).

**Phase 3: Pages.** One subagent per page (`/on-track`, `/off-track`, `/calendar`, `/partners`), each using the shared components read-only. The main agent builds `/projects/<slug>/`, the redirect stubs, the 404, `/pit-wall`, `/privacy`, `/terms`, `/thank-you`, the print stylesheet and the reaction test. → Checkpoint 3.

**Phase 4: Hardening.**
- A **QA subagent** does an adversarial "grumpy senior dev" review: bugs, edge cases, a11y, perf, security, mobile, reduced motion, lite mode, no-JS.
- **Worst-case data pass** (`break-ui`): feed real worst cases through the fixtures, not hand-edited markup. Report before fixing. The cases:
  - the longest project title ("Pi Image Tools (Unified Monorepo)") and certification name ("Red Hat Certified Engineer (EX294) Cert Prep: 3 Managing Systems with Ansible")
  - a year filter with 1 result and one with 0
  - a private project with no GitHub stats
  - `data/github.json` missing (the API-down fallback)
  - Slow 3G and offline
- **Phone pass** (`mobile-native`) on a real iPhone, plus the feel check (`scroll-craft`): scroll home cold, write one word per section for what it felt like, and compare with the section score. Where they disagree, the page is wrong.
- The main agent fixes the findings.
- Run `scripts/audit-tells.ts` until it reports 0 tells.
- Run the `motion-craft` "Reviewing motion" checklist over all motion code and fix every finding until it says Approve.
- Run `polish-review` over every page: audit → critique (by a fresh subagent) → polish pass → final zero-mistakes pass, including a frame-by-frame motion check.
- Then do the §7 art-director pass, to the `polish-review` bar (awwwards Site of the Day, at every width), with before/after screenshots.
- Then CI/CD, SEO and the final budgets.
- → Checkpoint 4, then deploy only with approval.

## 6. Architecture
- **Static export:** keep the existing `next.config.mjs` (`output: "export"`, `images.unoptimized`, `experimental.agentUpgrade: "security"`). Add `trailingSlash: true`. No server, no database. Styling stays on the repo's Tailwind CSS 4 setup, with all §7 tokens declared in `app/globals.css` `@theme`.
- **Service worker (`public/sw.js`):** the current worker serves cached HTML first (stale-while-revalidate, cache `sv-swr-v2`, precaching the old routes). Left as-is, it would show returning visitors the **old site** after deploy.
  - Replace it, at the same path `/sw.js` so existing installs update. New cache name `srini-f1-v1`.
  - On `activate`, delete every cache whose name isn't the current one, then `clients.claim()`.
  - Navigations are network-first with a cached fallback for offline. Hashed `/_next/static/*`, fonts, `/models/`, `/rive/` and `/decoders/` are cache-first. `/img/` and `/sfx/` (not content-hashed) are stale-while-revalidate, so re-rendered images update on the next visit.
  - Never cache `/devshed/*`, Formspree requests or `/pit-wall.json`.
  - The precache list holds the new routes only.
- **`public/_headers`:** GitHub Pages ignores it, but keep it in sync for any future edge (`docs/deployment-headers.md`). Update the CSP:
  - remove `plausible.io`
  - keep `default-src 'self'`; set `connect-src 'self' https://formspree.io` and `form-action https://formspree.io`
  - add `'wasm-unsafe-eval'` to `script-src` for the Rive WASM
  - `worker-src 'self' blob:`
  - `img-src 'self' data: blob:`
  - Long-cache `/models/*`, `/rive/*` and `/decoders/*`.
- **Production CSP (GitHub Pages ignores `_headers`, so without this the live site has none):**
  - `scripts/csp.ts` runs after `next build`. For every `out/**/*.html`, it hashes each inline `<script>` (SHA-256, including the RSC payload and `BootScript`) and inserts `<meta http-equiv="Content-Security-Policy">` as the first child of `<head>`.
  - Directives: the same as `_headers`, minus `frame-ancestors`, which meta tags can't set. `style-src 'self' 'unsafe-inline'`, because React writes style attributes.
  - The build fails if any inline script is left without a hash. Playwright fails on any CSP violation in the console.
- **Licensing and watermarks (this repo enforces both in CI):**
  - **REUSE:** `provenance.yml` runs `pipx run reuse lint`, and `REUSE.toml` marks everything (`**`) as MIT © Srinivasan. Every third-party file needs its own annotation in `REUSE.toml` (higher precedence) plus its licence text in `LICENSES/`. That covers the helmet model (CC-BY-4.0 or CC0-1.0), sounds (CC0-1.0), Titillium Web and Mona Sans (OFL-1.1), Hershey-derived signature glyphs (public domain), React Bits ports (MIT, original copyright line) and the Draco/Basis decoders (Apache-2.0). `reuse lint` must pass on every PR.
  - **Authormark:** `REUSE.toml` and source-file headers are managed by the authormark-watch bot. Existing files carry header blocks, some containing zero-width characters.
    - When editing a file, keep its first comment block byte for byte. Never reformat, strip or reorder it, and configure the formatter so it can't.
    - Moved files keep their header.
    - Don't hand-write `@authormark` headers on new files; the bot stamps them after merge.
- **CI already in the repo (extend, don't replace):**
  - **Existing workflows:**
    - `deploy.yml`: Node 22, `npm ci` → `lint` → `build` → `upload-pages-artifact` → `deploy-pages`
    - `provenance.yml` (REUSE), `secret-scan.yml`, `dependency-review.yml`, `dependabot-automerge.yml`
  - New jobs and steps are added to these, and every action is pinned to a full commit SHA with a `# vX` comment, matching the existing style.
- **Persistent root layout:** holds the loader, one fixed full-viewport R3F canvas (3D path only; on the 2D path it's never mounted), Lenis, the nav, the menu and the transition overlay. These persist across routes, so WebGL never re-initialises.
- **DOM-synced 3D:** 3D objects track DOM placeholders (drei `<View>` or a DOM-to-world sync), so layout stays in CSS.
- **Page transitions:** intercept internal links → play the visor wipe → `router.push` → unwipe. Prefetch on hover.
  - **Never hijack expected browser behaviour (Jakob's law):** don't intercept Cmd/Ctrl/Shift/Alt-click, middle-click, `target="_blank"`, downloads (`/resume.pdf`) or external links.
  - Back/forward work and replay the transition in reverse. Scroll position is restored on back.
  - Hash links (`#hobbies`, `#certifications`, `#contact`) land correctly under the fixed nav: every element with an `id` gets `scroll-margin-top: var(--nav-h)`, and Lenis's anchor scrolling uses the same offset. `html { scroll-padding-top: var(--nav-h) }` also stops keyboard focus from landing hidden under the nav (WCAG 2.4.11).
  - **No flash on load:** a blocking inline script in `<head>` (extend the existing `components/BootScript.tsx`; ≤ 1 KB) reads the lite-mode and reduced-motion flags, decides the 3D or 2D path (§12), and sets classes on `<html>` before first paint. The 3D never flashes in for a lite-mode visitor, and the mute icon is right from the first frame.
  - Never block pinch-zoom: no `maximum-scale` or `user-scalable=no`.
  - **Back closes overlays (including Android's predictive back):** opening the menu, project drawer, hotspot card, pit-stop stage detail or reaction test pushes one history entry (`history.pushState`). The browser or OS back gesture then closes the overlay instead of leaving the page. Closing it with its own button or Esc pops that entry, so the history never fills with stale states.
  - **View transitions, one place only:** "Open full page" in a project drawer navigates to `/projects/<slug>/` with the helmet thumbnail morphing into the page header (`view-transition-name: helmet-<slug>`). Use the View Transitions API (`document.startViewTransition`, or React's `ViewTransition` if the installed Next/React version supports it; check the Next docs). Where it isn't supported, the visor wipe runs as usual. Reduced motion: an instant swap. No other navigation uses it, so the visor wipe stays the site's page transition.
- **Data:**
  - `scripts/fetch-github.ts` runs at build and pulls each repo's stars, languages, last push, last release and description.
  - Output goes to `data/github.json`. If the API fails, the build falls back to the last committed `data/github.json`.
  - Content lives in the existing typed modules (rule 12), plus three new ones in the same style:
    - `lib/data/recommendation.ts`
    - `lib/data/education.ts`: the degree, the two `UNIVERSITY_PROJECTS` (`title`, `start`, `end`, `summary`), `LANGUAGES` (`name`, `level`). No in-progress courses (§3).
    - `lib/data/timeline.ts`: `round`, `label`, `start`, `end`, `result`, `track` (the Rive input)
    - `lib/data/images.ts`: `file`, `kind` (`screenshot`, `generated`), `caption`, `year`, `alt`, `focal` `[x, y]` in 0–1, and `use[]` (`track`, `carousel`, `menu`, `socials`)
  - TypeScript strict mode plus `next build` is the schema check: a missing field fails the build, so a `TODO(srini)` placeholder must be an explicit string.
- **Folder layout:**
  - `app/`: routes, including `/projects/[slug]`, the redirect stubs, `404`, `pit-wall`
  - `components/`: `ui/`, `fx/` (React Bits ports), `gl/` (R3F scenes), `rive/`, `sections/`
  - `lib/`, `lib/data/` (existing content modules), `data/` (generated: `github.json`)
  - `scripts/`: `fetch-github`, `head-frames`, `liveries`, `render-helmets`, `helmet-svg`, `diagrams`, `shoot-tools`, `prep-images`, `signature`, `csp`, `audit-tells`, `scroll-audit`, `motion-frames`, `pit-wall`
  - `scripts/motion-frames.ts` (Playwright, virtual clock): captures any interaction at 60 fps into a contact sheet plus a per-frame change plot, so pops (a spike between still frames) and dead stretches are visible. JS-driven motion (GSAP, rAF) is stepped with Playwright's `page.clock`; CSS animations and transitions don't follow that clock, so they're paused through `document.getAnimations()` and stepped by setting `currentTime` in 16.67 ms increments. It replaces the frame tools of the original skills.
  - `.claude/skills/`: the 4 project skills and `VENDORED.md` (committed), plus 34 original skills (git-ignored, local only; see §4 and Phase −1)
  - `public/`: `models/`, `rive/`, `fonts/`, `decoders/`, `sfx/`, `img/` (`head/`, `hero-2d/`, `helmets/`, `diagrams/`, `track/`, `og/`), plus the existing `resume.pdf`, `CNAME`, `googled95713cd5a2b1318.html` (Google Search Console verification; keep), favicon set, `_headers` and `sw.js` (both rewritten, see §6)
  - There is **no `devshed/` here**: `/devshed/` is served by the separate `Srinivasan-78/devshed` repo's GitHub Pages. Never add a `devshed` route or folder to this app.
  - `assets-src/`: the source head clip (`assets-src/head/lookup.mp4`); git-ignored, because the repo is public and the source still has the generator watermark. CI fails if any file under `assets-src/` is tracked.
- **SEO:**
  - Every route is static HTML with its own title, description, canonical URL and OG image.
  - **Icons and app metadata:** favicon and apple-touch-icon are the S78 mark; `manifest.webmanifest` and `theme-color` use graphite.
  - JSON-LD `Person` schema (with `sameAs` for GitHub, GitLab and LinkedIn), `sitemap.xml`, `robots.txt`.
  - **OG images** (1200×630, plus `twitter:card=summary_large_image`): renders of the #78 helmet, one per top-level page (generated at build time by the same headless render script), plus each project's livery for `/projects/<slug>/`.
  - All content is readable without JavaScript.
  - `/thank-you/` and the redirect stubs get `noindex` and stay out of `sitemap.xml`.

## 7. Design system
- **Colour:**
  - Graphite `#0F0F10` and off-white `#F5F5F4` sections; red `#E8112D` is the only saturated colour.
  - Use the 60-30-10 split: graphite / off-white / tints. Red is a sliver on top, at most 2% of any viewport (the audit's accent counter), so it always pops. Check AA contrast.
- **Type:**
  - **Titillium Web** for display: self-hosted via `next/font`, 700/900, uppercase, tight tracking, for impact words such as SRINIVASAN and ON / TRACK.
  - **Mona Sans** (variable woff2, self-hosted via `next/font/local`) for body and UI.
  - Mix the faces inside headlines ("ON" in Titillium 900, "TRACK" in Mona Sans).
  - Check that no descenders get clipped by masks or line-height.
- **Highlighter reveal:** every eyebrow and heading line enters with a solid **tint** bar (off-white at low opacity on dark sections, graphite at low opacity on light ones; never red) that scales away right-to-left (`transform-origin: right`), staggered per line. SplitText handles the lines and keeps the real text for screen readers.
- **Buttons:**
  - **Primary:** pill, red fill. The label's characters roll vertically on hover, with a Rive arrow. **At most one primary (red) button is visible in any viewport.**
  - **Secondary:** pill outline in the text colour.
  - **Links:** text style only.
- **Spacing and radii:** 4 px base grid (tokens in §7 tell 5). Radii tokens: `--r-control` 8 px, `--r-card` 16 px, `--r-panel` 24 px, `--r-pill` 999 px. Sections are separated by 192–256 px on desktop and 96–128 px on phones. No stock photography.
- **Nested corner radii (concentric corners):** never give a child the same radius as its parent. Define radii as tokens (`--r-panel`, `--r-card`, `--r-control`, `--r-pill: 999px`) and derive every nested radius:
  1. **Tight padding (gap < outer radius):** `inner = outer − gap`, where `gap = parent padding + parent border width`. In CSS: `border-radius: max(var(--r-min), calc(var(--r-outer) - var(--pad) - var(--border)))`, with `--r-min: 4px` so a corner never collapses to a square.
  2. **Roomy padding (gap ≥ outer radius):** stop subtracting. The child uses its own token (`--r-control`) and doesn't try to be concentric. A 2px corner looks like a mistake.
  3. **Uneven padding (pad-x ≠ pad-y):** use elliptical radii: `calc(R − pad-x) / calc(R − pad-y)`.
  - **Pill inside a card:** a pill's radius is always half its height. If the card should look concentric around it, set the card radius to `pill height / 2 + gap`; otherwise apply rule 2.
  - **Apply it to:** Latest ship card + link, helmet drawer (image, stat chips, buttons), red-flag strip + buttons, contact form fields inside the footer panel, HUD panels, calendar round cards, menu image tiles.
  - SVG-masked shapes (helmet cards, footer) are exempt.
  - **Continuous corners:** inside `@supports (corner-shape: squircle)`, cards, panels, the drawer, HUD frames and calendar round cards use `corner-shape: squircle` for smooth, iPhone-style continuous curvature. The radius tokens and nesting rules above stay the same; pills stay round. Browsers without support keep the normal radius, which is the fallback.
  - Add a Playwright zoom screenshot of these corners to Checkpoint 2.
- **No "AI-built" tells (target: 0, enforced by `scripts/audit-tells.ts`):**
  1. **No decorative glows:** no gradient blobs, glow orbs or blurred colour washes. Colour is flat. Glows are allowed only on physical light sources: the start-light LEDs and 3D reflections or highlights on the helmet and visor.
  2. **Two font families only:** Titillium Web and Mona Sans. No third font, no italic serif accents, no Inter or system-default UI font.
  3. **No emojis** anywhere in UI or copy. Use one icon set: the existing `Icon` primitive over `react-icons/fi` (Feather, already installed), with a 1.5 px stroke and sizes 16/20/24 only. Remove the `FiMoon`/`FiSun` imports along with the theme toggle, and don't import any other `react-icons` pack.
  4. **One type scale:** fluid tokens only (`--fs-xs` … `--fs-display`, e.g. 12/14/16/18/22/28/36/48/72 plus a `clamp()` display size). No raw font sizes outside the tokens.
  5. **One spacing grid:** 4px-based tokens only (4/8/12/16/24/32/48/64/96/128/192/256). No raw gaps, margins or padding.
  6. **One easing pair, both custom (never CSS's built-in `ease`/`ease-in-out`):**
     - `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (GSAP CustomEase `"brand-out"`) for things **entering or leaving**.
     - `--ease-in-out: cubic-bezier(0.645, 0.045, 0.355, 1)` (`"brand-in-out"`) for things **already on screen moving** from A to B: Flip reflows, the head travelling into the marquee, a card flying to the drawer.
     - Durations come from two tiers:
     - **UI** (buttons, menu, drawer, hotspot tooltips, toggles, hovers): 150/200/300 ms, never over 300 ms.
     - **Cinematic** (rare or first-time moments only: loader, section reveals, visor dive): 600/900 ms.
     - The visor page transition stays ≤ 400 ms end to end (the Doherty threshold). The new page's content is already prefetched, so nothing waits on the network mid-wipe.
     - Allowed exceptions, whitelisted in the audit: scroll-scrubbed motion (linear, tied to scroll), the marquees (linear, constant), the loader's gantry rush (ease-in, physical acceleration), the 60 ms LED flicker, Theatre camera keyframes, the invalid-submit shake (360 ms), the chequered-flag success wipe (≤ 600 ms), the hero head's rise and look-up, and the reaction test's lights.
     - Build Rive animations with the same curve where the editor allows.
  7. **No fake social proof:** no invented testimonials, ratings, logos, "trusted by" rows or stats. Empty slots show `TODO(srini)` until real content exists.
  8. **No dead controls:** every button and link goes somewhere real. No `href="#"`, no empty `onClick`, no buttons with no action. External links are checked in CI.
  9. **No gradient text and no em dashes (—) in site copy.** En dashes in date ranges are fine.
  10. **No "scroll down" cues:** no bouncing chevrons or "scroll to explore" text. The thin progress bar is allowed, because it's a position indicator, not a cue.
  11. **No identical card grids:** the Hall of Fame varies rhythm and size (see §10).
- **Design floor** (also in `.claude/skills/design-floor`):
  - **Text:** body line length 45–75 characters. Tracking tightens as size grows. Light-on-dark text gets a touch more line height (+0.05) and a slightly lighter weight than the same style on light backgrounds: Mona Sans body is 400 on light and 380 on dark, using the variable axis.
  - **Spacing:** more space above a heading than below it. Section padding is fluid (`clamp()`), so phones don't get desktop spacing.
  - **Colour roles:** six named roles (background, surface, text, text-muted, line, accent) plus red as the only accent. Muted text is tinted, not grey. No pure black (`#000`) anywhere, including the gantry, which uses near-black. Document the dark ↔ light section switching as the one colour exception.
  - **Depth:** five tools only: offset shadows (always with a soft blur, never a zero-blur block shadow), edge light (rim highlight), scale + blur for distance, overlap, and film grain at ≤ 4% alpha. Never glow blobs.
    - The grain is the React Bits `Noise` component at ≤ 4% alpha, static under reduced motion and off in lite mode.
    - Edge light is `GlareHover`, used only on the visor.
- **Effect budget (no stacked trends).** Any single trendy effect is fine; stacking several on the same thing is what reads as AI-built. So:
  - **Per element:** at most **one** ornamental effect, and only one with motion. Examples: tilt, glare, grain, blur, glow, pixel dissolve, magnetic pull, gradient border.
  - **Per section:** at most **one** signature effect.
  - The film grain is one global texture and counts once for the whole page.
  - The audit lists effects per element and per section and fails on any over-budget stack.
  - Example: the helmet card hover is tilt + content reveal only. The glare moved to the visor.
- **Text layout rules** (Dan Liu):
  - **Line height falls as size grows:** display (SRINIVASAN, ON / TRACK) 0.9–1.05, titles 1.1–1.3, body 1.4–1.5.
  - **Weight:** body text is weight 400 on light sections and 380 on dark ones (above), so bold actually stands out. Never a heavy weight for paragraphs.
  - **Alignment:** left-align by default. Never centre a title over left-aligned content, and never centre a paragraph longer than 3 lines. Text on one row shares a baseline; text inside a shape is optically centred.
  - **Line length:** at most 75 characters; body text never spans the full width.
  - **Spacing between stacked text:** the gap equals the smaller text's size, or the larger line height when sizes are similar. Related items sit closer; section titles get more space above than below.
  - **Buttons and inputs:** more horizontal than vertical padding. At ~1.4 line height, the label fills about half the control's height.
  - **Scale:** this is a showcase site, so go big. Desktop display type of 100 px+ and 192–256 px between major sections; scale both down fluidly on phones.
- **Colour rules** (Dan Liu):
  - **Build every tint in OKLCH**, so brightness is perceptually even. Each colour family keeps one hue: all blues share a hue, and so do all greys.
  - **Greys are neutral charcoal (owner decision, 2026-12-09: red, black, white and charcoal).** Graphite `#0F0F10` and off-white `#F5F5F4` already follow this; keep every in-between grey neutral.
  - **Text on light sections** is a dark tint of the section's own hue, never pure black. **Text on dark sections** is the off-white.
  - **Raised surfaces are lighter than what's below them** in dark sections (drawer, cards, HUD panels).
  - **Shadows stay dark everywhere:** a near-black shadow colour at low opacity, never a light or coloured shadow. The only glows are light sources, tinted to match their source (red LEDs glow red).
  - **Use opacity for hierarchy:** secondary text is the primary text colour at reduced opacity, and borders are the text colour at low opacity. Red stays reserved for the §14 uses. Every composited result still passes AA (checked by the scroll audit).
  - **One semantic exception:** form validation errors use a single muted error red (AA on both section colours), always paired with an icon and text, never colour alone. Nothing else may use it.
  - **No plain two-colour linear-gradient backgrounds. Red never fills more than 2% of a viewport and is never used for body text:** accents only.
- **Motion rules** (also in `.claude/skills/motion-craft`):
  - **Every animation needs a reason:** spatial continuity, state change, feedback, or delight on a rare first-time moment. If unsure, delete it.
  - **Frequency sets the motion:** keyboard-triggered actions (Esc, Tab, shortcuts) and anything repeated constantly get no animation.
  - **Easing:** enter and exit use `brand-out`; on-screen movement uses `brand-in-out`. `ease-in` is banned on UI; the gantry rush is a cinematic exception.
  - **Entrances:** UI elements appear from `opacity: 0` + `scale(0.97)`; larger panels (drawer, menu) from `scale(0.95)` or an 8–16 px translate. Never from `scale(0)`.
  - **Pressed buttons:** `scale: 0.97` on `:active`, with `transition: scale 150ms` on `brand-out`.
  - **Invalid submit:** shake each invalid field once: `translateX` 0 → −10 → 10 → −6 → 6 → −3 → 0 px over 360 ms (a whitelisted feedback exception to the 300 ms rule). Add the error colour, icon and message. No shake under reduced motion.
  - **Direction-aware swaps:** in the project drawer, Previous/Next slides the next project in from the direction of travel instead of crossfading. Back navigation reverses the visor wipe.
  - **Disclosures** ("More" in race reports, "Read the full recommendation"): animate `height: auto` with `:root { interpolate-size: allow-keywords }` where supported; elsewhere expand instantly. This is the one permitted layout-property animation, because disclosures are rare, user-initiated and short.
  - **Theme flips:** when the nav switches dark/light between sections, apply a `.theme-switching` class that sets `transition: none !important` on its children for that frame, so nothing flashes through in-between colours.
  - **Flicks and drags** (image carousel drag, 3D path; phones use native scroll-snap, §12): on release, hand off to inertia that keeps the release velocity (GSAP `InertiaPlugin`, free), settling with no bounce. Never a fixed-duration tween.
  - **Ends of carousels (3D path):** past the first/last image, add rubber-band resistance that grows the further you pull, then spring back on release.
  - **Arrow keys:** anything the arrow keys move (carousel, filter chips, the game-list focus) moves instantly, with no animation.
  - **Tooltips** (telemetry values, icon-only controls): the first one waits ~400 ms. Once any tooltip is open, moving to the next shows it instantly, with no delay or animation, until the pointer has left the group for ~300 ms.
  - **Hover without flicker:** the hover listener sits on a static parent and only a child moves (the button label roll, the card tilt, link underlines). The hovered element itself never moves out from under the pointer.
  - **Crossfades:** whenever one image or state fades into another (the section-5 head ↔ helmet renders, livery swaps, 2D-path transitions), add a brief `filter: blur(2px)` at the midpoint so it reads as one smooth change, not a double exposure.
  - **Stagger groups**, never animate them as one block (`choreograph`). UI groups use 30–80 ms steps and finish within the 300 ms budget, so long lists stagger only the first 5 visible items. First-run moments (the name slam, HUD stats) may use 100–150 ms steps. Never a uniform stagger: the lead item travels furthest, supporting items less, and decoration fades in place. Order follows importance. One entrance per container: if a panel slides in, its contents don't also stagger. Choreography never blocks a click. This covers menu links, filter results, HUD stats and certification rows.
  - **Swaps and filters:** when a filter changes the Livery Wall, game list or Off Track groups, use GSAP Flip.
    - Remaining items glide to their new spots with `brand-in-out`.
    - New items enter with the entrance rule.
    - Leaving items are taken out of layout immediately (absolutely positioned while they fade), so the new layout takes its place at once and nothing jumps.
  - **Travel on an arc, with a lift at the peak:** when a helmet card opens its drawer, the helmet thumbnail flies from the card to the drawer header along a curved MotionPath with `brand-in-out`.
    - At the arc's peak it scales up to ~1.15 and its offset shadow grows and softens, as if lifted off the table, then settles.
    - Reduced motion: an instant swap.
  - **Numbers roll like an odometer:** HUD stats, Pit Wall figures and telemetry readouts roll each digit vertically into place (staggered right-to-left) instead of swapping or counting through every value. Tabular numerals prevent width jitter.
  - **GPU hints only while moving:** set `will-change: transform` just before an animation and remove it afterwards (GSAP `onStart`/`onComplete`). Never leave it permanently on many elements.
- **Typography details:**
  - **Fluid headlines:** sizes use `clamp()` (e.g. section titles `clamp(2rem, 1rem + 5vw, 4rem)`; display sizes larger), never jumping at breakpoints.
  - **True centring:** button and chip labels use `text-box-trim: trim-both; text-box-edge: cap alphabetic` inside `@supports`, so text sits truly centred in its pill.
  - **Underlines:** links use `text-underline-offset: 0.2em` so they clear descenders (g, y, p).
  - **Balanced headlines:** `text-wrap: balance` on every heading, card title and pull quote, so no line ends with a single orphaned word; `text-wrap: pretty` on body text.
  - **No layout shift on bold:** tabs and filter chips (Livery Wall years, Off Track groups, game genres, the current nav item) reserve their bold width. The label is stacked over a hidden bold copy (`display: inline-grid`, both in `grid-area: 1 / 1`, `::after { content: attr(data-text); font-weight: 700; visibility: hidden }`).
  - **Acronyms in running text** (SRE, AI, AWS, CI/CD, MCP): `font-variant-caps: all-small-caps`, *only* if the font has real small caps (`smcp`/`c2sc`). Check in Phase 1; if it doesn't, leave them as normal caps rather than faking it. Headlines are already uppercase and exempt.
  - **Typographer's quotes:** curly “ ” ‘ ’ in all rendered copy, never straight `"` `'`. A content build step converts them, and the audit flags straight ones in rendered text (code samples excepted).
  - **Superscripts** don't push lines apart: `sup { line-height: 0; position: relative; vertical-align: baseline; top: -0.5em }`.
  - **Hyphenation:** `hyphens: auto` with `lang="en"` on `<html>`, applied only to body text in narrow columns (drawer, cards, mobile). Never on headings, names or the SRINIVASAN lockup.
  - **Card titles** clamp to 2 lines (`-webkit-line-clamp: 2`); the full title is in the drawer and its `title` attribute.
  - **File names** (Pit Wall route/asset list) truncate in the middle so the extension stays visible: name `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, extension `flex-shrink: 0`.
- **Forms and feedback:**
  - The contact form is a real `<form>` with `onSubmit`, so Enter submits and native validation semantics work.
  - **Validation timing:** validate on blur and on submit, never on every keystroke. A submit with errors moves focus to the first invalid field. Once a field has shown an error, re-check it live as the user types, so the error clears the moment it's fixed.
  - **No double submit:** the submit button is disabled with its label changed to "Sending…" while the request runs.
  - **Failures always say what happened**, with a **Retry** button (and the email fallback for the form). This covers the form, the lazy ECharts chunk, and a Rive or model that failed to load after its retry. Never an endless spinner or a blank area.
  - **Toasts:** none are planned. If one is ever added, its timer pauses on hover, on focus and while the tab is hidden.
- **Numbers:** every number on the site uses `font-variant-numeric: tabular-nums` (both fonts support it, so check it renders). That covers stats, dates, years, versions, telemetry, Pit Wall, certification months and the loader percentage, so digits never jitter or shift width.
- **Real loading, empty and error states.** Every async thing shows its true state, with no fake spinners or timed delays:
  - **Images:** a fixed aspect-ratio box (no layout shift) with a 16 px-wide blurred placeholder (inlined as base64, ≤ 1 KB) generated by `prep-images.ts`, replaced by the full image with a 200 ms opacity fade on load.
  - **The lazy ECharts chunk:** a static SVG outline of the chart's axes and line (from build data) until it hydrates.
  - **Rive:** the same-size SVG placeholders (§13).
  - **The drawer:** content shaped like the final layout on the first frame.
  - **The form:**
    - idle → sending (button label "Sending…", inputs locked) → sent (chequered-flag moment, then confirmation) or error (inline message plus the email fallback; input preserved)
  - **/pit-wall:** if `pit-wall.json` is missing, it says "No telemetry for this build" instead of rendering zeros.
  - **Empty filters** (no projects or games match): one plain line plus a "Clear filters" link. Never a blank area.
  - **Origin and physicality:** tooltips and popovers grow from their trigger (`transform-origin`), starting at `scale(0.95)` + opacity, never `scale(0)`. Modals and drawers keep a fixed origin.
  - **Interruptible:** menu, drawer and hover tweens retarget from their current state (GSAP `overwrite: "auto"` or reversible timelines) instead of restarting from zero.
  - **Cheap properties only:** animate `transform` and `opacity`, plus `clip-path` and `filter` only for the reveal and rush effects. Never animate `width`, `height`, `top`, `left`, `margin` or `padding` (the one exception is the disclosure `height: auto` rule above).
  - **Asymmetric timing:** opening the menu or drawer takes 300 ms; closing takes 200 ms. Press feedback is 150 ms; system responses (validation, hover) are ≤ 150 ms.
  - **Hover effects** only run under `@media (hover: hover) and (pointer: fine)`.
  - **Reduced motion** keeps opacity and colour changes but removes movement.
  - **Cohesion:** motion is precise and fast, like a pit stop. Concretely: no overshoot or elastic/back/bounce easings, no rotation beyond 6° on UI, and no looping idle animations anywhere, including the head.
- **Animation principles** (Disney's 12, applied with pit-stop restraint; each tied to a concrete place):
  - **Anticipation:** a small wind-up before every big move.
    - The head dips about 2° before it looks up.
    - The gantry pulls back about 2% before the rush.
    - The camera pulls back 3% of the dolly distance over 120 ms before the visor dive.
    - UI elements never wind up.
  - **Staging:** only one thing moves for attention at a time. When the name slams in, everything else holds still; the section score's "one job" applies to motion too.
  - **Pose to pose:** author key poses (Theatre keyframes for the camera, GSAP timelines for UI) and let interpolation fill the frames. No frame-by-frame hand animation.
  - **Slow in & slow out:** nothing moves at constant speed except motion tied 1:1 to scroll.
  - **Arcs:** the camera, the head turn, carousel planes and the helmet move along curves (`CatmullRomCurve3`, rotation about a pivot), never straight-line lerps. UI stays linear in space.
  - **Follow through & overlapping action:** after the main move stops, secondary parts settle 1–2 frames later.
    - The name's last letters land after the first.
    - HUD stats tick in after the visor stops.
    - Menu image columns settle in a stagger.
    - No overshoot bounce.
  - **Secondary action:** a small supporting detail backs up the main action:
    - the visor reflection slides as the head turns
    - speed lines during the rush
    - an LED flicker as each light switches on
  - **Squash & stretch:** only on physical metaphors. Primary buttons compress to `scale(0.97)` on press, and the 404 car squashes on its gravel landing. Never on text or cards.
  - **Timing:** UI ≤ 300 ms (as above). Cinematic beats get their full time.
  - **Exaggeration:** saved for rare moments:
    - lights out
    - the visor dive
    - a successful contact submit, which plays a brief chequered-flag wipe across the form (≤ 600 ms, then a static confirmation)
  - **Solid drawing:** flat things get volume through the §7 depth tools (offset shadow, edge light, overlap).
  - **Appeal:** judged at the art-director pass, frame by frame.
- **Art-director pass:** after the QA fixes, review every page as an art director would: hierarchy, alignment, rhythm, contrast, whitespace, image crops, motion restraint. Also check every §14 law and note pass/fail for each. List the changes, apply them, and show before/after screenshots.

## 8. Global UI
- **Nav:** "S78" mark on the left; **Resume** as the primary pill button and the Rive hamburger on the right. The nav theme flips dark/light per section (`data-nav-theme` + ScrollTrigger).
- **Hero viewport budget:** exactly one button (Resume) and three links (S78 home, menu, Latest ship). Nothing else that navigates or acts is clickable above the fold. The mute toggle and the visually hidden "Show helmet" toggle are controls, not calls to action, and don't count.
- **Fullscreen menu:** Home, On Track, Off Track, Calendar, Partners, with char-roll hover, image columns (from the §13 image set) revealed by an ellipse `clip-path`, and GitHub / GitLab / LinkedIn links.
- **Scroll progress:** thin vertical bar on the right.
- **Mute toggle:** in the nav, to the left of the Resume button; the choice is remembered in localStorage.

## 9. Loader: F1 start lights (hides all asset loading)
- **Render:** inline SVG + CSS in the root layout's initial HTML (< 10 KB), visible on first paint before any JS bundle arrives.
  - Authentic F1 gantry: a near-black beam (not `#000`) with 5 pods, each with two rows of round red LEDs. Red only; no green.
  - Unlit LEDs are dark red with a faint glass highlight; lit LEDs are bright red with a glow and a 60 ms flicker as they switch on.
  - Scale to the viewport width on mobile.
- **Timing (pure progress):**
  - An AssetManager tracks every critical asset: GLBs via THREE.LoadingManager, Rive files, fonts (`document.fonts.ready`), audio, hero images and shader compilation (`gl.compile`).
  - Weight progress by bytes where Content-Length is known, otherwise by count. Progress only moves forward.
  - Light n switches on at n × 20%. No timer, no skip button.
- **Loading detail:** one line in `--fs-xs` under the gantry, e.g. "Loading helmet… 62%". Use `aria-live="polite"` and throttle to 10 updates per second.
- **Lights out:**
  - At 100%, all five pods go dark in the same frame.
  - Then "rush through the gantry": a 600 ms ease-in **GSAP** tween (2D, not Theatre). The gantry scales 1 → 6 and moves up, with a ramping blur and radial speed lines.
  - The hero is revealed underneath, zooming out from 1.08 to 1, and the head's "look up" starts as the rush ends.
- **Sound (CC0 only):**
  - A beep as each light comes on and an engine-launch rev at lights out.
  - Attempt autoplay. If the AudioContext stays suspended, stay silent with no prompt and resume on the first gesture.
  - If no suitable CC0 beep is found, synthesise it with a Web Audio oscillator.
- **Red flag:** if progress is under 100% after 10 s, or `navigator.connection` reports 2g or Save-Data, show "Red flag: slow connection" with [Keep waiting] and [Enter lite mode].
  - Lite mode: the 2D path from §12 (no WebGL); all content stays. The AssetManager skips the 3D assets, so the lights finish as soon as fonts, the 2D hero frames and the sounds are in (target ≤1.5 s on Fast 4G).
  - Show the red flag at most once per session, and remember the choice in sessionStorage.
  - Lite mode also switches on automatically, with no prompt, if WebGL2 is unavailable or the WebGL context is lost and can't be restored.
- **Repeat visits:** if sessionStorage marks a prior visit and the assets come from cache (Resource Timing `transferSize === 0`), the lights snap on at 150 ms intervals (~1 s total). Still progress-gated.
- **Failures:** retry a failed asset once, then count it as done and log it, so a light never stalls.
- **While loading:** scroll is locked (`lenis.stop()`) and the page behind is `inert`. With reduced motion, the lights still fill and lights out becomes a 150 ms crossfade.

## 10. Home sequence

**Section score** (a starting point; refine it in Phase 0 and keep it in `BUILD_STATE.md`):

| # | Section | Feeling | Intensity | One job |
|---|---|---|---|---|
| 0 | Loader | anticipation | 6 | hide loading, build tension |
| 1 | Hero | arrival | 9 | who + #78 + resume one click away |
| 2 | Marquee + signature | swagger | 5 | personality |
| 3 | Statement | calm conviction | 3 (valley) | the philosophy in one line |
| 4 | Horizontal track | warmth | 5 | the human behind it |
| 5 | On / Off Track | choice | 6 | route to work vs side projects |
| 6 | Helmet deep dive → visor | awe | **10 (peak)** | skills + proof |
| 7 | Hall of Fame | curiosity | 7 | projects, explored at will |
| 7b | Pit stop (release flow) | precision | 8 | how he ships safely |
| 8 | Resume callout | clarity | 5 | the ask |
| 9 | Partners | credibility | 4 | who he's worked with |
| 10 | Footer, inside the helmet | resolution | 8 (end) | contact |

1. **Hero (sticky, ~200vh):**
   - **Why a 3D hero here,** although `docs/design-contingency.md` lists "3D hero scenes" under things to avoid: that rule targets stock 3D decoration. This hero is his own stylised likeness, a clip he supplied, and it carries the story (looking up at lights out). Never use a stock head or a generic 3D object.
   - **Motion (decided: no cursor following):**
     - The head is the frame sequence from his clip (§13), drawn on a plane in the single WebGL canvas on the 3D path and on a 2D `<canvas>` on the 2D path. It starts below frame, on frame 0 (looking down).
     - As the gantry rush ends, the plane rises into frame over 600 ms (`brand-out`), a transform. 150 ms after the rise starts, the frames play the look-up into the camera over 900 ms (1,050 ms in total). The 2° anticipation dip (§7) is a rotation of the plane about the neck point just before frame 1.
     - Then it holds completely still on the hold frame: no cursor following, no idle sway, no scroll-driven turning, no looping frames.
   - **Livery reveal on hover (desktop 3D path):**
     - **It's one persistent effect, not a hero-only trick (decided).** The circle is active whenever the head or the #78 helmet is in the viewport: in the hero, while the head travels into section 2, and through the helmet deep dive (section 6). It stays on until you scroll past the helmet, and turns off only when the head/helmet leaves the viewport or the visor dive starts. Scrolling back up turns it on again.
     - Same radius, damping and edge everywhere, so it reads as one continuous thing following the helmet down the page.
     - A circle of radius 140 px follows the cursor over the head, damped at 0.15 per frame. Inside it, the cel-shaded 3D #78 helmet (the brand livery) is rendered over the head. The helmet is parented to the head plane and fitted to the hold frame (§13), so it sits exactly where a real helmet would and moves with the plane when the head travels into section 2.
     - The reveal arms only once the head is on its hold frame, because the fit matches that frame alone. Hovering during the 1,050 ms look-up does nothing.
     - The circle is a shader mask (stencil or uniform), not a DOM overlay. It grows from 0 to 140 px over 200 ms on `pointerenter`, by animating the radius uniform (not CSS `scale(0)`), and shrinks over 150 ms on `pointerleave`. The edge is soft (24 px).
     - Keyboard: focusing the hero's visually hidden "Show helmet" toggle reveals the full helmet; toggling again hides it.
   - As the eyes meet the camera, SRINIVASAN slams in (chars masked up). **78** is set in `--fs-sm`, beside the eyebrow.
   - **"Latest ship" card:** the most recent push or release among the public projects in `PROJECTS` that have a `repo` (never an excluded or private repo), using `data/github.json`, with a Rive track-outline glyph, project name, date and link.
   - On scroll, the head moves into section 2.
2. **Marquee + signature:**
   - A giant SRINIVASAN marquee (CSS animation, paused offscreen). It moves for more than 5 s alongside other content, so it pauses on hover and keyboard focus, is stopped under reduced motion, and has a 44 px pause/play button (WCAG 2.2.2). The same applies to the two Partners marquees.
   - The signature is drawn by **GSAP DrawSVG** as you scroll, using the generated single-stroke `signature.svg` (§13).
   - A carousel of the §13 image set (tool screenshots, liveries, diagrams) that bends with scroll velocity on the 3D path (WebGL). On the 2D path it's a native swipe row with scroll-snap (§12) and doesn't bend.
3. **Statement:** "This site works like a vending machine." with 2–3 keywords emphasised by weight and full-opacity text against muted surrounding text (not red), and an animated Rive helmet icon.
4. **Horizontal track:** a pinned strip mixing screenshots of his live tools with generated liveries and diagrams (§13), each with a caption eyebrow such as "Self-healing deployment, 2025", with pull quotes and the signature interleaved. Pull quotes come only from the recommendation excerpt (§3) and lines already in `HOME_COPY`; no new quotes are written. If fewer than 2 qualify, the track runs without them. The background lerps graphite → off-white as you scroll (WebGL on the 3D path, a CSS custom property on the 2D path).
5. **On Track / Off Track:** split headings slide in from opposite sides. "ON TRACK: work & experience" links to /on-track; "OFF TRACK: side projects & homelab" links to /off-track. Behind them, the hold frame of his head crossfades to the cel-shaded #78 helmet fitted over it at the same angle. The helmet image is pre-rendered by `render-helmets.ts`, so this works identically on both paths.
6. **Helmet deep dive (Theatre sequence, scroll-driven):**
   - The #78 helmet, wearing his signature livery (the brand preset of `scripts/liveries.ts`), turns into a three-quarter view as you scroll. The persistent livery reveal (§10, hero) carries on here: outside the circle the helmet is a dark silhouette, and inside it the livery shows. The hotspots sit above the mask, so they stay visible and clickable inside and outside the circle. The reveal switches off when the visor dive starts.
   - **7 hotspots**, one per existing `SKILL_DOMAINS` entry, in its order: AI, LLM & MCP · CI/CD & Automation · Cloud Architecture · Config & Containers · Observability & SRE · Scripting & Core Stack · Security & Compliance. Each opens a card listing that domain's skills, with links to the projects that prove them (the `project` field). Serial position: AI first, Security last.
     - **Opening:** on hover (fine pointer), or tap/Enter. A click pins the card open.
     - **Safe triangle:** the hotspots sit close together, so while the pointer travels from a hotspot towards its open card, a triangle from the pointer to the card's two nearest corners keeps that card open, and neighbouring hotspots don't steal it. Leaving the triangle closes the card after 300 ms.
   - The camera dollies through the visor into a HUD whose stats roll into place like an odometer (§7): years since 2021 (computed at build), public repos (from `data/github.json`), upstream contributions (3, `CONTRIBUTIONS.length` after the rule 12 Wireshark addition), certifications (24, `CERTS.length`). Each figure is rendered in the HTML as its true value and animated only after mount (the existing `CountUp` pattern), so no-JS readers and crawlers see real numbers.
   - It then exits into an onboard cockpit view, then a "season" track that traces with scroll: Madras Institute of Technology 2017–21 → Granite River Labs 2021–23 (2 awards + promotion at 6 months) → Thomson Reuters 2023–now (DevOps Engineer, then Site Reliability & AI Engineer from Jul 2026).
7. **Helmet Hall of Fame (projects, one livery each).** "Hall of Fame" is the internal name only; the visible heading is **"LIVERY WALL"** (§20), so it isn't the reference site's wording.
   - Cards are clipped by a helmet-shaped SVG mask (separate mobile mask).
   - **Not a uniform grid:**
     - On desktop, a 12-column grid: repo2graph spans 6 columns × 2 rows, and the rest repeat the column pattern 4 · 4 · 4 / 3 · 6 · 3 / 5 · 7.
     - Every third card is offset 48 px down. Overlap is none, so hover tilt never clips a neighbour.
     - On tablet, 6 columns (featured 6 × 2, others 3).
     - On mobile, a single column alternating left/right inset of 24 px.
   - **Order:** **repo2graph is pinned first.** The rest are chosen from his public repos by score: has README and description, recent activity, stars, live demo, relevance to SRE/AI.
     - Candidates are the current site's 23 builds (use their existing slugs):
       - **Live:** Self-Healing Deployment, PDF Tools, vFactor Solutions (client site, vfactorsolutions.com), doc2md-action.
       - **Platform and AI:** repo2graph, tokenmiser, Pennywright, Multi-AI Toolkit, Multi-Cloud Free-Tier Platform, authormark-watch, Cairn, Offline RAG Knowledge Assistant (zim-assistant).
       - **CI/CD and packaging:** GitHub Actions Snippets, WiX Installer Template, Study Brainrot Generator, Minecraft Server GitOps, Azure Pipeline Trigger.
       - **Hardware and imaging:** Pi Image Tools, Matter Test Harness Image Builder, Pi Image Build Automation, Pi Image Shrink.
       - **Utilities:** Local Photo Browser, dd Block-Size Benchmark.
     - Public repos get live GitHub stats; private ones show the "Private repository" badge.
     - Resolve the exact repo slugs from the GitHub data. Up to 14 on home; the full catalogue lives on /off-track.
     - Propose the order at Checkpoint 2.
   - **Hover** (fine pointer only; 300 ms UI tier):
     - The card's inner layer tilts ≤ 6° (`TiltedCard`). There's no glare on cards, per the effect budget.
     - The livery pixel-dissolves into the project's architecture diagram (`PixelTransition`, grid of 10–14 cells).
     - The alternate livery angle is shown in the drawer instead.
   - **Select:** opens a drawer with the explanation, stack, GitHub stats, repo link, and a live-demo link where one exists:
     - PDF Tools → `/devshed/browser-pdf-tools/`
     - Self-Healing Deployment → `/devshed/self-healing-deployment/dashboard/`
     - doc2md-action → `/devshed/doc2md-action/site/`
     - vFactor Solutions → `https://vfactorsolutions.com/`
     - Each drawer also links to its full page at `/projects/<slug>/`.
   - Filter by year (`Project.year`: the repo's creation year, or the year Srinivasan gives for private ones), with a CTA → /off-track.
7b. **Pit stop: the release flow** (from `RELEASE_FLOW` and `RELEASE_FLOW_RETURN_PATH` in `lib/data/pipeline.ts`):
   - The six stages (Commit → Build → Backup → Gate → Promote → Verify) are drawn as a pit-crew sequence: a pinned section where each scroll step lights one stage and shows its note.
   - After Verify, a return line draws back from Verify to Commit (DrawSVG) with the rollback text: "the same pipeline in reverse".
   - Copy is reused verbatim except outcome figures (rule 2). The four health-gate conditions and the retry parameters (5 attempts, 2 s) stay, because they are design parameters.
   - Mobile: a vertical sequence. Reduced motion: all stages shown at once.
8. **Resume callout:** the section opens with a visor-shaped wipe; single CTA "Download resume" → `/resume.pdf`.
9. **Partners:** two type-only marquees running in opposite directions: employers (Granite River Labs, Thomson Reuters) and upstream contributions (Wireshark MR #11008, Pumpkin PR #3145, AITrading PR #15). CTA → /partners.
10. **Footer:**
    - Contact form → Formspree: name, email and message, the `_gotcha` honeypot field, and success/error states. It works **without JavaScript**: a plain `<form action="https://formspree.io/f/xrpzzlaz" method="POST">`. With JS, it's enhanced to `fetch` with `Accept: application/json` and in-place states.
      - **Redirect after a no-JS submit (decided: free plan):** Formspree's free plan can't redirect to the site's own page, so no-JS visitors land on Formspree's thank-you page. That's accepted. With JS (almost everyone), the success state shows in place. Keep `/thank-you/` restyled and `noindex` for old links. The free plan caps submissions at 50 a month; if Formspree rejects one for quota, the error state shows the email fallback.
    - "Deployment regions": status pills for US and India with an 8 px **red** "operational" dot. No green; red is the only saturated colour.
    - Sign-off line, the availability chip, socials, page links (including Pit Wall), privacy note ("No analytics. No cookies. No trackers.").
    - **The scroll ends inside his helmet.** The footer is clipped by the visor-aperture shape, and the WebGL helmet interior (padding and visor edge, rendered with a 6 px depth-of-field blur at 60% opacity) frames it. The last frame is the contact form seen through the visor, like a HUD. The 2D path uses a flat SVG visor frame.

## 11. Pages
- **/on-track (work & experience):**
  - **Race reports:** all 20 `INITIATIVES`, grouped under Thomson Reuters and Granite River Labs (company headers carry the role history from §3). Each initiative shows its title, tags and 3 lines of summary; the full write-up sits behind "More" (a disclosure). Outcome figures are stripped (rule 2).
  - Then education (the degree plus the two university projects with dates), languages as a type-only row with levels, the 24 certifications grouped by year with Verify links (completed ones only), and the recommendation.
  - **Work authorization block** (rendered from `CLEARANCE_DATA`, with the rule 12 edits): the three regions (United States: US Citizen; India: OCI cardholder; Global remote), each with its badge, headline, status line and engagement models exactly as in the data (US: Full-Time W-2, C2C / 1099 Contractor, Direct Hire; India: Direct Full-Time, Independent Consultant, Retainer). No flag emojis, no city and no live clocks.
  - Elsewhere on the site, work authorization is only the two footer pills.
  - **Telemetry section** (ECharts, SVG renderer), styled like F1 telemetry rather than a dashboard:
    1. **Speed trace:** weekly **public** GitHub contributions since 2021 (no private-repo counts, even if GitHub exposes them) as a single red line on graphite, with the career eras shaded as "sectors" (`markArea`: MIT, Granite River Labs, Thomson Reuters).
    2. **Stint chart:** horizontal bars per year showing his main languages, like tyre stints.
  - **Data:** fetched at build time by `scripts/fetch-github.ts` (GraphQL `contributionsCollection` + repo languages) into `data/github.json`. The API returns at most one year per query, so it loops year by year from 2021, and it ignores `restrictedContributionsCount` (private work). No runtime API calls.
  - **Rules:** no legends where direct labels work, no gridline clutter, no pie or radar charts. Each chart has ECharts `aria` enabled plus a visually hidden data table.
- **/off-track (side projects, homelab & hobbies):**
  - The full project catalogue (home shows a curated subset), grouped as Homelab & offline AI, Infra & DevOps tools, AI tooling, and Hardware & imaging. Same helmet cards, diagrams and drawer; no project appears twice on the page.
  - Then `#hobbies` (the old `/hobby` content):
    - **Favourites** (`FAVOURITES`: iRacing, THE FINALS, VALORANT) lead, with iRacing first as the F1 tie-in.
    - **Sim racing:** iRacing, F1 25, Assetto Corsa / ACC (from `BY_GENRE`).
    - **Other pursuits** (`PURSUITS`): painting, digital art, puzzles.
    - The game library from `BY_GENRE`: a filterable, type-only list. The count shown is the module's own total. Word it as games he owns ("in my library"), never as games completed, and show no hours or achievement counts.
- **/calendar (career timeline as a race calendar):** rounds come only from dated facts already in the repo: the B.E. (2021), each role and start date in §3 (including the Jul 2026 move to Site Reliability & AI Engineer), certification years from `CERTS`, upstream merges from `CONTRIBUTIONS`, and first public release dates of featured projects from `data/github.json`. Subagent C drafts `lib/data/timeline.ts`; Srinivasan approves it at Checkpoint 2. Each milestone is a "round" with a Rive track outline (`tracks.riv`, input `round`), a date and a one-line result. The current round is highlighted.
- **/partners:** employers and the three upstream contributions, each with what was done, its real state (from the build-time API data) and a link where the upstream is public. AITrading's upstream is private: no link.
- **/pit-wall (the site's own build telemetry):**
  - A static page reading `/pit-wall.json`, a same-origin file that CI writes into the build output after its checks.
  - **It shows:**
    - commit SHA and build time
    - per-route JS sizes against the §15 budgets
    - Lighthouse scores per page (desktop and mobile)
    - the AI-tell audit result, scroll-audit result and link-check result
    - loader payload size
  - **Style:** like an F1 pit wall (a row of monitors), built with plain SVG/CSS (no ECharts). Status is shown with tints, labels and the one red accent for "within budget". No red/amber/green traffic lights.
  - **Text block:** health checks run after every deploy, and any failure rolls back automatically.
  - **Linked only from the footer**, not the main menu.
- **404 (`404.html`): "Track limits exceeded."**
  - A short Rive or SVG gravel-trap moment (the S78 car skids into gravel, then settles; static under reduced motion).
  - One button, "Rejoin the track", to `/`, plus links to On Track and Off Track.
  - GitHub Pages serves it for unknown paths.
- **Print stylesheet for /on-track** (recruiters print):
  - Hide the nav, WebGL, Rive and animations.
  - Near-black text on white (`#111`, never `#000`), one race report per page break.
  - Expand the recommendation in full.
  - Print link URLs after their text.
  - Footer with the site URL, `/resume.pdf` and the email.
- **Easter egg: reaction test** (lazy-loaded, ≤ 15 KB gzip, outside the home JS budget):
  - **Trigger:** typing `boxbox` on desktop (ignored while focus is in a form field), or a 1 s long-press on the S78 nav mark on touch. The S78 mark gets `-webkit-touch-callout: none`, and the long-press cancels the iOS link preview. The pit radio line hints at it. Nothing on screen advertises it.
  - **Game:** a full-screen overlay reusing the loader's gantry SVG and beeps (silent if the visitor has muted). The five lights come on one per second, then go out after a random hold of 0.2–3 s. Click, tap or Space reacts. A press before lights out is a jump start.
  - **Result:** reaction time in seconds to 3 decimals (from `performance.now()`), plus the visitor's best, stored in localStorage under `s78-best` (one of the rule 3 keys).
  - **Exit:** Esc, the close button or browser back. Focus returns to where it was.
  - **Accessibility:** keyboard-operable; the result is announced via `aria-live`. Reduced motion keeps the game (lights are state changes) and drops the overlay's entry animation.
- **Console "pit radio"** on every page load: one `console.info` (no emoji, no styling hacks), e.g. `[pit radio] Box, box. Looking for an SRE & AI engineer? https://srinidevops.com/resume.pdf · build <sha>`.

## 12. Mobile (same story, not a cut-down site)
- **Phones use the 2D path (decided).** It applies when `(max-width: 767px), (max-height: 500px)` matches at load (so a phone opened in landscape still gets it), and also to lite mode, the red flag, devices without WebGL and WebGL context loss. No WebGL context is created on this path. The story, sections and copy are identical; only the rendering changes.
  - **Hero head:** the 24-frame phone set from the clip (§13), with the same rise and look-up as desktop, played once as the gantry rush ends on a 2D `<canvas>`, with the same 1,050 ms timing as desktop, then held on the hold frame. The path is decided once per load; rotating the phone doesn't switch it.
  - **Helmet:** an SVG helmet drawn in code by `scripts/helmet-svg.ts`, in two views (front, three-quarter). The front outline is traced from the hold frame's silhouette, so it fits the head exactly. The shell is a `clipPath` filled with the project's livery SVG from `liveries.ts`; there is no texture baking. It matches the cel look (§13): flat fills, two shade bands, and the same ink outline.
  - **Livery reveal:** works everywhere the desktop one does (hero through the helmet deep dive, until you scroll past). Press and hold on the head or helmet for 300 ms. The SVG helmet shows in a 120 px circle under the finger (an SVG `<mask>`); lifting the finger hides it. No swipe gestures on the hero, so nothing fights scrolling.
  - **Head after the hero:** the 2D head scrolls away with the hero instead of travelling into section 2.
  - **Helmet deep dive:** the three-quarter SVG helmet with the 7 hotspots as SVG anchors. Below 768 px the same 7 hotspots also appear as a wrapping row of chips under the helmet, so 48 px targets never overlap on a small helmet. The visor dive becomes a 2D zoom: the visor shape (`clip-path`) scales up until it fills the viewport over 900 ms (`brand-in-out`), revealing the HUD.
  - **Cockpit and season track:** the cockpit is a static SVG frame of the onboard view, and the season track is an SVG path drawn with DrawSVG as you scroll, with the same three stops.
  - **Track and theme lerps:** CSS transforms and custom properties. The carousel is a native scroll-snap row (mobile platform rules, below).
  - The Livery Wall uses the same pre-rendered WebP thumbnails on both paths.
- **Orientation:** when `(orientation: landscape) and (max-height: 500px)` matches on home, show the "Turn your phone upright" screen (`rotate.riv`; copy in §20). Tablets and other pages work in landscape.
- **Mobile-specific assets:** fit-to-width SRINIVASAN lockup (never split or hyphenated), the 2D head frames and SVG helmets (above), canvas DPR clamped to 1.5.
- **Project drawer on phones:** a bottom sheet with a visible drag handle and a close button.
  - Swipe down to dismiss (`gestures`): the sheet tracks the finger 1:1, with direct transform writes and `transition: none` while dragging. It closes when dragged past 40% of its height or flicked faster than 0.5 px/ms (GSAP `InertiaPlugin` carries the velocity). Otherwise it snaps back quickly (≤ 200 ms, `brand-out`). The handle gets `touch-action: none` and `user-select: none`.
  - The drag only starts from the handle, or from the content when the content is already scrolled to the top, so reading never closes it by accident.
  - Back closes it too (§6).
- **Touch replacements:** hover becomes tap (tap a helmet for its diagram, tap again for the drawer), and the livery reveal becomes press-and-hold (above).
- **Mobile platform rules (standing; apply to every element of these kinds, on every page and on both paths):**
  - **Inputs:** every `input`, `select` and `textarea` has a computed `font-size` of at least 16 px at every width, so iOS doesn't zoom in on focus. This holds even where the type scale would go smaller.
  - **Tap flash:** set `-webkit-tap-highlight-color: transparent` globally. Every link and button gets its own `:active` state: buttons `scale(0.97)`, text links drop to 70% opacity, both over 150 ms.
  - **Hover styles:** every `:hover` rule lives inside `@media (hover: hover) and (pointer: fine)`, so nothing stays stuck after a tap.
  - **Buttons:** `touch-action: manipulation` on all buttons, links styled as buttons, filter chips and hotspots, so quick taps don't double-tap-zoom.
  - **The hero head (2D path):** `touch-action: pan-y` (scrolling still works), `-webkit-touch-callout: none` and `user-select: none`, so press-and-hold reveals the helmet instead of opening the iOS image menu or selecting text.
  - **Popups and sheets:** the menu, project drawer, hotspot cards, pit-stop stage detail and reaction-test overlay all get `overscroll-behavior: contain`, so scrolling inside them never scrolls the page behind. The page behind is also locked (`lenis.stop()` + `inert`) while they're open.
  - **Email fields:** `type="email"`, `autocomplete="email"`, `autocapitalize="off"` and `spellcheck="false"`, so the keyboard starts lowercase and shows the @ key.
  - **Contact form keyboard:** name gets `autocomplete="name"`, `autocapitalize="words"` and `enterkeyhint="next"`; email gets `enterkeyhint="next"`. The message `textarea` keeps the default return key, because return adds a new line there.
  - **Number fields:** `inputmode="numeric"` (with `pattern="[0-9]*"`) on any numeric input. There are none today; the rule applies the moment one is added.
  - **Verification codes:** `autocomplete="one-time-code"` on any code input. There are none today.
  - **Chat inputs:** `enterkeyhint="send"` on any chat input. There are none today; the old AI chat is dropped (rule 10).
  - **Carousels (2D path):** the image carousel is a native horizontal scroller with `scroll-snap-type: x mandatory` on the track and `scroll-snap-align: start` on each card, so every swipe lands on a card. The track also gets `overscroll-behavior-x: contain` and `scroll-padding-inline` equal to the page gutter. Native momentum replaces GSAP inertia and rubber-banding on this path.

## 13. Asset pipeline
- **Head (decided: a frame sequence from his clip, no 3D head, no scan):**
  - **Source:** `assets-src/head/lookup.mp4`, supplied by Srinivasan (in the bundle zip). An AI-stylised cartoon of him on a flat chroma-green background: 720×1280, 24 fps, 240 frames, 10 s. He starts looking down, looks up into the lens between about frame 6 and frame 55, then holds with a slow drift of a few pixels.
  - **Sponsors (decided):** the overalls already carry invented patches for his own projects: "S78" on the collar and chest, repo2graph, tokenmiser, Cairn (collar), doc2md and Pi Image Tools, with an electric-red chest stripe. Keep them as they are.
  - **Shoulder stars (decided):** keep the white star marks on both shoulders as they are.
  - **Watermark:** the generator's sparkle at the lower right of the chest (about x 600, y 1160 in the source) must not ship: crop above it (step 3), never paint it out.
  - **`scripts/head-frames.ts`** (ffmpeg + `sharp`, runs locally; the outputs are committed, the source is not):
    1. Extract every frame.
    2. Key out the green: sample the key colour from the frame corners, `chromakey` plus `despill`, then choke the alpha by 1 px and feather by 1 px, so no green fringe shows on dark or light sections.
    3. Crop to head, shoulders and upper chest so the patches show, ending above the sparkle watermark, with a 48 px fade to transparent at the bottom edge.
    4. Upscale 2× for desktop with Real-ESRGAN's anime model (`realesrgan-ncnn-vulkan`, local only). If it can't run, use Lanczos and log it in `BUILD_STATE.md`.
    5. Find the motion: the look-up starts at the first frame whose difference from frame 0 crosses a threshold. The **hold frame** is the first frame after the look-up where the frame-to-frame change stays under the threshold for 0.5 s (about frame 60 in this clip). Frames after it are dropped, so the slow drift never shows.
    6. Resample from motion start to the hold frame: 27 frames for the desktop 900 ms look-up (30 fps), and the 24-frame phone set. Frame 0 is the first, head-down frame.
    7. Write AVIF with alpha plus WebP fallbacks: desktop to `public/img/head/` at 1,000 px tall, phone to `public/img/hero-2d/` at 720×900. Write the hold frame on its own (used for the fit, home section 5, the JSON-LD `Person` image and the no-JS hero) and a contact sheet of every frame on dark and light backgrounds for the checkpoint.
  - **Playback:** one texture (3D path) or one canvas (2D path), updated from decoded `ImageBitmap`s each tick; never one GPU texture per frame. After the hold frame is drawn, every other bitmap is closed.
  - **A new clip** (higher resolution) replaces the source file; rerun `head-frames.ts`, then refit the helmet. Nothing else changes.
  - **Visual check (Checkpoint 1b):** the contact sheet shows no watermark, legible patches, no green fringe and no jump between frames (`motion-frames.ts` on the hero).
- **Helmet look (decided: cel-shaded to match the clip):**
  - `MeshToonMaterial` with a 3-band gradient map (shadow, mid, highlight) and hard steps, plus an inverted-hull ink outline whose width matches the clip's line weight at 1440 px (measure it from the hold frame). The visor gets a flat dark tint with one hard highlight band. No PBR reflections or environment maps on the helmet.
  - The livery is the SVG from `liveries.ts`, applied as the shell's texture (flat colour, so it reads as cel paint). If the chosen base's UVs can't take it cleanly, project it in the shader (planar from the sides, "78" on both cheeks) instead of fixing UVs.
  - The same material is used in the hero reveal, the helmet deep dive, the visor dive and `render-helmets.ts`, so every helmet on the site has one look.
- **Helmet fit over the head:**
  - The head plane faces an orthographic hero camera. Pose, scale and position the helmet over the hold frame so the shell covers the hair and the jaw line sits where a real helmet's chin bar would. Tune it live with Three.js DevTools.
  - Save the result as numbers in `lib/hero/helmetFit.ts` (position, rotation, scale, camera); nothing lives only in the browser. Check it with an overlay screenshot at 1440×900 and 1920×1080 at the checkpoint.
- **Helmet base:**
  - Sketchfab shortlist → Srinivasan picks → prep: a single non-overlapping UV set for the shell, a separate visor mesh, origin, scale, GLB export. Prefer a base that already has these; use Blender MCP only when it doesn't.
  - Optimise to ≤ 2 MB.
  - If no suitable CC0/CC-BY model exists, ask before generating one any other way.
- **Liveries (code-generated SVG, deterministic):**
  - `scripts/liveries.ts` builds one SVG per project from a template: base colour from a curated palette, a pattern (stripes, chevrons, blobs, grid, circuit traces), "78" on both sides, a project glyph on top, and a common electric-red brand stripe.
  - Seed it by repo name, so a new project gets a livery automatically.
  - SVG → PNG → KTX2 texture via `sharp` + `gltf-transform`. KTX2 needs the KTX-Software CLI (`toktx` or `ktx`, whichever the installed gltf-transform version calls) locally and in CI; if it's unavailable, fall back to WebP textures and note it.
- **Thumbnails:** `scripts/render-helmets.ts` loads each livery on the helmet in a headless three.js page (Playwright) and saves two angles per project as WebP. Runs locally and in CI; CI uses headless Chromium with SwiftShader for WebGL.
- **Diagrams:** `scripts/diagrams.ts` generates one SVG per project from its existing `architecture: {label, body}[]` steps in `lib/projects.ts`. No inventing from READMEs.
  - **Layout:** a left-to-right flow of numbered nodes, 1.5 px strokes in the text colour at 60% opacity, labels in Mona Sans `--fs-xs`, following `diagram-craft` (orthogonal connectors, label patches, 4 px grid, no shadows, `--r-control` corners, red on at most the 1–2 focal nodes).
  - **Budget:** 9 nodes per diagram. The two projects over it are split into part 1 and part 2, shown one after the other: repo2graph (11 steps → 6 + 5) and pennywright (12 → 6 + 6). Never shrink the type to fit.
  - **Resting frame:** in the drawer and on `/projects/<slug>/`, every step's label and body are visible text. The Livery Wall hover preview (`PixelTransition`) may show labels only, because the full facts are one click away.
  - **Accessible SVG:** `role="img"`, a `<title>` and `<desc>` with slug-prefixed IDs, real `<text>`. On phones each diagram sits in its own `overflow-x: auto` wrapper, or switches to a top-to-bottom layout below 768 px.
  - **Output:** `public/img/diagrams/<slug>.svg`.
- **Signature (generated, not hand-signed):** `scripts/signature.ts` creates `signature.svg` as **one continuous stroke**, because DrawSVG needs a path, not filled letter outlines.
  - Base it on a single-stroke script font (e.g. the public-domain Hershey Script glyphs), join the letters into one path, and smooth it with Catmull-Rom interpolation. Stroke width is 2.5 px at an 800 px render width, tapering from 60% to 100% along the path via a stroke-width mask.
  - Make 3 variants: "Srini", "Srinivasan" (default) and "Srinivasan Vijayaraghavan". Srinivasan picks one at Checkpoint 1.
- **Image set for the track, carousel, menu and socials** (decided: no photographs at all, meaning no life photos, portraits, setup photos or stock; reuse across sections is fine). Output is AVIF/WebP with `srcset`.
  - **Tool screenshots, automatic (`kind: screenshot`):** `scripts/shoot-tools.ts` (Playwright) captures every live demo, meaning the `/devshed/` tools and each project's `demo` link, at 1440×900 and 390×844, after the page settles.
    - Captions come from the project title and year.
    - No confidential data on screen.
    - Re-run on demand, not on every build.
  - **Generated (`kind: generated`):** helmet livery renders (`render-helmets.ts`) and project diagrams (`diagrams.ts`).
  - **Mix:** half screenshots, half generated. No two images of the same kind sit next to each other in the track.
  - **Processing:** `scripts/prep-images.ts` (sharp) crops each image to its focal point, writes the AVIF/WebP sizes and the 16 px placeholders, and writes `lib/data/images.ts`. Screenshots get no colour grade, because they show real interfaces. Claude Code drafts each image's `alt`, `focal` and caption, and Srinivasan checks them at Checkpoint 2.
- **Sounds:** CC0 only, e.g. Freesound filtered to CC0. Record the source URL and licence in `CREDITS.md`. If a download needs a login, list the candidates and ask Srinivasan to download them.
- **Rive files** (each with documented artboards, state machines and inputs in the README):
  - `ui.riv` (arrow, hamburger)
  - `transition.riv` (visor wipe)
  - `tracks.riv` (input `round`)
  - `helmet-icon.riv` (input `color`)
  - `rotate.riv`
  - `gravel.riv` (404: a simple S78 car silhouette skids into the gravel trap; a static frame under reduced motion)
  - Every Rive canvas has a same-size SVG placeholder.

## 14. Design rules (UX laws → concrete decisions)
Each law below is tied to a specific decision on this site. Check each one at the art-director pass.

**Attention and memory**
- **Visual hierarchy:** Srinivasan and his name are always the largest elements; numbers are secondary.
- **Von Restorff:** red appears only on the helmet livery's brand stripe, the one primary button in view, the single telemetry line on /on-track, the availability chip's dot, the two Deployment-region dots and the Pit Wall's "within budget" marks. Nothing else is red: not headings, highlighter bars, links or icons.
- **Serial position:** the strongest items go first *and* last in every list. Examples: Hall of Fame opens with repo2graph and closes with the second-strongest project; race reports start with the current role; the hotspots run AI → … → Security (the `SKILL_DOMAINS` order); every page ends with contact.
- **Peak-end:** the visor dive is the peak, and the scroll ends back inside the helmet, with contact seen through the visor. The page closes on the same image as its best moment.
- **Zeigarnik:** partial reveals (cursor mask, hover → diagram, cropped frames).
- **Goal-gradient:** the start-light loader and the scroll progress bar.

**Grouping (Gestalt)**
- **Proximity:** an eyebrow sits tight to its heading, a caption tight to its image, a stat tight to its label. Unrelated blocks are separated by a full spacing step or more.
- **Common region:** related information shares one surface (each drawer panel, each HUD frame, each race-report card). Don't add borders inside a region that already groups.
- **Uniform connectedness:** a drawn line ties sequences together: the season track joins MIT → Granite River Labs → Thomson Reuters, the calendar rounds are linked by one track line, and the telemetry sectors share an axis.
- **Similarity:** everything clickable shares one look and one behaviour (all helmet cards open the drawer; all text links use one style). Nothing non-interactive looks like a button.
- **Prägnanz:** shapes stay simple enough to read at a glance: the helmet mask silhouette, the S78 mark, the track outlines and the icons. Simplify any SVG that needs a second look to understand.

**Effort and decisions**
- **Hick's law:** one primary CTA per section, and the hero is limited to one button + three links (§8). Resume and contact are the only two site-wide CTAs.
- **Pareto:** the 20% recruiters use most (resume, contact, current role, top projects) is reachable in one click from anywhere: the Resume link in the nav and contact in every footer.
- **Cognitive load:** one job per section (the section score in `BUILD_STATE.md`). Anything that costs attention without helping gets cut.
- **Occam's razor:** when two solutions work equally well, ship the one with fewer parts: fewer components, effects and dependencies.
- **Progressive disclosure:** essentials first, detail on demand. Helmet card → hover diagram → drawer; race-report summary → expanded details; telemetry line → tooltip values.
- **Recognition over recall:** the nav and menu always show every page with the current one marked. Hotspot labels are visible text, not icon-only. The email address appears as readable text beside the form.
- **Tesler's law:** the site carries the complexity, not the visitor. Slow connections get the red-flag offer of lite mode, missing or lost WebGL switches to the 2D path by itself, and low-power devices get reduced 3D, GitHub stats are pulled at build time (no need to visit GitHub), form errors explain the fix inline, and the resume is a direct download.
- **Parkinson's law:** tasks finish faster than expected. The contact form has only 3 fields, the resume is one click, and repeat visits load in about 1 s.
- **Default effect:** defaults are the right choice for most visitors: Hall of Fame filter = All, lite mode pre-selected when the red flag fires on 2g/Save-Data, reduced motion respected automatically, and the mute choice remembered.
- **Paradox of the active user:** no tutorials, overlays or "how to use" text. Teach in context: "Hold to see the helmet" appears once, the first time someone touches the hero on the 2D path, and a hotspot shows one hint on first hover (its ring scales 1 → 1.15 → 1 once over 600 ms), never a looping pulse.
- **Fitts's law and bigger hit areas:**
  - Every interactive target is at least 44×44 px, including the hamburger, mute toggle, drawer close, filter chips and carousel controls. If a visible element is smaller, its hit area is padded out with an invisible pseudo-element.
  - Helmet hotspots get a 48 px hit circle around a 10 px visible dot.
  - Primary actions (Resume, Send) are at least 48 px tall and 160 px wide, and sit at the end of the reading path of their section.
- **Miller's law:** chunk everything into small groups:
  - 5 nav items, 7 hotspots (the upper limit), 4 HUD stats
  - race reports chunked by company, each initiative a title + 3 lines, with the full write-up behind "More"
  - certifications grouped by year, games by genre, Off Track projects by group
- **Doherty threshold:** every interaction gives visible feedback within 100 ms and completes (or shows progress) within 400 ms.
  - Hover and press states are instant.
  - The form shows a sending state immediately.
  - The drawer opens on the first frame with skeleton content if needed.
  - Page transitions finish within 400 ms. The loader is the only exception, because it always shows progress.
- **Postel's law:** accept messy input and give back clean output.
  - The form trims whitespace, accepts any case in emails, tolerates pasted text and normalises before validating, and errors say how to fix it.
  - The game list and project filters match case- and accent-insensitively.
- **Jakob's law:** follow conventions people already know:
  - logo top-left goes home, menu top-right
  - links look like links, the back button works, Cmd/Ctrl-click opens new tabs
  - the resume downloads like a file
  - Novelty lives in the show, not in the controls.
- **Aesthetic-usability:** polish buys forgiveness for small flaws only, never broken basics. Resume, contact and navigation must work perfectly in every mode, including lite, no-JS and reduced motion.

## 15. Budgets
- **Core Web Vitals:** LCP < 2.5 s · CLS < 0.05 · INP < 200 ms.
- **Lighthouse:** performance ≥ 90 desktop / ≥ 80 mobile; accessibility, best practices and SEO ≥ 95.
- **Reference devices:** "mid-range laptop" = 4-core CPU with integrated graphics, Chrome, 1440×900. "Mid-range phone" = Chrome DevTools' Moto G Power profile (4× CPU throttle, Fast 4G) plus one real Android phone Srinivasan owns.
- **Frame rate during scroll scenes:** target 60 fps on the reference laptop with a floor of 55 fps (p95 frame time ≤ 18 ms); ≥ 45 fps on the reference phone.
- **3D assets (after Draco + KTX2):**
  - **Head (3D path):** 28 frames (27 plus the hold frame) at ≤ 45 KB each, ≤ 1.3 MB in total; frame 0 preloaded.
  - **2D path:** 24 head frames at ≤ 30 KB each (≤ 720 KB in total); each SVG helmet view ≤ 30 KB gzip. Frame 0 is preloaded with `fetchpriority="high"`.
  - **Helmet base:** ≤ 80k triangles, ≤ 2 MB. Liveries are textures generated from SVG, ≤ 300 KB each, loaded on demand (only the hero livery is critical).
- **Loader payload (critical assets):** ≤ 6 MB on desktop, ≤ 4 MB on mobile.
- **JavaScript:** ≤ 450 KB gzip on home; each additional route ≤ 60 KB gzip. The Rive WASM counts toward the loader payload, not the JS budget. The lazy ECharts chunk is excluded from /on-track's initial JS but must stay ≤ 80 KB gzip.
- **Runtime:**
  - **WebGL:** one context, paused when the tab is hidden or the canvas is offscreen. On `webglcontextlost`, stop the render loop and switch to the 2D path (§12) within one frame. On `webglcontextrestored`, rebuild the scene only if the tab is visible and lite mode isn't on. Playwright forces a context loss (`WEBGL_lose_context`) on home and checks that content stays readable.
  - **Rive:** each file instantiated near the viewport and paused offscreen.
  - **Theatre:** studio only in development (dynamic import), never in the production bundle.

## 16. Accessibility
- Visually hidden real h1 ("Srinivasan Vijayaraghavan, Site Reliability & AI Engineer"). Split-text spans are `aria-hidden`, and their parent carries the `aria-label`.
- `prefers-reduced-motion`: no Lenis smoothing, no scrubbing, crossfades only. The hero head appears already looking into the camera (the last pose or frame), with no rise. The livery reveal still works, because the visitor drives it, but the circle snaps to the cursor with no damping.
- Keyboard access for the menu, hotspots, helmet cards, drawer (focus trap, Esc to close) and form, with visible focus and AA contrast.
- A skip link to the main content. One `h1` per page and a logical heading order. Every image has meaningful `alt` text (from `images[].alt`); decorative canvases are `aria-hidden`.
- Form fields have visible labels (not placeholder-only), errors are announced via `aria-live`, and success moves focus to the confirmation.
- Every page still works at 200% browser zoom and at 320 px width with no sideways scrolling, except inside diagram wrappers (WCAG 1.4.4 and 1.4.10).
- Tested with VoiceOver (Safari) and NVDA or the Chrome accessibility tree; record the results at Checkpoint 4.

## 16b. Browsers & devices
- **Playwright smoke tests run on Chromium, WebKit and Firefox.**
- **Manual checkpoints on real hardware:**
  - an iPhone (Safari)
  - a mid-range Android phone (Chrome)
  - a 13" laptop
  - a 27" display
- **iOS Safari specifics:**
  - never `100vh`: the hero uses `min-height: 100svh` (stable, never cut off), and the drawer, menu and sheet use `100dvh` (they track the browser bars)
  - **Safe areas:** `viewport-fit=cover` in the viewport meta, and `env(safe-area-inset-*)` padding on the nav, menu, footer, bottom sheet, rotate screen and reaction-test overlay, so nothing sits under the notch or the home indicator
  - expect a smaller WebGL memory budget, so keep textures ≤ 2K
  - a lost WebGL context switches to the 2D path
  - audio stays muted until the first tap
- **Low-power devices:** extend the existing `lib/usePerfTier.ts`/`PerfGuard`: treat `navigator.hardwareConcurrency` ≤ 4 *and* `min(screen.width, screen.height) < 768` as "reduced 3D" (no carousel bending, lower DPR, no postprocessing). Fully disabling 3D is still the red flag's or lite mode's job.

## 17. CI/CD (GitHub Actions)
- **Review is by screenshots only (decided; no preview deploy).** On every PR, CI publishes what Srinivasan needs to approve from his phone:
  - Playwright screenshots of every section at 390×844 and 1440×900, plus the scroll-audit contact sheets, pushed to the orphan branch `ci-shots` under `pr-<n>/<short-sha>/`.
  - A 390×844 scroll-through video per page (MP4, H.264, ≤ 10 MB each), because stills can't show the motion.
  - One PR comment, updated in place, embeds the images via `raw.githubusercontent.com` links (they render in the GitHub mobile app) and links the videos.
  - The workflow needs `contents: write` for `ci-shots` only. A weekly job deletes folders for closed PRs older than 30 days.
  - Dependabot PRs get a read-only token, so the `ci-shots` push and the comment are skipped on them (`if: github.actor != 'dependabot[bot]'`); their other checks still run.
- **On a pull request:** lint, typecheck, content schema validation, `scripts/liveries.ts` + `scripts/render-helmets.ts` + `scripts/helmet-svg.ts` + `scripts/diagrams.ts`, build (which chains `scripts/csp.ts`), a Playwright smoke test on Chromium/WebKit/Firefox, Lighthouse CI against §15, `pipx run reuse lint`, a check that each committed project skill's `SKILL.md` (`design-floor`, `motion-craft`, `diagram-craft`, `polish-review`) starts with `---`, and a check that nothing under `assets-src/` is tracked.
  - **The smoke test checks:**
    - the loader completes
    - every route and every `/projects/<slug>/` page renders
    - each redirect stub lands on the right target
    - an unknown URL shows the 404
    - the form validates
    - **Mobile platform rules (§12), checked at 390×844 in WebKit and Chromium:**
      - every form control computes ≥ 16 px
      - every `[role=dialog]` and sheet has `overscroll-behavior: contain`
      - every button has `touch-action: manipulation`
      - the email field is `type="email"`
      - the 2D carousel snaps to a card start after a synthetic swipe
      - the audit finds no `:hover` rule outside the hover media query
    - lite mode works
    - `/on-track` prints to PDF with no clipped text, no blank pages, no dark backgrounds and dark text on white (`page.pdf()` snapshot, checked by eye at each checkpoint)
  - **Pit wall:** after all checks, `scripts/pit-wall.ts` writes `out/pit-wall.json` (SHA, build time, route sizes, Lighthouse, audit results), so the deployed /pit-wall shows the numbers that gated this exact build.
  - **AI-tell audit:** `scripts/audit-tells.ts` reads the built output in `out/` and fails the PR on any §7 tell: unique font sizes or spacing values outside the tokens, easings outside the whitelist, emoji code points, fonts other than the two families, radial-gradient + blur glows outside the allowed sources, `href="#"` or empty links, and any banned dependency in `package.json` (`animejs`, `motion`, `framer-motion`, or the full `echarts` entry import).
    - **Text checks read the rendered `<body>` only.** Strip `<script>` contents (including the RSC flight payload `self.__next_f.push(...)`) and `<head>` before matching, or every page fails on serialised data (lesson from `docs/redesign-todo.md`).
    - **Duplicate detector:** fails if any sentence of 8+ words, or any stat label + value pair, appears more than once on the same page.
    - **Accent counter:** from the scroll-audit screenshots, counts pixels within ΔE 10 of `#E8112D` per viewport and fails above 2%.
    - It also checks the motion and text rules: built-in CSS easings (`ease`, `ease-in-out`, `linear` outside scroll-linked motion), `will-change` left set in static CSS, hover transforms applied to the element that owns the hover listener, straight quotes in rendered copy, any element or section over the §7 effect budget, UI transitions over 300 ms, `ease-in` outside the exception list, animated layout properties (`width`, `height`, `top`, `left`, `margin`, `padding`) outside the whitelisted disclosures, `scale(0)` starts, hover animations outside the `(hover: hover) and (pointer: fine)` query, centred paragraphs over 3 lines, and body text heavier than 400 (380 on dark sections is expected).
  - **Link check:** every internal route and external URL in the build (e.g. lychee).
  - **Scroll audit:** `scripts/scroll-audit.ts` (Playwright, desktop 1440×900 and mobile 390×844) walks every page in steps of 25% of the viewport height, waiting for animations to settle at each step. It fails on:
    - dead scroll: a step that changes nothing on screen, outside deliberate pinned holds listed in the section score
    - text that never reaches full opacity
    - text failing AA contrast against the composited pixels behind it (sampled from the screenshot, not CSS)
    - a WebGL or Rive canvas that stays blank or stuck on its placeholder
  - It outputs a **contact sheet** (a grid of all steps) per page and viewport, uploaded as a CI artifact and attached to every checkpoint.
- **On merge to main (after approval):** the existing `deploy.yml` gains the `fetch-github` step (using `GITHUB_TOKEN`) before `npm run build`; it still deploys via `actions/upload-pages-artifact` → `actions/deploy-pages`. `provenance.yml`, `secret-scan.yml` and `dependency-review.yml` must pass first.
- **Post-deploy health check:**
  - **This site's routes:** expect 200 from:
    - `/`, `/on-track/`, `/off-track/`, `/calendar/`, `/partners/`, `/pit-wall/`, `/thank-you/`, `/sitemap.xml`
    - `/resume.pdf`
    - every `/projects/<slug>/` page
    - the redirect stubs: `/projects`, `/certifications`, `/hobby`, `/contact`
    - `/privacy`, `/terms`
    - every `/devshed/...` entry point found in Phase 0
  - **Unknown paths:** an unknown URL returns status 404 with the "Track limits exceeded" page.
  - **Rollback:** on any failure, roll back by re-running the last successful deploy workflow's deploy job. `upload-pages-artifact` keeps artifacts for only 1 day by default, so set `retention-days: 90` (or the repo's maximum) on it.
  - **Launch-day checks (once, after the first production deploy):** Pages settings show "Enforce HTTPS" on; `https://srinidevops.com/sitemap.xml` lists every new route; the checkpoint report reminds Srinivasan to resubmit the sitemap in Search Console (`TODO(srini)`, doable from a phone).
  - **Other repos' paths:** check any path Phase 0 finds is served by another repo (e.g. `/pdf/` or `/Self-Healing-Deployment/`, if still live). If one fails, first check whether this deploy introduced a route collision (if so, roll back). Otherwise fail the job and report; rolling back this site won't fix it.

## 18. Definition of done
- [ ] Every §2 hard rule holds. There are no unlisted `TODO(srini)` items.
- [ ] The loader is driven by real progress, the lights go out in one frame, and the rush completes. The red flag and lite mode work. A repeat visit takes about 1 s.
- [ ] On lights out, the hero head rises and looks into the camera, then holds still, with no cursor following. On desktop, hovering the head reveals the #78 helmet in a circle that follows the cursor and sits exactly on the head. The reveal keeps working from the hero through the helmet deep dive, turns off once the helmet is scrolled past or the visor dive starts, and turns back on when scrolling up. At 390×844, the 2D path plays the rise and the look-up frames from the clip, the SVG helmet reveals on press-and-hold, and Playwright confirms no WebGL context is created.
- [ ] Every home section and every page renders at all five Playwright viewports, on Chromium, WebKit and Firefox, with no console errors other than the single pit-radio `console.info`.
- [ ] /pit-wall shows this build's real numbers. The 404 works. `/on-track` prints as the print check in §17 describes. The pit radio logs once.
- [ ] No outcome figures anywhere (generic impact), and the location shows only "India". The availability chip appears in the hero and footer. The recommendation is verbatim.
- [ ] The helmet deep dive has 7 hotspots from `SKILL_DOMAINS`, each linking to proof projects. The Pit stop section plays the six stages and the rollback return line, and its reduced-motion version shows all stages at once.
- [ ] /on-track lists all 20 initiatives grouped by company with working "More" disclosures, and shows the work-authorization block.
- [ ] The Hall of Fame shows repo2graph first, the approved order, livery thumbnails, hover diagrams, a working drawer and live-demo links.
- [ ] The visor dive, cockpit and season sequences are scroll-driven at ≥ 55 fps (p95 frame time ≤ 18 ms in a Chrome trace on the mid-range laptop). Reduced motion is respected.
- [ ] The contact form posts to Formspree with and without JavaScript (no-JS lands on Formspree's own thank-you page, because the form is on the free plan). The email shows as text, and no phone number appears anywhere in `out/`.
- [ ] A browser that visited the old site gets the new one on its next visit: the new `sw.js` deletes `sv-swr-v2` and serves navigations network-first.
- [ ] Every page in `out/` has the meta CSP, and no page logs a CSP violation. A forced WebGL context loss leaves home readable.
- [ ] Every PR has the screenshot/video comment from `ci-shots`. The reaction test opens on `boxbox` and long-press, times correctly, and closes with Esc. /on-track shows the university projects and languages, and no in-progress courses.
- [ ] Nothing in `out/` references `plausible.io`. `pipx run reuse lint` passes. Existing authormark header blocks are byte-identical.
- [ ] `/resume.pdf` downloads (the same file as before). Every `/devshed/` demo URL in rule 6 still returns 200, and `out/` has no `devshed` folder. All old URLs resolve (project pages or redirects).
- [ ] §15 budgets are met (with Chrome DevTools traces attached), and Lighthouse CI is green.
- [ ] No trackers or cookies, and no third-party runtime requests other than Formspree on submit (verified in the network panel). No secrets in the bundle.
- [ ] All nested rounded corners follow the §7 radius rules; no child reuses its parent's radius.
- [ ] Back closes every overlay without leaving the page. The phone drawer dismisses by swipe, and only from the handle or the top of its content. Hotspot cards survive a diagonal move to the card (safe triangle). The drawer-to-project-page morph works where View Transitions are supported, with the visor wipe elsewhere. Headlines are balanced, and nothing sits under the notch or home indicator.
- [ ] Every diagram passes the `diagram-craft` taste gate (budget, connectors, resting frame, accessible SVG), with repo2graph and pennywright split in two. The marquees can be paused, focus is never hidden under the nav, and pages work at 200% zoom and 320 px.
- [ ] Every target is ≥ 44 px. Every interaction responds within 100 ms and completes within 400 ms (except the loader). Modifier-clicks, back/forward and zoom all behave as browsers normally do. The animation principles are applied where §7 lists them.
- [ ] `scripts/audit-tells.ts` reports 0 tells. The link check is green. The art-director pass is done, with before/after screenshots.
- [ ] `scripts/scroll-audit.ts` passes on desktop and mobile, the contact sheets are reviewed, and the section score's peak lands on the visor dive.
- [ ] The §7 text-layout, colour and motion rules hold. The `motion-craft` review says Approve. The `polish-review` audit scores ≥ 18/20 with no open P0–P2 findings, and its direction lines are recorded in `BUILD_STATE.md`.
- [ ] The /on-track Telemetry charts render from build-time data, are accessible (aria + data table), and the ECharts chunk is ≤ 80 KB gzip and lazy-loaded.
- [ ] `CREDITS.md`, the README and `BUILD_STATE.md` are complete.

## 19. Deliverables
- A working site on branch `f1-redesign`, with one PR per phase.
- The scripts listed in §6 (`scripts/`), including head/helmet optimise.
- The 4 project skills and `VENDORED.md` in `.claude/skills/`, committed; the 34 originals stay local (§4).
- A README covering how to add a project, swap the head model, edit the `lib/data/` content modules, and the Rive input spec for each file.
- `CREDITS.md` (helmet model, sounds, fonts and their licences).
- The final checkpoint report with screenshots, traces and the list of remaining `TODO(srini)` items.

## 20. Copy deck (starting copy)
This is a starting point. Keep the voice plain and specific, in the first person ("I build…") as on the current site. Follow the §2 and §7 rules: no clichés, no em dashes, no emojis, no outcome figures. Never reuse the reference site's wording.

**Loader**
- Detail line: use the real asset names: "Loading head… 34%", "Loading helmet… 62%", "Loading fonts… 80%", "Compiling shaders… 96%". Never fake labels.
- Red flag: **"Red flag: slow connection."**
  - Subline: "Lite mode keeps every page and skips the 3D."
  - Buttons: [Keep waiting] [Enter lite mode]
- Mute toggle `aria-label`: "Mute sounds" / "Unmute sounds".

**Hero**
- Name: **SRINIVASAN** · number **78** · eyebrow "SRE & AI Engineer · on track since 2021"
- Chip: "Open to SRE & AI roles"
- Latest ship card: eyebrow "Latest ship", then the project name and date.
- Touch hint (once, on first touch of the hero): "Hold to see the helmet."
- Landscape screen: **"Turn your phone upright."** Subline: "This lap runs in portrait."

**Home sections**
- **Statement:** "This site works like a vending machine." Subline: "Static files. Nothing to crash, nothing tracking you, and every release can roll back in one step."
- **ON / TRACK:** "Work and experience: Thomson Reuters, Granite River Labs, and the systems behind them." CTA: "Go on track".
- **OFF / TRACK:** "Side projects, homelab, sim racing and the rest." CTA: "Go off track".
- **Hotspots:** the 7 `SKILL_DOMAINS` names, verbatim.
- **Pit stop:** heading "Pit stop." Subline: "How I ship: six stops, every one checked, and the same road back if anything fails." 
- **HUD labels:** "Years on track" · "Public repos" · "Upstream PRs" · "Certifications"
- **Season track:** "Madras Institute of Technology, 2017–21" → "Granite River Labs, 2021–23" → "Thomson Reuters, 2023–now"
- **LIVERY WALL:** "Every project gets its own helmet. Hover to see how it's built." CTA: "See the full garage" → /off-track.
- **Resume callout:** "The short version." CTA: "Download resume".
- **Partners:** "Teams & upstream." Subline: "Where I've worked, and code I've had merged into other people's projects."

**Footer (inside the helmet)**
- Heading: **"Box, box. Let's talk."**
- Form:
  - Labels: Name · Email · Message. Button: "Send".
  - Success: "Message received. I'll get back to you soon."
  - Error: "That didn't send. Try again, or email me at <email>."
- "Deployment regions": "US · operational" · "India · operational"
- Privacy line: "No analytics. No cookies. No trackers."

**Other pages**
- **404:** **"Track limits exceeded."** Subline: "This page ran wide into the gravel." Button: "Rejoin the track".
- **Pit wall:** heading "Pit wall". Subline: "The numbers that cleared this build for release."
- **Console:** `[pit radio] Box, box. Looking for an SRE & AI engineer? https://srinidevops.com/resume.pdf · build <sha>`
- **Pit radio, second line:** `[pit radio] Bored? Type boxbox.`
- **Reaction test:** title "Reaction test." Prompt "Go when the lights go out." Result "<t> s. Personal best: <best> s." Jump start "Jump start. Drive-through penalty." Close "Back to the garage".
