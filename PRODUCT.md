# Product

<!-- impeccable:product-schema 1 -->

Written by `impeccable init` in Phase −1 of the F1 build, answered from `PROMPT.md` §1, §2 and §3 (the owner's brief) rather than an interview. Where this file and `PROMPT.md` differ, `PROMPT.md` wins.

## Platform

web

## Users

- **Primary:** recruiters and engineering leads deciding whether to talk to Srinivasan about an SRE or AI engineering role. Many arrive from an outreach message on a phone, with a link to the site or straight to `/resume.pdf`.
- **Secondary:** engineers following a project link (a `/projects/<slug>/` page or a `/devshed/` demo) who want to see how something was built.

## Product Purpose

The personal portfolio of **Srinivasan Vijayaraghavan, Site Reliability & AI Engineer**, at `srinidevops.com`, told as an F1 racing season.

Success is the north star in `PROMPT.md` §1: within 10 seconds a visitor knows who he is (SRINIVASAN, #78, SRE & AI engineer) and is one click from the resume; within 60 seconds they have seen the work that proves it.

## Positioning

The site is built the way he builds production systems: static files, no server, no tracking, instant rollback, and every claim backed by a script that checks it ("This site works like a vending machine."). The `/pit-wall` page publishes the build's own checks.

## Operating Context

- Static export on GitHub Pages (Next.js App Router, `output: "export"`), deployed by GitHub Actions on merge to `main`.
- `/devshed/` on the same domain is served by a separate repository (`Srinivasan-78/devshed`) and must never be shadowed.
- The resume is the existing `public/resume.pdf`, served byte for byte at `/resume.pdf`.
- Contact is a three-field form posted to Formspree (free plan), plus the email as readable text.

## Capabilities and Constraints

- **No invented content.** Missing facts are visible `TODO(srini)` placeholders.
- **Impact stays generic.** No work-outcome figures (hours saved, percentages, RTOs, latency, microservice counts). Allowed numbers: counts of public things, dates, years of experience, the 24 certifications, and "2 awards and a promotion at 6 months" at Granite River Labs.
- **Privacy:** no analytics, cookies or trackers; no third-party runtime requests except Formspree on submit.
- **No official logos** (F1, FIA, teams, sponsors, employers). Names are set in type.
- **Location** is shown as "India" only. No phone number anywhere on the site.
- Every existing URL keeps working (project pages, or redirect stubs for retired routes).
- Content lives in the typed modules under `lib/` and `lib/data/`.

## Brand Commitments

- Name and number: **SRINIVASAN**, **#78** (from the handle Srinivasan-78).
- Eyebrow: "SRE & AI Engineer · on track since 2021". Availability: "Open to SRE & AI roles".
- Voice: first person, plain and specific. No clichés ("delve", "leverage", "seamless", "robust", "supercharge", "unlock", "elevate"), no em dashes, no emojis.
- Every asset, logo and line of copy is original. landonorris.com is a reference for interaction patterns only.

## Evidence on Hand

- **Work:** Thomson Reuters, Site Reliability & AI Engineer (Jul 2026 – present) and DevOps Engineer (Jun 2023 – Jul 2026); Granite River Labs, DevOps Engineer (Sep 2021 – Jun 2023). 20 case studies in `lib/data/experience.ts`.
- **Projects:** 23 builds in `lib/projects.ts`, some in private repositories (shown as "Private repository", no stats).
- **Upstream:** Wireshark MR !11008, Pumpkin PR #3145, AITrading PR #15. The live state of each comes from the host's API at build time; see `BUILD_STATE.md` for what Phase 0 found.
- **Certifications:** 24 from LinkedIn Learning, each with a verify link (`lib/certs.ts`).
- **Recommendation:** one, verbatim, from Vikram Bhat (Architect, Granite River Labs, June 6, 2023).
- **Education:** B.E. Electronics & Communication, Madras Institute of Technology, Anna University (2017–2021), with two university projects.
- **Hobbies:** sim racing (iRacing, F1 25, Assetto Corsa / ACC), painting, digital art, puzzle and detective games; a 219-game library across 15 genres.
- **Absent, never to be fabricated:** testimonials beyond the one recommendation, client logos, outcome metrics, photographs of any kind (the brief uses none).
- **Pending from the owner:** the head scan (`TODO(srini)`).

## Product Principles

1. Prove, don't claim: every statement on the site traces to a fact in `PROMPT.md` §3, a typed content module or a build-time API result.
2. The recruiter's path is sacred: resume and contact work perfectly in every mode, including no-JS, lite mode and reduced motion.
3. The show never costs the basics: novelty lives in the presentation, never in the controls.
4. Nothing on the site watches the visitor.

## Accessibility & Inclusion

WCAG 2.2 AA: keyboard access everywhere, visible focus, AA contrast measured on rendered pixels, reduced motion respected, content readable without JavaScript, and usable at 200% zoom and 320 px width (`PROMPT.md` §16).
