import Btn from "@/components/ui/Btn";
import { HEAD_FRAMES } from "@/lib/hero/headFrames";
import { SLEEVES } from "@/lib/hero/helmetFit";

/* Section 5 (§10): the choice. The day job and the garage slide in from
   opposite sides (HomeMotion); behind them the hold frame of his head
   crossfades to the cel-shaded #78 helmet fitted over it once the art
   reaches the middle of the screen (a timed crossfade, HomeMotion).
   The helmet image is pre-rendered by scripts/render-helmets.ts over the
   same hold frame, so this works identically on both paths. As in the
   hero, his suit runs off an edge, here the line under the art, and the
   rest of his shoulders is the same sleeves image over both. */

export default function Split() {
  return (
    <section className="split section" data-theme="dark" data-split aria-labelledby="split-title">
      <h2 className="sr-only" id="split-title">
        Where to next
      </h2>
      <div className="split__art" aria-hidden="true">
        <picture className="split__head">
          <source type="image/avif" srcSet={`${HEAD_FRAMES.desktop.hold}.avif`} />
          <img
            src={`${HEAD_FRAMES.desktop.hold}.webp`}
            width={HEAD_FRAMES.desktop.width}
            height={HEAD_FRAMES.desktop.height}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </picture>
        <picture className="split__helmet">
          <source type="image/avif" srcSet="/img/head/helmet-over.avif" />
          <img
            src="/img/head/helmet-over.webp"
            width={HEAD_FRAMES.desktop.width}
            height={HEAD_FRAMES.desktop.height}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </picture>
        <picture className="split__sleeves">
          <source type="image/avif" srcSet={`${SLEEVES.src}.avif`} />
          <img src={`${SLEEVES.src}.webp`} width={SLEEVES.w} height={SLEEVES.h} alt="" loading="lazy" decoding="async" />
        </picture>
      </div>
      <div className="split__half split__half--on">
        <h3 className="split__title">
          The day job
        </h3>
        <p className="split__body">Work and experience: Thomson Reuters, Granite River Labs, and the systems behind them.</p>
        <Btn href="/work/">See the work</Btn>
      </div>
      <div className="split__half split__half--off">
        <h3 className="split__title">
          The garage
        </h3>
        <p className="split__body">Side projects, homelab, sim racing and the rest.</p>
        <Btn href="/garage/">Open the garage</Btn>
      </div>
    </section>
  );
}
