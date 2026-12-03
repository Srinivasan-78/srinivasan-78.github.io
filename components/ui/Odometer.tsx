import type { CSSProperties } from "react";

/* A number that rolls into place like an odometer (§7). The true value is
   in the HTML: the reels rest on the right digits by CSS alone, and a
   visually hidden copy carries the number for screen readers and crawlers.
   A parent with data-odo="ready" parks every reel on 0; switching it to
   "rolled" lets each digit roll to its value, right to left. Tabular
   numerals keep the width still. */
export default function Odometer({ value }: { value: number }) {
  const digits = String(value).split("");
  return (
    <span className="odo">
      <span className="sr-only">{value}</span>
      {digits.map((digit, i) => (
        <span key={i} className="odo__col" aria-hidden="true" style={{ "--d": digit, "--i": digits.length - 1 - i } as CSSProperties}>
          <span className="odo__reel">
            {"0123456789".split("").map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
