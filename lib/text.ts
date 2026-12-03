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
