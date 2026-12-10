import ImageTile from "@/components/ui/ImageTile";
import Marquee from "@/components/ui/Marquee";
import Signature from "@/components/ui/Signature";
import { imagesFor } from "@/lib/data/images";

/* Section 2 (§10): the name marquee, the signature drawn as you scroll,
   and the carousel of the image set. On the 3D path the head travels from
   the hero into #head-slot here (HeadRig blends between the two boxes);
   on the 2D path the slot stays empty and the head scrolls away with the
   hero. No section background: the canvas shows through. */
export default function Swagger() {
  const images = imagesFor("carousel");
  return (
    <section className="swagger" data-theme="dark" aria-labelledby="swagger-title">
      <h2 className="sr-only" id="swagger-title">
        Signature and recent work
      </h2>
      <Marquee items={["Srinivasan"]} label="name strip" size="display" decorative />
      <div className="swagger__body">
        <div className="swagger__sig">
          <Signature draw />
        </div>
        <div className="swagger__slot" id="head-slot" aria-hidden="true" />
      </div>
      {/* A native swipe row with scroll-snap. On the 3D path HomeMotion
          scrubs it with the page scroll and bends it with scroll velocity. */}
      <div className="carousel" data-carousel>
        <ul className="carousel__track" tabIndex={0} aria-label="Work samples">
          {images.map((image) => (
            <li key={image.id} className="carousel__item">
              <ImageTile image={image} scope="carousel" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
