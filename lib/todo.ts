/* A fact the site needs but does not have yet. Rule 1 of the build brief:
   nothing is invented, so a gap is written down as a visible placeholder
   that Srinivasan fills in, and the type makes every gap greppable. */
export type TodoSrini = `TODO(srini): ${string}`;

export function isTodo(value: unknown): value is TodoSrini {
  return typeof value === "string" && value.startsWith("TODO(srini):");
}
