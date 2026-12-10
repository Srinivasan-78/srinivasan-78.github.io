/* The visor dive's layers on the 2D path (PROMPT.md §12), behind the
   display: lib/hero/visorPort.ts moves them, dive.css places them. The
   stills are rendered from the 3D path's own shaders by
   scripts/render-dive.ts, so a phone goes through the same visor. Lazy, and
   never requested on the 3D path, where this is not displayed. */

const DIR = "/img/dive";

function Still({ name, w, h, className }: { name: string; w: number; h: number; className?: string }) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${DIR}/${name}.avif`} />
      <img src={`${DIR}/${name}.webp`} width={w} height={h} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

/** The view from inside: a tall still for phones, a wide one otherwise. */
function View({ name, className }: { name: "view" | "rush"; className: string }) {
  return (
    <picture className={className}>
      <source media="(min-aspect-ratio: 1/1)" type="image/avif" srcSet={`${DIR}/${name}-wide.avif`} />
      <source media="(min-aspect-ratio: 1/1)" srcSet={`${DIR}/${name}-wide.webp`} />
      <source type="image/avif" srcSet={`${DIR}/${name}-tall.avif`} />
      <img src={`${DIR}/${name}-tall.webp`} width={720} height={1558} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

export default function DivePort() {
  return (
    <div className="port" aria-hidden="true">
      <div className="port__view">
        <View name="view" className="port__calm" />
        <View name="rush" className="port__rush" />
      </div>
      <Still name="pad" w={1400} h={560} className="port__ring port__pad" />
      <Still name="seal" w={1400} h={560} className="port__ring port__seal" />
      {["t", "b", "l", "r"].map((side) => (
        <span key={side} className={`port__bar port__bar--${side}`} />
      ))}
      <div className="port__helmet">
        <div className="port__glass">
          <Still name="glass" w={900} h={393} />
          <div className="port__lamps">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} style={{ left: `${44.94 + i * 2.5}%` }} />
            ))}
          </div>
        </div>
        <Still name="front" w={900} h={1106} className="port__shell port__dark" />
        {["lit", "key"].map((window) => (
          <div key={window} className={`port__window port__${window}`}>
            <div>
              <Still name="front" w={900} h={1106} />
            </div>
          </div>
        ))}
      </div>
      <div className="port__fog" />
    </div>
  );
}
