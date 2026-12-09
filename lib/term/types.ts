/* The team radio's facts (lib/term/facts.ts), copied from the typed
   content modules by lib/term/gen.ts. */
export type TermProject = {
  slug: string;
  /** null while the year is a TODO(srini) in lib/projects.ts. */
  year: number | null;
  status: string;
  private: boolean;
};

export type TermFacts = {
  name: string;
  role: string;
  location: string;
  /** The first role's start, "YYYY-MM" (lib/data/experience.ts ROLE_HISTORY). */
  start: string;
  projects: TermProject[];
};
