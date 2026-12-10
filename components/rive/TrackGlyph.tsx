/* SVG stand-in for tracks.riv (PROMPT.md §13, v14 owner decisions): a real
   circuit outline selected by the same `round` input. The outlines are
   from bacinger/f1-circuits (MIT, see CREDITS.md), drawn by
   scripts/circuits.ts into the sprite public/img/tracks.svg, symbols t0 to
   t{TRACK_OUTLINE_COUNT - 1} in the order of data/circuits.json. The
   sprite keeps the outlines out of every JS bundle (Hero, a client
   component, renders this too): the markup is one <use>.

   Colour is currentColor; stroke width (in the 100-unit box) is
   --track-w; the draw-on dash is inherited through the <use>. When the
   .riv exists, Part B swaps this for the Rive canvas reading lib/rive.ts,
   with the artboard's `round` input in the same order. */

/** The number of symbols in public/img/tracks.svg (data/circuits.json). */
export const TRACK_OUTLINE_COUNT = 12;

export default function TrackGlyph({ round = 0, className }: { round?: number; className?: string }) {
  const i = ((round % TRACK_OUTLINE_COUNT) + TRACK_OUTLINE_COUNT) % TRACK_OUTLINE_COUNT;
  return (
    <svg
      className={className ? `track-glyph ${className}` : "track-glyph"}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      data-rive="tracks/outline"
      data-round={i}
    >
      <use href={`/img/tracks.svg#t${i}`} />
    </svg>
  );
}
