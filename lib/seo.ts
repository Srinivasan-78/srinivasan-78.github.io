import type { Metadata } from "next";
import { SITE_URL } from "@/lib/nav";
import { HELMET_RENDERS } from "@/lib/data/helmetRenders";
import { PROJECTS } from "@/lib/projects";

export const SITE_NAME = "Srinivasan Vijayaraghavan";
export const SITE_ROLE = "Site Reliability & AI Engineer";

const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}, ${SITE_ROLE}`,
};

/* Per-page social cards from scripts/render-helmets.ts (the #78 helmet and
   the page title), keyed by canonical path. Each project page has its own,
   the helmet in that project's livery (a new project needs the script run
   once). Other pages use /og.png. */
const OG_PAGES: Record<string, string> = {
  "/on-track/": "/img/og/on-track.png",
  "/off-track/": "/img/og/off-track.png",
  "/calendar/": "/img/og/calendar.png",
  "/partners/": "/img/og/partners.png",
  "/pit-wall/": "/img/og/pit-wall.png",
  /* Only projects that have been rendered, so a new project never points at a missing card. */
  ...Object.fromEntries(
    PROJECTS.filter((p) => HELMET_RENDERS.has(p.slug)).map((p) => [`/projects/${p.slug}/`, `/img/og/projects/${p.slug}.png`]),
  ),
};

/* Next replaces the parent `openGraph` object wholesale rather than merging
   into it, so a page that declares its own title and url silently drops the
   layout's image and siteName. Every page therefore builds its metadata
   through here, and the social card can never go missing.

   Canonical URLs are on the apex host (Checkpoint 0, Q3) and end with a
   slash, matching `trailingSlash: true`. */
export function pageMetadata({
  title,
  description,
  path,
  noindex,
}: {
  title: string;
  description: string;
  /* Root-relative with a leading slash; "" for the home page; null for a
     page that is not a URL anyone should be sent to (the 404 answers every
     wrong address, so it has no canonical and no og:url). */
  path: string | null;
  noindex?: boolean;
}): Metadata {
  const fullTitle = `${title} · ${SITE_NAME}`;
  const canonical = path === null ? null : path === "" ? "/" : path.endsWith("/") ? path : `${path}/`;
  const card = canonical && !noindex && OG_PAGES[canonical];
  const image = card ? { ...OG_IMAGE, url: card, alt: `${title}: ${SITE_NAME}, ${SITE_ROLE}` } : OG_IMAGE;

  return {
    title: fullTitle,
    description,
    alternates: { canonical },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      ...(canonical === null ? {} : { url: canonical }),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.url],
    },
  };
}

export { SITE_URL };
