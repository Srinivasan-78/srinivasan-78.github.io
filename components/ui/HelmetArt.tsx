import type { CSSProperties } from "react";
import { HELMET_RENDERS } from "@/lib/data/helmetRenders";

/* A project's helmet: the cel-shaded #78 helmet in the project's livery,
   rendered by scripts/render-helmets.ts (800×680, AVIF with a WebP
   fallback), or the flat side-view SVG livery (lib/livery.ts, 400×340) for
   a project that has no render yet. The class, alt text and style go on
   the <img>, so the existing CSS still applies; the <picture> is
   display: contents and takes no part in layout. */
export const hasHelmetRender = (slug: string) => HELMET_RENDERS.has(slug);

export default function HelmetArt({
  slug,
  className,
  alt = "",
  lazy = true,
  style,
}: {
  slug: string;
  className: string;
  alt?: string;
  lazy?: boolean;
  style?: CSSProperties;
}) {
  const loading = lazy ? "lazy" : undefined;
  if (!hasHelmetRender(slug)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static export; a code-drawn SVG
      <img className={className} src={`/img/helmets/${slug}.svg`} alt={alt} width={400} height={340} loading={loading} draggable={false} decoding="async" style={style} />
    );
  }
  const stem = `/img/helmets/render/${slug}`;
  return (
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={`${stem}.avif`} />
      <img className={className} src={`${stem}.webp`} alt={alt} width={800} height={680} loading={loading} draggable={false} decoding="async" style={style} />
    </picture>
  );
}
