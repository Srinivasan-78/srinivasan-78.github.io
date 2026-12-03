/* Typography for rendered copy (PROMPT.md §7): the content modules were
   written for the old site, with em dashes and some straight quotes. The
   site shows neither, so every string from them goes through tidy() on its
   way to the page. The data itself is left as written.

   - " — " (a spaced em dash) becomes ", ", or ": " when `colon` is set for
     a string where the dash introduces a list or an explanation.
   - Straight quotes become curly ones. Code is never passed through here.

   The recommendation is a quotation and is never tidied. */
export function tidy(text: string, { colon = false }: { colon?: boolean } = {}): string {
  return text
    .replace(/\s+—\s+/g, colon ? ": " : ", ")
    .replace(/—/g, ", ")
    .replace(/(^|[\s([{])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s([{])'/g, "$1‘")
    .replace(/'/g, "’");
}

/** Case- and accent-insensitive key for filters and search (§14 Postel). */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-07" → "Jul 2026"; "2026-07-14" → "14 Jul 2026"; "2021" stays "2021". Anything else is returned as written. */
export function dateLabel(iso: string): string {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(iso);
  if (!m) return iso;
  const [, y, mo, d] = m;
  if (!mo) return y;
  const month = MONTHS[Number(mo) - 1];
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

/** "Jun 2023 – Jul 2026", or "Jul 2026 – present" for an open range. An en dash, as dates take. */
export function rangeLabel(start: string, end: string | null): string {
  return `${dateLabel(start)} – ${end ? dateLabel(end) : "present"}`;
}
