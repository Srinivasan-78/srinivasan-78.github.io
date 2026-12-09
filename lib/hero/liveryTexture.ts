import { CanvasTexture, SRGBColorSpace } from "three";
import { liveryPaint, liverySides } from "@/lib/hero/liveryProjects";
import type { Project } from "@/lib/projects";

/* A project's livery for the 3D helmet (v14: each project its own).
   The side view from lib/hero/liveryProjects.ts, drawn on two canvases the cel shader
   projects onto the cheeks (celHelmet in celMaterial.ts):
   - left: the side view as drawn (seen from −X, the front is on the
     viewer's right, as in the SVG);
   - right: the paint mirrored, with the "78" and the glyph redrawn at the
     mirrored spot so they read the right way from +X (liverySides does it,
     since only the generator knows where its number sits).
   Plus the shader's paint options: base tone, visor tint, crown stripes.
   Used by scripts/render-helmets.ts; the site's own helmet keeps the brand
   livery (helmetModel.ts). */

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

export async function projectLivery(project: Pick<Project, "slug" | "livery">) {
  const sides = liverySides(project);
  const [left, right] = await Promise.all([svgImage(sides.left), svgImage(sides.right)]);
  return { livery: { left: texture(left), right: texture(right) }, paint: liveryPaint(project) };
}
