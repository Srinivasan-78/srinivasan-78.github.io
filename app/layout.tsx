import type { Metadata, Viewport } from "next";
import { Titillium_Web } from "next/font/google";
import localFont from "next/font/local";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./home.css";
import "./pages.css";
import BootScript from "@/components/BootScript";
import Loader from "@/components/loader/Loader";
import Footer from "@/components/shell/Footer";
import LapProgress from "@/components/shell/LapProgress";
import Shell from "@/components/shell/Shell";
import { imagesFor } from "@/lib/data/images";
import { HOME_COPY, PROFILE } from "@/lib/data/profile";
import { SITE_URL, SOCIALS } from "@/lib/nav";
import { SITE_NAME, SITE_ROLE } from "@/lib/seo";
import { HEAD_FRAMES } from "@/lib/hero/headFrames";

/* Two families, both self-hosted (PROMPT.md §7, tell 2). next/font
   downloads Titillium Web at build time and serves it from this origin, so
   there is no runtime request to Google. Mona Sans is the variable file in
   app/fonts (OFL-1.1; see REUSE.toml). */
const titillium = Titillium_Web({
  subsets: ["latin"],
  weight: ["700", "900"],
  display: "swap",
  variable: "--font-titillium",
});

const mona = localFont({
  src: "./fonts/MonaSans-VF.woff2",
  weight: "200 900",
  display: "swap",
  variable: "--font-mona",
});

export const viewport: Viewport = {
  /* Graphite, the ground of the loader and the hero. Pinch-zoom is never
     blocked: no maximum-scale, no user-scalable. `cover` lets the safe-area
     insets apply under the notch and the home indicator. */
  themeColor: "#0f0f10",
  viewportFit: "cover",
};

const TITLE = `${SITE_NAME} · ${SITE_ROLE}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  title: TITLE,
  description: HOME_COPY.headline,
  authors: [{ name: SITE_NAME }],
  /* Without max-image-preview:large, Google caps any thumbnail it chooses
     to show at a small size. */
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: "/",
    title: TITLE,
    description: HOME_COPY.headline,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME}, ${SITE_ROLE}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: HOME_COPY.headline,
    images: ["/og.png"],
  },
};

/* Person schema (§6 SEO). Country only, never a city; no phone number. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: TITLE,
      description: HOME_COPY.headline,
      publisher: { "@id": `${SITE_URL}/#person` },
      inLanguage: "en",
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      image: `${SITE_URL}${HEAD_FRAMES.desktop.hold}.webp`,
      jobTitle: SITE_ROLE,
      email: `mailto:${PROFILE.email}`,
      address: { "@type": "PostalAddress", addressCountry: "IN" },
      worksFor: { "@type": "Organization", name: "Thomson Reuters" },
      alumniOf: { "@type": "CollegeOrUniversity", name: "Madras Institute of Technology, Anna University" },
      sameAs: SOCIALS.map((s) => s.href),
    },
  ],
};

/* The menu's three image columns (§8, §13), resolved here so the image
   data stays out of the client bundle. A screenshot that has not been
   captured yet is a labelled placeholder column. */
const MENU_IMAGES = imagesFor("menu")
  /* Three real screenshots, so the column reads as one set. */
  .filter((image) => image.kind === "screenshot" && !image.pending)
  .slice(0, 3)
  .map((image) => ({
    id: image.id,
    caption: image.caption,
    src: image.pending ? null : image.kind === "generated" ? image.file : `${image.file}-${Math.max(...(image.widths ?? [1280]))}.webp`,
    contain: image.kind === "generated",
  }));

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    /* BootScript adds classes to <html> before first paint (the render path,
       lite mode, reduced motion, mute), so React must not flag them. */
    <html lang="en" className={`${titillium.variable} ${mona.variable}`} suppressHydrationWarning>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body data-theme="dark">
        <BootScript />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Loader />
        <LapProgress />
        <Shell menuImages={MENU_IMAGES}>
          {children}
          <Footer />
        </Shell>
      </body>
    </html>
  );
}
