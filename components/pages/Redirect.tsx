import Link from "next/link";

/* An old URL that now lives somewhere else (rule 7). GitHub Pages cannot
   send a 301, so the page does it three ways: a meta refresh (works with
   no JavaScript), location.replace (keeps the old URL out of history) and
   rel=canonical from the page's metadata. The link is for anything that
   honours none of those. */
export default function Redirect({ to, label }: { to: string; label: string }) {
  return (
    <main id="main" tabIndex={-1} className="page moved band section" data-theme="dark">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(to)})` }} />
      <h1 className="h-section">This page has moved.</h1>
      <p className="lede">
        It is now part of{" "}
        <Link className="link link--inline" href={to}>
          {label}
        </Link>
        .
      </p>
    </main>
  );
}
