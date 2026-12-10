/* en-GB short months, with "Sep" for September: current ICU data gives
   "Sept", which reads inconsistently beside the site's other dates. */
export function dateFormat(options: Intl.DateTimeFormatOptions) {
  const f = new Intl.DateTimeFormat("en-GB", options);
  return { format: (d: Date | number) => f.format(d).replace("Sept", "Sep") };
}
