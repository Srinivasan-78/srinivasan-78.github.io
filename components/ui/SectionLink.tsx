"use client";

import { useState } from "react";
import Icon from "@/components/primitives/Icon";

/* A deep link to a heading on the page. It is a real anchor, so with no
   script it still jumps there and puts the address in the bar; with script
   it also copies the full address and says so for two seconds. */
export default function SectionLink({ id, label }: { id: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <a
      className="sec-link"
      href={`#${id}`}
      data-copied={copied || undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${id}`);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          /* Clipboard blocked: the anchor still lands on the heading. */
        }
      }}
    >
      <Icon name={copied ? "check" : "copy"} size={16} />
      <span className="sr-only">Copy a link to {label}</span>
      <span className="sec-link__done" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </a>
  );
}
