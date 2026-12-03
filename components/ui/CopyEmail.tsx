"use client";

import { useState } from "react";
import Icon from "@/components/primitives/Icon";

/** Copies the address; the label confirms it for two seconds. The address itself is a mailto link beside this. */
export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={copied ? "Email address copied" : "Copy the email address"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          /* Clipboard blocked: the mailto link beside this still works. */
        }
      }}
    >
      <Icon name={copied ? "check" : "copy"} size={20} />
    </button>
  );
}
