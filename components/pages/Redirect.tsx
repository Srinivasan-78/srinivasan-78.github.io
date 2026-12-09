import Link from "next/link";

/* An old URL that now lives somewhere else (rule 7). GitHub Pages cannot
   send a 301, so the page does it three ways: a meta refresh (in <noscript>,
   for no JavaScript), location.replace (keeps the old URL out of history) and
   rel=canonical from the page's metadata. The link is for anything that
   honours none of those. The script keeps the old URL's #anchor (a meta
   refresh drops it), so /on-track/#certifications lands on
   /work/#certifications; with no anchor it uses the target's own. The
   boot script has already moved the anchor to window.__s78hash. */
export default function Redirect({ to, label }: { to: string; label: string }) {
  const [path, hash = ""] = to.split("#");
  const script = `location.replace(${JSON.stringify(path)}+(window.__s78hash||location.hash||${JSON.stringify(hash ? `#${hash}` : "")}))`;
  return (
    <main id="main" tabIndex={-1} className="page moved band section" data-theme="dark">
      {/* The refresh only without JavaScript: React hoists it into <head>,
          where it would fire after location.replace and drop the anchor. */}
      <noscript>
        <meta httpEquiv="refresh" content={`0; url=${to}`} />
      </noscript>
      <script dangerouslySetInnerHTML={{ __html: script }} />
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
