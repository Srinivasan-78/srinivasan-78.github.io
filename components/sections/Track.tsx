import { Fragment, type ReactNode } from "react";
import ImageTile from "@/components/ui/ImageTile";
import Signature from "@/components/ui/Signature";
import TrackPhotos from "@/components/sections/TrackPhotos";
import { imagesFor } from "@/lib/data/images";
import { HOME_COPY } from "@/lib/data/profile";
import { RECOMMENDATION } from "@/lib/data/recommendation";

/* Section 4 (§10): the horizontal track. Tool screenshots, liveries and
   diagrams, with pull quotes and the signature between them, and
   Srinivasan's own photographs spread evenly through it once he adds any
   (v14; scripts/prep-images.ts explains how). With no photos the strip is
   exactly the work set.

   Pull quotes come only from the recommendation excerpt and from lines
   already in HOME_COPY; nothing new is written.

   Resting state (no JavaScript, reduced motion): a native horizontal
   scroller with scroll-snap. HomeMotion turns it into a sticky strip that
   travels with the page scroll.

   The rail under the strip is a timing screen's lap bar: it fills with the
   strip's progress (a CSS scroll timeline, no script) and lights each
   sector label as it is reached. Hidden where scroll timelines are not
   supported; it is decoration, so screen readers skip it. */
const QUOTES = [
  { text: RECOMMENDATION.excerpt, by: RECOMMENDATION.attribution.split(" · ")[0] },
  { text: HOME_COPY.headline, by: null },
  { text: HOME_COPY.reliability.body, by: null },
];
const SECTORS = ["S1", "S2", "S3"];

export default function Track() {
  const images = imagesFor("track");
  const work = images.filter((image) => image.kind !== "photo");
  const photos = images.filter((image) => image.kind === "photo");
  /* Photo j follows work tile floor(j·m/n), so photos never sit side by
     side while there are no more of them than work tiles; any extra run on
     at the end of the strip in manifest order. */
  const after = new Map<number, ReactNode[]>();
  photos.forEach((photo, j) => {
    const slot = photos.length <= work.length ? Math.floor((j * work.length) / photos.length) : Math.min(j, work.length - 1);
    after.set(slot, [
      ...(after.get(slot) ?? []),
      <li key={photo.id} className="track__item track__item--photo">
        <ImageTile image={photo} scope="track" />
      </li>,
    ]);
  });
  return (
    <section className="track" data-theme="dark" data-track aria-labelledby="track-title">
      <div className="track__sticky">
        <h2 className="sr-only" id="track-title">
          Things I have built, and words about the work
        </h2>
        <ul className="track__strip" tabIndex={0} aria-labelledby="track-title">
          {work.map((image, i) => (
            <Fragment key={image.id}>
              <li className="track__item">
                <ImageTile image={image} scope="track" />
              </li>
              {after.get(i)}
              {i % 2 === 1 && QUOTES[(i - 1) / 2] ? (
                <li className="track__item track__item--quote">
                  <figure className="pull">
                    {/* Only someone else's words take quotation marks; his own lines
                        are statements, so they don't read as a testimonial. */}
                    {QUOTES[(i - 1) / 2].by ? (
                      <blockquote className="pull__text">“{QUOTES[(i - 1) / 2].text}”</blockquote>
                    ) : (
                      <p className="pull__text">{QUOTES[(i - 1) / 2].text}</p>
                    )}
                    {QUOTES[(i - 1) / 2].by ? <figcaption className="meta">{QUOTES[(i - 1) / 2].by}</figcaption> : null}
                  </figure>
                </li>
              ) : null}
              {i === 3 ? (
                <li className="track__item track__item--sig">
                  <Signature />
                </li>
              ) : null}
            </Fragment>
          ))}
        </ul>
        <div className="track__rail" aria-hidden="true">
          <span className="track__fill" />
          {SECTORS.map((s) => (
            <span key={s} className="track__sector">
              {s}
            </span>
          ))}
        </div>
      </div>
      {photos.length ? <TrackPhotos /> : null}
    </section>
  );
}
