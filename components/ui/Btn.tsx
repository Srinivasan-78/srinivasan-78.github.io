import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import { ArrowGlyph } from "@/components/rive/UiGlyphs";

type Props = {
  href: string;
  children: string;
  /* At most one primary (red) button is visible in any viewport (§7).
     A primary here is marked so the nav's Resume pill steps down while
     it is on screen (Shell.tsx). */
  variant?: "primary" | "secondary";
  download?: boolean;
  external?: boolean;
};

/** The pill button, as a link. On hover its fill lifts and its arrow leans; the label stays still. */
export default function Btn({ href, children, variant = "secondary", download, external }: Props) {
  const className = `btn btn--${variant}`;
  const mark = variant === "primary" ? { "data-primary": "" } : {};
  /* The up-right arrow means "leaves this site": another host, or a file
     such as /resume.pdf. A route on this site gets a plain right arrow. */
  const leaves = Boolean(download || external || /^https?:/.test(href));
  const inner = (
    <span className="btn__inner">
      {children}
      {leaves ? <ArrowGlyph /> : <Icon name="arrowRight" size={16} />}
    </span>
  );
  if (leaves) {
    return (
      <a href={href} className={className} download={download} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...mark}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...mark}>
      {inner}
    </Link>
  );
}
