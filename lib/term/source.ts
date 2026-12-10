/* Build-side only: reads the facts from the content modules. Imported by
   lib/term/gen.ts and tests/terminal.spec.ts, never by client code. */
import { PROFILE } from "../data/profile";
import { ROLE_HISTORY } from "../data/experience";
import { PROJECTS } from "../projects";
import type { TermFacts } from "./types";

export function termFacts(): TermFacts {
  const start = ROLE_HISTORY.flatMap((e) => e.roles.map((r) => r.start)).sort()[0];
  return {
    name: PROFILE.name,
    role: PROFILE.role,
    location: PROFILE.location,
    start,
    projects: PROJECTS.map((p) => ({
      slug: p.slug,
      year: typeof p.year === "number" ? p.year : null,
      status: p.status,
      private: p.private,
    })),
  };
}
