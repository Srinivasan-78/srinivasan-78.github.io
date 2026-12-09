import Link from "next/link";
import Icon from "@/components/primitives/Icon";
import { ArrowGlyph } from "@/components/rive/UiGlyphs";
import Roll from "./Roll";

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

/** The pill button, as a link. The label rolls on hover; only the label moves. */
export default function Btn({ href, children, variant = "secondary", download, external }: Props) {
  const className = `btn btn--${variant}`;
  const mark = variant === "primary" ? { "data-primary": "" } : {};
  /* The up-right arrow means "leaves this site": another host, or a file
     such as /resume.pdf. A route on this site gets a plain right arrow. */
  const leaves = Boolean(download || external || /^https?:/.test(href));
  const inner = (
    <span className="btn__inner">
      <Roll>{children}</Roll>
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
