# Credits

Third-party work this site is built on, with its licence. Anything added
later (the helmet model, sounds, Rive files) gets a line here and an
annotation in `REUSE.toml` in the same commit.

## Typefaces

| Typeface | Used for | Author | Licence |
| --- | --- | --- | --- |
| Titillium Web (700, 900) | Display type | Accademia di Belle Arti di Urbino | SIL Open Font License 1.1 |
| Mona Sans (variable) | Everything else | GitHub (The Mona Sans Project Authors) | SIL Open Font License 1.1 |

Titillium Web is downloaded by `next/font` at build time and served from
this origin. Mona Sans is committed at `app/fonts/MonaSans-VF.woff2`.

## 3D model

| Asset | Author | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| "Hight detail racing helm" (helmet base) | radityoarifn | https://sketchfab.com/3d-models/none-dfa7143333504ec094965276b46e12f4 | CC BY (as listed on Sketchfab) | Chosen; not downloaded yet. `TODO(srini)`: confirm the licence on the model page when downloading on the main PC, and note here what was changed (livery, visor separation, decimation). |

Until the model is fitted, the site shows a placeholder bust and helmet
built from primitives in `components/gl/`.

## Sounds

None yet. The start-light beeps and the launch sound are synthesised in the
browser with the Web Audio API (`lib/shell/audio.ts`), so no sample files
ship. `TODO(srini)`: if recorded sounds replace them, they must be CC0; list
each file here with its source URL.

## Libraries

Runtime dependencies, all under permissive licences as published by their
authors: Next.js and React (MIT), three.js and React Three Fiber (MIT),
Lenis (MIT), Apache ECharts (Apache 2.0), the Rive runtime (MIT), and GSAP
with its plugins (GreenSock's standard no-charge licence). The exact
versions are in `package-lock.json`.

## Not used

No photographs, no stock images, no official logos and no third-party
brand marks. Company and product names are set in type.
