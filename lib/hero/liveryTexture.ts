import { CanvasTexture, SRGBColorSpace } from "three";
import { liveryPaint, liverySides } from "@/lib/hero/liveryProjects";

/* RUNTIME API: paint the 3D helmet in a project's livery.

   Import this file from a lazy client chunk only (it must never reach the
   home page's first load). It imports nothing from lib/projects.ts.

     import { celHelmet, celOutline, outlineUniform } from "@/lib/hero/celMaterial";
     import { projectLivery } from "@/lib/hero/liveryTexture";
     import { loadHelmet } from "@/lib/hero/helmetModel";

     const { model } = await loadHelmet();            // cached: one GLB fetch per page
     const own = await projectLivery("repo2graph");   // any slug in lib/projects.ts
     const paint = celHelmet(own.livery, own.paint);  // ONE material for both meshes (shell, visor)
     const ink = celOutline();                        // the ink hull: the same model drawn again
     // per frame, before rendering: outlineUniform.value = line width in view units
     // (INK.ofFrameHeight × 2 × the helmet's world height is a good line)
     // on unmount:
     paint.dispose(); ink.dispose(); own.dispose();

   What you get back ({ livery, paint, dispose }) is opaque: pass livery and
   paint straight to celHelmet. The whole shell is painted (both cheeks,
   crown, chin and rear), so the helmet can turn all the way round, and
   lettering reads the right way on every side. No lights are needed for
   the paint: the cel shading is in the shader. Painting takes one or two
   frames on the main thread (two canvases), so call it on hover intent or
   idle, not inside a pointermove handler. It needs the DOM (a 2D canvas).

   Turning: the model is 1 unit tall, origin at the chin bottom, the visor
   facing +Z. rotation.y = 1.4 rad is the pose of the still renders
   (public/img/helmets/render/<slug>), so start the turn there and the
   still and the live helmet line up. */

const svgImage = async (svg: string) => {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
};

function texture(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 870;
  /* CPU-backed, as in helmetModel.ts: three uploads it with texImage2D. */
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("project livery: no 2D context");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Everything needed to paint the 3D helmet for one project (see the top of
    this file). Takes the slug. */
export async function projectLivery(slug: string) {
  const project = { slug, livery: { seed: slug, palette: 0 } };
  const sides = liverySides(project);
  const [left, right] = await Promise.all([svgImage(sides.left), svgImage(sides.right)]);
  const livery = { left: texture(left), right: texture(right) };
  return {
    livery,
    paint: liveryPaint(project),
    dispose() {
      livery.left.dispose();
      livery.right.dispose();
    },
  };
}
