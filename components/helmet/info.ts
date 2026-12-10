import type { WallProject } from "@/components/sections/LiveryWall";

/* What a helmet can say about its project as it turns: one callout per
   side. Built from the wall's own card data (lib/wall.ts), so no project
   list reaches the browser. */
export type HelmetInfo = {
  slug: string;
  title: string;
  /** "Homelab & offline AI": one short line for the front. */
  group: string;
  stack: string[];
  /** "Public repository", "2026", "3 stars": whatever is known. */
  status: string[];
};

export function helmetInfo(p: Pick<WallProject, "slug" | "title" | "group" | "stack" | "private" | "demo" | "year" | "stats">): HelmetInfo {
  const stars = p.stats?.stars ?? 0;
  return {
    slug: p.slug,
    title: p.title,
    group: p.group,
    stack: p.stack,
    status: [
      p.private ? "Private repository" : "Public repository",
      ...(p.demo ? ["live demo"] : []),
      /* A TODO(srini) year stays on the card's own line. */
      ...(typeof p.year === "number" ? [String(p.year)] : []),
      ...(stars > 0 ? [`${stars} ${stars === 1 ? "star" : "stars"}`] : []),
    ],
  };
}
