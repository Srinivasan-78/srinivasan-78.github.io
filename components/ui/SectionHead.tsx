import SectionLink from "@/components/ui/SectionLink";

const pad = (n: number) => String(n).padStart(2, "0");

/* A section heading on the inner pages (Work numbers its sections): the
   section's place in the page ("02"), the heading, and a deep link to it.

   `rail`: on wide screens a vertical "02 / 06  Education" sits in the left
   gutter and stays put (sticky, CSS only) while its section is on screen,
   like the lap counter on a broadcast. It must be a direct child of the
   section to stick for the section's full height, so this renders it
   alongside the header. Hidden from assistive tech: the heading says it.

   `quiet`: the heading is for screen readers only (the recommendation's
   quotation is its own heading); the rail still names the section. */
export default function SectionHead({
  id,
  anchor,
  short,
  n,
  total,
  title,
  rail = true,
  quiet = false,
}: {
  /** The heading's own id (the section's aria-labelledby). */
  id: string;
  /** The section's id: what the deep link points at. */
  anchor: string;
  /** A shorter name for the rail, when the heading is long. */
  short?: string;
  /** Left out on a page too short to number. */
  n?: number;
  total?: number;
  title: string;
  rail?: boolean;
  quiet?: boolean;
}) {
  return (
    <>
      {rail && n !== undefined && total !== undefined ? (
        <p className="sec-rail" aria-hidden="true">
          <span className="sec-rail__label">
            <span className="sec-rail__n">
              {pad(n)} / {pad(total)}
            </span>
            {short ?? title}
          </span>
        </p>
      ) : null}
      {quiet ? (
        <h2 className="sr-only" id={id}>
          {title}
        </h2>
      ) : (
        <header className="sec-head">
          {n === undefined ? null : (
            <span className="sec-head__n" aria-hidden="true">
              {pad(n)}
            </span>
          )}
          <h2 className="h-section sec-head__title" id={id} data-reveal>
            {title}
          </h2>
          <SectionLink id={anchor} label={title} />
        </header>
      )}
    </>
  );
}
