import type { Metadata } from "next";
import { SITE_URL } from "@/lib/nav";

export const SITE_NAME = "Srinivasan Vijayaraghavan";
export const SITE_ROLE = "Site Reliability & AI Engineer";

const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}, ${SITE_ROLE}`,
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
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

export { SITE_URL };
