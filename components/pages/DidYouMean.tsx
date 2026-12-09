"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { KnownPaths } from "@/lib/known-paths";
import "./did-you-mean.css";

/* The 404's stewards' note (PROMPT.md §11): GitHub Pages serves the same
   404.html for every unknown address, so the guess is made here, from the
   address bar, against the build's list of real paths (lib/known-paths.ts).
   No close match, no note: the page keeps its three routes back.

   Matching works on normalised segments (lower case, no .html or index,
   underscores and spaces as hyphens), with an edit distance that counts a
   swapped pair of letters as one slip. A segment may slip by 1 up to four
   letters, 2 up to eight, 3 beyond. Old project addresses (/project/x,
   /off-track/x, a bare /x, a cut-short slug) land on /projects/<slug>/. */

const segs = (p: string) => {
  let s = p;
  try {
    s = decodeURIComponent(p);
  } catch {}
  return s
    .toLowerCase()
    .replace(/(\/index)?\.html?$/, "")
    .replace(/[_\s]+/g, "-")
    .split("/")
    .filter(Boolean);
};

/* Optimal string alignment distance (Levenshtein plus transpositions). */
function slips(a: string, b: string): number {
  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = i
        ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
        : j;
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const room = (n: number) => (n <= 4 ? 1 : n <= 8 ? 2 : 3);

/* Distance from a typed segment to a real one, or Infinity past the slack.
   A cut-short project slug ("self-healing") counts as one slip, and a
   plural is read as its singular (/hobbies/ for /hobby/). */
function near(typed: string, real: string, prefix = false): number {
  if (prefix && typed.length >= 5 && real.startsWith(typed)) return 1;
  const n = Math.min(slips(typed, real), slips(typed.replace(/s$/, ""), real));
  return n <= room(real.length) ? n : Infinity;
}

function best<T>(items: T[], score: (t: T) => number): T | undefined {
  let pick: T | undefined;
  let low = Infinity;
  for (const t of items) {
    const s = score(t);
    if (s < low) [pick, low] = [t, s];
  }
  return pick;
}

export function suggest(pathname: string, { routes, slugs }: KnownPaths): string | undefined {
  const u = segs(pathname);
  if (!u.length || u.length > 3) return;
  const sum = (r: string[]) => (r.length === u.length ? r.reduce((t, s, i) => t + near(u[i], s), 0) : Infinity);
  const route = best(routes, ([p]) => sum(segs(p)));
  const slug = u.length <= 2 ? best(slugs, (s) => near(u[u.length - 1], s, true)) : undefined;
  /* /projects/<typo>: the project wins over the section it sits under. */
  if (slug && (u.length === 2 || !route)) return `/projects/${slug}/`;
  if (route) return route[1];
  /* Deeper under a real section (/garage/nothing/): that section. */
  if (u.length > 1) return best(routes, ([p]) => (segs(p).length === 1 ? near(u[0], segs(p)[0]) : Infinity))?.[1];
}

const still = () => () => {};

export default function DidYouMean({ known }: { known: KnownPaths }) {
  /* The address bar exists only in the browser: the static HTML renders
     nothing and hydration fills the note in. */
  const typed = useSyncExternalStore(still, () => location.pathname, () => "");
  const to = typed ? suggest(typed, known) : undefined;
  if (!to) return null;
  return (
    <p className="lost__note">
      Stewards’ note: <span className="lost__path">{typed.length > 48 ? `${typed.slice(0, 47)}…` : typed}</span> is not on
      the circuit. Did you mean{" "}
      <Link className="link link--inline" href={to}>
        {to}
      </Link>
      ?
    </p>
  );
}
