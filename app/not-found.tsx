import Link from "next/link";
import Btn from "@/components/ui/Btn";
import DidYouMean from "@/components/pages/DidYouMean";
import { knownPaths } from "@/lib/known-paths";
import { pageMetadata } from "@/lib/seo";

/* 404 (PROMPT.md §11). `path: null`: this page answers every wrong address,
   so it has no canonical URL (see lib/seo.ts).

   The gravel-trap moment is an SVG placeholder for a Rive file: the S78 car
   runs wide once, then settles. Under reduced motion it is simply parked
   in the gravel. The car is an original drawing, not any real one. */
export const metadata = pageMetadata({
  title: "Track limits exceeded",
  description: "This page ran wide into the gravel. Rejoin the track from the home page.",
  path: null,
  noindex: true,
});

const GRAVEL = Array.from({ length: 44 }, (_, i) => ({
  x: 260 + ((i * 53) % 320),
  y: 24 + ((i * 37) % 132),
  r: 1.5 + (i % 3),
}));

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="page lost band section" data-theme="dark">
      <svg className="lost__scene" viewBox="0 0 600 180" fill="none" aria-hidden="true" data-placeholder="gravel">
        {/* The kerb on the corner's exit, and the two tyre lines the car
            left as it ran wide across the gravel. */}
        <path className="lost__kerb lost__kerb--base" d="M0 156h230c44 0 66-33 66-76V0" />
        <path className="lost__kerb" d="M0 156h230c44 0 66-33 66-76V0" />
        <path className="lost__skid" d="M300 124c34-4 62-12 92-22M302 140c34-6 64-14 94-26" />
        <path d="M0 150h230c40 0 60-30 60-70V0" stroke="currentColor" strokeWidth="1.5" />
        <path d="M0 110h200c24 0 40-18 40-44V0" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 10" />
        {GRAVEL.map((g, i) => (
          <circle key={i} cx={g.x} cy={g.y} r={g.r} fill="currentColor" opacity="0.28" />
        ))}
        <g className="lost__car">
          <rect x="398" y="78" width="74" height="24" rx="10" fill="currentColor" />
          <rect x="388" y="70" width="10" height="40" rx="2" fill="currentColor" />
          <rect x="472" y="66" width="8" height="48" rx="2" fill="currentColor" />
          <rect x="408" y="66" width="18" height="8" rx="2" fill="currentColor" opacity="0.6" />
          <rect x="408" y="106" width="18" height="8" rx="2" fill="currentColor" opacity="0.6" />
          <rect x="446" y="66" width="18" height="8" rx="2" fill="currentColor" opacity="0.6" />
          <rect x="446" y="106" width="18" height="8" rx="2" fill="currentColor" opacity="0.6" />
        </g>
      </svg>
      <h1 className="lost__title" data-reveal>
        Track limits exceeded.
      </h1>
      <p className="lede">This page ran wide into the gravel.</p>
      {/* A close match for the typed address, if there is one. */}
      <DidYouMean known={knownPaths()} />
      <div className="lost__actions">
        <Btn href="/" variant="primary">
          Rejoin the track
        </Btn>
        {/* The two links wrap as one row, never one under the button. */}
        <span className="lost__links">
          <Link className="link" href="/work/">
            Work
          </Link>
          <Link className="link" href="/garage/">
            Garage
          </Link>
        </span>
      </div>
    </main>
  );
}
