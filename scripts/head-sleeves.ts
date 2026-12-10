/* The sleeves the clip leaves out:  npx tsx scripts/head-sleeves.ts

   The head clip is cropped at the shoulders, so every frame of
   public/img/head fades out over its last 48 px at each side, and the bust
   floated between two soft edges. This draws the rest of both shoulders,
   the cap of each sleeve rounding over and running down out of the frame,
   in the drawing's own ink, navy and blue rim light. One image goes over
   the frames on both render paths (HeadRig, Hero2D) and in the home split
   section, so the suit has a real silhouette that runs off the bottom edge.

   Coordinates are the desktop frame's own (741 × 1000, lib/hero/
   headFrames.ts), measured on the hold frame: the shoulder line leaves the
   left edge at y 730 with a slope of 0.3, the raglan piping's outer edge is
   x 55, the sleeve seam meets the edge at y 917. The drawing is opaque from
   its outline to x 47, which also covers the cropped sleeve mark, and
   feathers into the frame by x 54. Its last 49 px fade like the frames do.

   Where it sits: SLEEVES in lib/hero/helmetFit.ts. Rerun after a new clip. */
import { statSync } from "node:fs";
import sharp from "sharp";

/** Frame px: the box this image covers. Keep in step with SLEEVES in lib/hero/helmetFit.ts. */
const BOX = { x: -104, y: 716, w: 949, h: 284 };
const OUT = "public/img/head/sleeves";
const FRAME_W = 741;

/* One sleeve, drawn as the left one; the right is its mirror image. */
const OUTER = "C -14 734 -30 741 -44 750 C -62 762 -76 780 -84 804 C -92 828 -95 862 -96 900 C -97 936 -97 970 -97 1004";
const sleeve = `
  <path d="M 60 712 C 40 717 20 723 0 730 ${OUTER} L 60 1004 Z" fill="url(#navy)"/>
  <path d="M 60 1004 L 60 886 C 40 896 20 906 0 917 C -30 931 -64 946 -97 955 L -97 1004 Z" fill="#0b131d" fill-opacity="0.42"/>
  <path d="M -22 1004 C -30 978 -30 954 -20 934 C -16 956 -10 980 -2 1004 Z" fill="#060a10" fill-opacity="0.6"/>
  <path d="M 44 724 C 28 728 14 733 0 737 C -14 741 -28 747 -42 756 C -58 767 -70 784 -77 806 C -84 830 -87 862 -88 900 C -86 862 -80 832 -72 811 C -64 792 -52 778 -36 766 C -20 756 -8 750 4 746 C 18 740 32 732 44 724 Z" fill="url(#rim)"/>
  <path d="M -38 800 C -24 812 -10 818 10 820" fill="none" stroke="#101b27" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/>
  <path d="M -52 838 C -38 850 -24 856 -8 858" fill="none" stroke="#101b27" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>
  <path d="M 62 885 C 42 895 20 906 0 917 C -30 931 -64 946 -97 955" fill="none" stroke="#080d13" stroke-width="3"/>
  <path d="M 58 878 C 40 888 20 898 0 908 C -30 922 -64 937 -96 946" fill="none" stroke="#31455b" stroke-opacity="0.7" stroke-width="1.4" stroke-dasharray="5 4"/>
  <path d="M 60 712 C 40 717 20 723 0 730 ${OUTER}" fill="none" stroke="#05070a" stroke-width="6" stroke-linejoin="round"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BOX.w}" height="${BOX.h}" viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}">
  <defs>
    <linearGradient id="navy" gradientUnits="userSpaceOnUse" x1="-97" y1="0" x2="56" y2="0">
      <stop offset="0" stop-color="#0f1823"/><stop offset="0.16" stop-color="#172433"/>
      <stop offset="0.5" stop-color="#213145"/><stop offset="0.78" stop-color="#253649"/><stop offset="1" stop-color="#243446"/>
    </linearGradient>
    <linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="20" y1="735" x2="-80" y2="900">
      <stop offset="0" stop-color="#436891"/><stop offset="0.35" stop-color="#3b5d83"/>
      <stop offset="0.75" stop-color="#2c4763" stop-opacity="0.8"/><stop offset="1" stop-color="#233a52" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="feather" gradientUnits="userSpaceOnUse" x1="46" y1="0" x2="54" y2="0">
      <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/>
    </linearGradient>
    <mask id="in" maskUnits="userSpaceOnUse" x="-110" y="700" width="220" height="310"><rect x="-110" y="700" width="220" height="310" fill="url(#feather)"/></mask>
    <linearGradient id="foot" gradientUnits="userSpaceOnUse" x1="0" y1="951" x2="0" y2="1000">
      <stop offset="0" stop-color="#fff"/><stop offset="0.25" stop-color="#efefef"/><stop offset="0.5" stop-color="#bfbfbf"/>
      <stop offset="0.75" stop-color="#707070"/><stop offset="1" stop-color="#000"/>
    </linearGradient>
    <mask id="down" maskUnits="userSpaceOnUse" x="${BOX.x}" y="${BOX.y}" width="${BOX.w}" height="${BOX.h}"><rect x="${BOX.x}" y="${BOX.y}" width="${BOX.w}" height="${BOX.h}" fill="url(#foot)"/></mask>
    <g id="sleeve" mask="url(#in)">${sleeve}</g>
  </defs>
  <g mask="url(#down)">
    <use href="#sleeve"/>
    <use href="#sleeve" transform="translate(${FRAME_W} 1) scale(-1 1)"/>
  </g>
</svg>`;

async function main() {
  /* Drawn at 3× and reduced, then a breath of grain so it sits with the clip's own texture. */
  const big = await sharp(Buffer.from(svg), { density: 216 }).resize(BOX.w, BOX.h, { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer();
  let seed = 78;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < big.length; i += 4) {
    if (!big[i + 3]) continue;
    const n = rnd() * 2.2;
    for (let k = 0; k < 3; k++) big[i + k] = Math.max(0, Math.min(255, Math.round(big[i + k] + n)));
  }
  const img = sharp(big, { raw: { width: BOX.w, height: BOX.h, channels: 4 } });
  await img.clone().avif({ quality: 60, effort: 9, chromaSubsampling: "4:4:4" }).toFile(`${OUT}.avif`);
  await img.clone().webp({ quality: 74, alphaQuality: 90, effort: 6 }).toFile(`${OUT}.webp`);
  console.log(`[head-sleeves] ${BOX.w}×${BOX.h}: avif ${(statSync(`${OUT}.avif`).size / 1024).toFixed(1)} KB, webp ${(statSync(`${OUT}.webp`).size / 1024).toFixed(1)} KB`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
