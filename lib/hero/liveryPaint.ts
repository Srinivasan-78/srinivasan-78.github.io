import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { HelmetLivery } from "./celMaterial";
import { type Art, fontsReady, paintCharts } from "./liveryKit";

/* A livery's art (liveryKit.ts) as the two textures celHelmet samples. */
export async function paintLivery(art: Art, detail: number): Promise<HelmetLivery> {
  await fontsReady();
  const charts = paintCharts(art, detail);
  const texture = (c: HTMLCanvasElement) => {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  return { wall: texture(charts.wall), cap: texture(charts.cap), paint: art.paint };
}
