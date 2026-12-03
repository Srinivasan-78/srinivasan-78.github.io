import Btn from "@/components/ui/Btn";
import { helmetSvg } from "@/lib/livery";

/* Section 5 (§10): the choice. ON TRACK and OFF TRACK slide in from
   opposite sides (HomeMotion); behind them a side view of the head
   crossfades to the #78 helmet at the same angle as you scroll.

   PLACEHOLDER art: both side views are drawn in code. Part B replaces them
   with the two renders from scripts/render-helmets.ts (bare head and
   helmet, from the scan), same box, same crossfade. */
const BRAND = { slug: "s78", title: "The #78 helmet", livery: { seed: "s78-brand", palette: 0 } };

export default function Split() {
  return (
    <section className="split section" data-theme="light" data-split aria-labelledby="split-title">
      <h2 className="sr-only" id="split-title">
        Where to next
      </h2>
      <div className="split__art" aria-hidden="true" data-placeholder="side-renders">
        <svg className="split__head" viewBox="0 0 400 340" fill="none">
          <path
            d="M96 300c-6-34-30-52-30-104 0-84 56-150 140-150 76 0 128 52 132 118 2 10 16 30 20 44 2 8-6 10-18 12l2 22c0 8-6 12-14 12l-4 18c-4 16-18 24-40 24-12 0-22-2-30-4l6 40Z"
            fill="currentColor"
          />
        </svg>
        <div className="split__helmet" dangerouslySetInnerHTML={{ __html: helmetSvg(BRAND, "split", true) }} />
      </div>
      <div className="split__half split__half--on">
        <h3 className="split__title">
          <span className="split__display">On</span> <span>Track</span>
        </h3>
        <p className="split__body">Work and experience: Thomson Reuters, Granite River Labs, and the systems behind them.</p>
        <Btn href="/on-track/">Go on track</Btn>
      </div>
      <div className="split__half split__half--off">
        <h3 className="split__title">
          <span className="split__display">Off</span> <span>Track</span>
        </h3>
        <p className="split__body">Side projects, homelab, sim racing and the rest.</p>
        <Btn href="/off-track/">Go off track</Btn>
      </div>
    </section>
  );
}
