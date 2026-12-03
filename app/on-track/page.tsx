import { pageMetadata } from "@/lib/seo";

/* Placeholder route so the menu has no dead links during Phase 1 and 2.
   Phase 3 builds this page (PROMPT.md §11); until then it is noindex. */
export const metadata = pageMetadata({
  title: "On Track",
  description: "Work and experience: Thomson Reuters, Granite River Labs, and the systems behind them.",
  path: "/on-track/",
  noindex: true,
});

export default function Page() {
  return (
    <main id="main" tabIndex={-1} className="stub section" data-theme="dark">
      <h1 className="stub__title">On Track</h1>
      <p>Work and experience: Thomson Reuters, Granite River Labs, and the systems behind them.</p>
      <p>TODO(srini): this page is built in Phase 3 of the F1 rebuild.</p>
    </main>
  );
}
