"use client";

import "./globals.css";
import "./pages.css";

/* The last resort. This replaces the root layout, so it brings its own
   <html> and <body> and gets none of what the layout provides: no nav, no
   footer and no next/font variables. The font tokens therefore fall back
   to the system stack named at the end of each one, which is acceptable
   for a page nobody should ever see. The colour tokens live on :root in
   the stylesheet imported above, so the page still reads as this site.

   The email address is written out, not imported: an import that throws
   is one of the ways to end up here. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <main id="main" className="page lost band section" data-theme="dark">
          <h1 className="lost__title">Red flag.</h1>
          <p className="lede">The site failed to start. Try again, or email srinivasan.shyam2000@gmail.com.</p>
          {error.digest ? <p className="meta">Reference code: {error.digest}</p> : null}
          <div className="lost__actions">
            <button type="button" className="btn btn--primary" onClick={reset}>
              <span className="btn__inner">Try again</span>
            </button>
            {/* A full page load on purpose: the router is part of what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="link" href="/">
              Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
