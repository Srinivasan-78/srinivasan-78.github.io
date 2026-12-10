import { ARTS } from "./liveryArt";
import { paintLivery } from "./liveryPaint";

/* RUNTIME API: paint the 3D helmet in a project's livery.

   Import this file from a lazy client chunk only (it must never reach the
   home page's first load). It imports nothing from lib/projects.ts.

     import { celHelmet, celOutline, outlineUniform } from "@/lib/hero/celMaterial";
     import { projectLivery } from "@/lib/hero/liveryTexture";
     import { loadModel } from "@/lib/hero/helmetModel";

     const model = await loadModel();                 // cached: one GLB fetch per page
     const own = await projectLivery("repo2graph");   // any slug in lib/projects.ts
     const paint = celHelmet(own.livery, own.paint);  // ONE material for both meshes (shell, visor)
     const ink = celOutline();                        // the ink hull: the same model drawn again
     // per frame, before rendering: outlineUniform.value = line width in view units
     // (INK.ofFrameHeight × 2 × the helmet's world height is a good line)
     // on unmount:
     paint.dispose(); ink.dispose(); own.dispose();

   (loadModel, not loadHelmet: that one also fetches the home livery.)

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
   still and the live helmet line up.

   The art is lib/hero/liveryArt.ts (one entry per slug; a slug with none
   throws, so a new project needs one), painted by lib/hero/liveryKit.ts. */

/** Pixels per degree on a project's charts: 2048 px round the helmet. */
const DETAIL = 2048 / 360;

/** Everything needed to paint the 3D helmet for one project (see the top of
    this file). Takes the slug. */
export async function projectLivery(slug: string, detail = DETAIL) {
  const art = ARTS[slug];
  if (!art) throw new Error(`no livery for ${slug}: add one to lib/hero/liveryArt.ts`);
  const livery = await paintLivery(art, detail);
  return {
    livery,
    paint: livery.paint,
    dispose() {
      livery.wall.dispose();
      livery.cap.dispose();
    },
  };
}
