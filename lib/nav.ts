/* The five destinations (PROMPT.md §8; Miller: 5 nav items). The menu
   shows every page with the current one marked (recognition over recall). */
export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/on-track/", label: "On Track" },
  { href: "/off-track/", label: "Off Track" },
  { href: "/calendar/", label: "Calendar" },
  { href: "/partners/", label: "Partners" },
] as const;

export const SOCIALS = [
  { href: "https://github.com/Srinivasan-78", label: "GitHub", icon: "github" },
  { href: "https://gitlab.com/Srinivasan-78", label: "GitLab", icon: "gitlab" },
  { href: "https://www.linkedin.com/in/srini-solution-architect/", label: "LinkedIn", icon: "linkedin" },
] as const;

export const RESUME_HREF = "/resume.pdf";
export const SITE_URL = "https://srinidevops.com";

/** True when `href` is the route the given pathname belongs to (nested routes included). */
export function isActiveRoute(href: string, pathname: string | null): boolean {
  if (!pathname) return false;
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return href === "/" ? p === "/" : p.startsWith(href);
}
