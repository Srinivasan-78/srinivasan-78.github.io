import type { CSSProperties } from "react";
import type { SiteImage } from "@/lib/data/images";
import { diagramSvg } from "@/lib/diagram";
import HelmetSpin from "@/components/helmet/HelmetSpin";
import { helmetInfo } from "@/components/helmet/info";
import HelmetArt, { hasHelmetRender } from "./HelmetArt";
import { projectBySlug } from "@/lib/projects";
import { wallProjects } from "@/lib/wall";

/* One image from the set (§13), with its caption eyebrow ("Cairn, 2026").
   A tile is a real screenshot, a livery or diagram drawn in code and
   inlined (so its text is real markup in the site's own font), or one of
   Srinivasan's own photographs (v14, track only). A screenshot that has
   not been captured yet shows a labelled TODO(srini) tile, never a
   stand-in picture.

   `scope` keeps SVG ids unique when the same image is on the page twice
   (carousel and track). */

/** The responsive <picture> of a processed raster (screenshot or photo). */
function Raster({ image, scope, className }: { image: SiteImage; scope: string; className: string }) {
  const set = (ext: string) => (image.widths ?? []).map((w) => `${image.file}-${w}.${ext} ${w}w`).join(", ");
  const largest = Math.max(...(image.widths ?? [1280]));
  /* The rendered width, so the browser picks the right file: tiles are
     one height and as wide as their ratio. A 16:10 shot is ~86vw on a
     phone; on desktop ~58vw on the pinned track (min(58svh, 40rem) tall)
     and ~43vw in the carousel (min(46svh, 24rem) tall). A photo is drawn
     12% wider than its frame, for the parallax. */
  const share = (image.width / image.height / 1.6) * (image.kind === "photo" ? 1.12 : 1);
  const vw = (n: number) => `${Math.round(n * share)}vw`;
  const sizes = `(max-width: 767px) ${vw(86)}, ${vw(scope === "track" ? 58 : 43)}`;
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        className={className}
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

export default function ImageTile({ image, scope }: { image: SiteImage; scope: string }) {
  const ratio = { "--ar": `${image.width} / ${image.height}` } as CSSProperties;
  if (image.kind === "photo") {
    /* Greyscale at rest, full colour near the middle of the screen: a
       neutral layer over the photo with mix-blend-mode: saturation takes
       the colour out, and only its opacity changes (CSS scroll timeline
       on the resting strip, lib/shell/trackPhotos.ts on the pinned one).
       The photo layer is drawn wider than the frame and slides inside it. */
    return (
      <figure className="tile tile--photo" style={ratio} data-photo>
        <div className="tile__frame">
          <div className="tile__photo">
            <Raster image={image} scope={scope} className="tile__img" />
          </div>
          <span className="tile__mono" aria-hidden="true" />
        </div>
        <figcaption className="eyebrow tile__caption">
          {[image.caption, image.year].filter(Boolean).join(", ")}
        </figcaption>
      </figure>
    );
  }
  const project = projectBySlug(image.slug);
  if (!project) return null;
  let art;
  if (image.source === "livery") {
    /* The project's livery on the 3D cel helmet (scripts/render-helmets.ts),
       as on the Livery Wall, and like there it turns in 3D under
       a mouse (components/helmet); the project's own flat livery SVG (written by
       scripts/assets.ts) only for a project not rendered yet. */
    art = hasHelmetRender(project.slug) ? (
      <div className="tile__art tile__art--render">
        <HelmetSpin info={helmetInfo(wallProjects([project], { featureFirst: false })[0])} kind="tile" className="tile__spin">
          <HelmetArt slug={project.slug} className="tile__render" alt={image.alt} />
        </HelmetSpin>
      </div>
    ) : (
      <div className="tile__art">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized SVG */}
        <img src={`/img/helmets/${project.slug}.svg`} alt={image.alt} width={400} height={340} loading="lazy" decoding="async" />
      </div>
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
    art = <Raster image={image} scope={scope} className="tile__img" />;
  }
  return (
    <figure className={`tile tile--${image.source}${image.pending ? " tile--pending" : ""}`} style={ratio}>
      <div className="tile__frame">{art}</div>
      <figcaption className="eyebrow tile__caption">
        {[image.caption, image.year].filter(Boolean).join(", ")}
      </figcaption>
    </figure>
  );
}
