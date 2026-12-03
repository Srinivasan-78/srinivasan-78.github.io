import { Fragment } from "react";
import ImageTile from "@/components/ui/ImageTile";
import Signature from "@/components/ui/Signature";
import { imagesFor } from "@/lib/data/images";
import { HOME_COPY } from "@/lib/data/profile";
import { RECOMMENDATION } from "@/lib/data/recommendation";

/* Section 4 (§10): the horizontal track. Tool screenshots, liveries and
   diagrams, with pull quotes and the signature between them.

   Pull quotes come only from the recommendation excerpt and from lines
   already in HOME_COPY; nothing new is written.

   Resting state (no JavaScript, reduced motion): a native horizontal
   scroller with scroll-snap. HomeMotion turns it into a sticky strip that
   travels with the page scroll, and moves --p from 0 to 1 so the
   background runs graphite → off-white. */
const QUOTES = [
  { text: RECOMMENDATION.excerpt, by: RECOMMENDATION.attribution.split(" · ")[0] },
  { text: HOME_COPY.headline, by: null },
  { text: HOME_COPY.reliability.body, by: null },
];

export default function Track() {
  const images = imagesFor("track");
  return (
    <section className="track" data-theme="dark" data-track aria-labelledby="track-title">
      <div className="track__sticky">
        <h2 className="sr-only" id="track-title">
          Things I have built, and words about the work
        </h2>
        <ul className="track__strip" tabIndex={0} aria-labelledby="track-title">
          {images.map((image, i) => (
            <Fragment key={image.id}>
              <li className="track__item">
                <ImageTile image={image} scope="track" />
              </li>
              {i % 2 === 1 && QUOTES[(i - 1) / 2] ? (
                <li className="track__item track__item--quote">
                  <figure className="pull">
                    <blockquote className="pull__text">“{QUOTES[(i - 1) / 2].text}”</blockquote>
                    {QUOTES[(i - 1) / 2].by ? <figcaption className="eyebrow">{QUOTES[(i - 1) / 2].by}</figcaption> : null}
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
      </div>
    </section>
  );
}
