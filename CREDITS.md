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
this origin. The Black weight is also committed at
`app/fonts/TitilliumWeb-Black-latin.woff2`, read only by
`scripts/render-helmets.ts` for the social cards. Mona Sans is committed at `app/fonts/MonaSans-VF.woff2`.

## Signature glyphs

| Asset | Author | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| Hershey "Script 1-stroke" glyphs (Hershey font `scripts`), used for the drawn signature in `lib/signature.ts` and `public/img/signature-*.svg` | Dr. A. V. Hershey, U. S. National Bureau of Standards; data format by James Hurt, Cognition, Inc. | The `hersheytext` npm package 2.0.0 (`hersheytext.json`, MIT, © 2014 James T, https://github.com/techninja/hersheytextjs), which converts the Usenet distribution | Public domain, under the Usenet distribution's use restriction (acknowledgements above; see `LICENSES/LicenseRef-Hershey.txt`) | The glyphs for the letters the name needs are copied unchanged into `lib/signature.ts`, which joins them into one stroke (the S's closing curl replaced by a loop under it), smooths it with Catmull-Rom splines and adds the i and j dots as short ticks. |

The Hershey Fonts were originally created by Dr. A. V. Hershey while working
at the U. S. National Bureau of Standards. The format of the Font data in
this distribution was originally created by James Hurt, Cognition, Inc.,
900 Technology Park Drive, Billerica, MA 01821.

## 3D model

| Asset | Author | Source | Licence | Status |
| --- | --- | --- | --- | --- |
| "Hight detail racing helm" (helmet base), shipped as `public/models/helmet.glb` | radityoarifn (https://sketchfab.com/radityoarifn) | https://sketchfab.com/3d-models/hight-detail-racing-helm-dfa7143333504ec094965276b46e12f4 | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), as stated in the downloaded file's metadata | Modified by `scripts/prep-helmet.ts`: the original textures (base colour, metal/roughness) and second UV set removed; the visor, which was painted into the texture, split off as its own `visor` mesh along the existing triangle edges; re-oriented (+Y up, facing +Z), origin moved to the neck opening and scaled to 1 unit tall; welded and meshopt-compressed. Not decimated (49,542 triangles). The site renders it with its own cel-shaded material and livery. |

On the site the helmet is fitted over the head's hold frame
(`lib/hero/helmetFit.ts`). Its visor, livery and brand stripe are drawn by
the cel shader in `lib/hero/celMaterial.ts` from the helmet's own
geometry, not from the split `visor` mesh, whose edge follows the original
texture's triangles.

The head is not a third-party asset: it is a frame sequence from a clip
Srinivasan supplied (`scripts/head-frames.ts`; the source stays out of git).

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
