import type { MetadataRoute } from "next";
import { PROJECTS } from "@/lib/projects";

export const dynamic = "force-static";

const BASE = "https://srinidevops.com";

/* Generated at build time so routes can never drift from the app
   directory the way the hand-maintained sitemap.xml did. */
export default function sitemap(): MetadataRoute.Sitemap {
  /* The redirect stubs (/projects, /certifications, /hobby, /contact) and
     /thank-you are noindex and stay out (§6). */
  const routes: [string, number][] = [
    ["", 1.0],
    ["/on-track", 0.9],
    ["/off-track", 0.9],
    ["/calendar", 0.6],
    ["/partners", 0.6],
    ...PROJECTS.map((p) => [`/projects/${p.slug}`, 0.6] as [string, number]),
    ["/pit-wall", 0.3],
    ["/privacy", 0.3],
    ["/terms", 0.3],
  ];

  return routes.map(([path, priority]) => ({
    url: `${BASE}${path}/`,
    lastModified: new Date(),
    priority,
  }));
}
