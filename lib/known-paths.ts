import { NAV_ITEMS } from "@/lib/nav";
import { PROJECTS } from "@/lib/projects";

/* Every address the site answers, for the 404's "did you mean" note
   (components/pages/DidYouMean.tsx). Computed on the server at build time
   and handed to the client as plain strings, so the project data never
   reaches the 404's JavaScript.

   A route is [path, where it lands]. The old paths are the redirect stubs
   (app/<old>/page.tsx, rule 7 and the v14 renames): a typo of an old path
   suggests the page it now lands on, never the stub. */
const PAGES = ["/pit-wall/", "/privacy/", "/terms/"];

const MOVED: [string, string][] = [
  ["/on-track/", "/work/"],
  ["/off-track/", "/garage/"],
  ["/calendar/", "/season/"],
  ["/partners/", "/crew/"],
  ["/projects/", "/garage/"],
  ["/hobby/", "/garage/#hobbies"],
  ["/certifications/", "/work/#certifications"],
  ["/contact/", "/#contact"],
];

export type KnownPaths = { routes: [string, string][]; slugs: string[] };

export function knownPaths(): KnownPaths {
  const live = [...NAV_ITEMS.map((n) => n.href), ...PAGES].filter((p) => p !== "/");
  return {
    routes: [...live.map((p): [string, string] => [p, p]), ...MOVED],
    slugs: PROJECTS.map((p) => p.slug),
  };
}
