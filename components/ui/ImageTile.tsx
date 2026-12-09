import type { CSSProperties } from "react";
import type { SiteImage } from "@/lib/data/images";
import { diagramSvg } from "@/lib/diagram";
import { helmetSvg } from "@/lib/livery";
import HelmetArt, { hasHelmetRender } from "./HelmetArt";
import { projectBySlug } from "@/lib/projects";

/* One image from the set (§13), with its caption eyebrow ("Cairn, 2026").
   No photographs: a tile is a real screenshot, or a livery or diagram
   drawn in code and inlined, so its text is real markup in the site's own
   font. A screenshot that has not been captured yet shows a labelled
   TODO(srini) tile, never a stand-in picture.

   `scope` keeps SVG ids unique when the same image is on the page twice
   (carousel and track). */
export default function ImageTile({ image, scope }: { image: SiteImage; scope: string }) {
  const project = projectBySlug(image.slug);
  if (!project) return null;
  const ratio = { "--ar": `${image.width} / ${image.height}` } as CSSProperties;
  let art;
  if (image.source === "livery") {
    /* The project's livery on the 3D cel helmet (scripts/render-helmets.ts),
       as on the Livery Wall; the flat SVG only for a project not rendered yet. */
    art = hasHelmetRender(project.slug) ? (
      <div className="tile__art tile__art--render">
        <HelmetArt slug={project.slug} className="tile__render" alt={image.alt} />
      </div>
    ) : (
      <div
        className="tile__art"
        role="img"
        aria-label={image.alt}
        dangerouslySetInnerHTML={{ __html: helmetSvg(project, `${scope}-${image.id}`, true) }}
      />
    );
  } else if (image.source === "diagram") {
    art = (
      <div
        className="tile__art tile__art--diagram"
        dangerouslySetInnerHTML={{ __html: diagramSvg(project, 0, { columns: 3, idSuffix: `-${scope}` }) }}
      />
    );
  } else if (image.pending) {
    art = (
      <p className="tile__todo">
        TODO(srini): screenshot of {project.title} ({image.source}). Run <code>scripts/shoot-tools.ts</code> on the main PC.
      </p>
    );
  } else {
    const set = (ext: string) => (image.widths ?? []).map((w) => `${image.file}-${w}.${ext} ${w}w`).join(", ");
    const largest = Math.max(...(image.widths ?? [1280]));
    /* The rendered width, so the browser picks the right file: tiles are
       one height and as wide as their ratio. A 16:10 shot is ~86vw on a
       phone; on desktop ~58vw on the pinned track (min(58svh, 40rem) tall)
       and ~43vw in the carousel (min(46svh, 24rem) tall). */
    const share = image.width / image.height / 1.6;
    const vw = (n: number) => `${Math.round(n * share)}vw`;
    const sizes = `(max-width: 767px) ${vw(86)}, ${vw(scope === "track" ? 58 : 43)}`;
    art = (
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <img
          className="tile__img"
          src={`${image.file}-${largest}.webp`}
          srcSet={set("webp")}
          sizes={sizes}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          style={{
            backgroundImage: image.blur ? `url(${image.blur})` : undefined,
            objectPosition: `${image.focal[0] * 100}% ${image.focal[1] * 100}%`,
          }}
        />
      </picture>
    );
  }
  return (
    <figure className={`tile tile--${image.source}${image.pending ? " tile--pending" : ""}`} style={ratio}>
      <div className="tile__frame">{art}</div>
      <figcaption className="eyebrow tile__caption">
        {image.caption}, {image.year}
      </figcaption>
    </figure>
  );
}
