"use client";

import { useEffect } from "react";
import Link from "next/link";

/* The route-level error boundary. reset() re-renders the failed segment and
   is the only thing here that can fix anything, so it is the one button.
   The site has no error-reporting service, so the console is where the
   error lands; the reference code is shown as given. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" tabIndex={-1} className="page lost band section" data-theme="dark">
      <h1 className="lost__title">Red flag.</h1>
      <p className="lede">Part of this page failed to load. Nothing you entered elsewhere is lost.</p>
      {error.digest ? <p className="meta">Reference code: {error.digest}</p> : null}
      <div className="lost__actions">
        <button type="button" className="btn btn--primary" data-primary="" onClick={reset}>
          <span className="btn__inner">Try again</span>
        </button>
        <Link className="link" href="/">
          Home
        </Link>
      </div>
    </main>
  );
}
