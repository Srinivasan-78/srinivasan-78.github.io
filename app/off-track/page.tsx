import { pageMetadata } from "@/lib/seo";

/* Placeholder route so the menu has no dead links during Phase 1 and 2.
   Phase 3 builds this page (PROMPT.md §11); until then it is noindex. */
export const metadata = pageMetadata({
  title: "Off Track",
  description: "Side projects, homelab, sim racing and the rest.",
  path: "/off-track/",
  noindex: true,
});

export default function Page() {
  return (
    <main id="main" tabIndex={-1} className="stub section" data-theme="dark">
      <h1 className="stub__title">Off Track</h1>
      <p>Side projects, homelab, sim racing and the rest.</p>
      <p>TODO(srini): this page is built in Phase 3 of the F1 rebuild.</p>
    </main>
  );
}
