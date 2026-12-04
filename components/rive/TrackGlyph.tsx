/* SVG placeholder for tracks.riv (PROMPT.md §13): a circuit outline, the same
   160 × 120 artboard, selected by the same `round` input. The outlines are
   original drawings, not real circuits. Part B swaps this for the Rive
   canvas reading lib/rive.ts. Colour is currentColor. */

const OUTLINES = [
  "M28 84c-8-22 6-48 30-52l44-8c20-4 36 10 34 28-2 14-14 20-28 18l-18-2c-10-2-16 6-12 14 6 12-2 22-16 22H52c-12 0-20-8-24-20Z",
  "M24 60c0-20 16-34 36-34h20c10 0 14 10 24 10h14c12 0 20 10 18 22-2 10-12 14-22 14H98c-8 0-12 6-10 14 2 10-6 16-16 16H56c-18 0-32-18-32-42Z",
  "M30 40c4-12 18-18 30-14l56 18c14 4 22 18 16 30-4 10-16 14-26 10l-14-6c-8-4-16 2-16 10 0 12-10 18-22 14l-12-4C26 92 22 64 30 40Z",
] as const;

export const TRACK_OUTLINE_COUNT = OUTLINES.length;

export default function TrackGlyph({ round = 0, className }: { round?: number; className?: string }) {
  const d = OUTLINES[((round % OUTLINES.length) + OUTLINES.length) % OUTLINES.length];
  return (
    <svg className={className} viewBox="0 0 160 120" fill="none" aria-hidden="true" data-rive="tracks/outline" data-round={round}>
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
