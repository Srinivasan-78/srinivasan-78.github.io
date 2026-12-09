/* The team radio's commands (components/egg/Terminal.tsx). Every line it
   prints comes from a fact already in the repo: lib/term/facts.ts (copied
   from the content modules), lib/nav and data/runs.json. Nothing here
   touches the DOM; the panel passes in what a command may do. */
import { NAV_ITEMS } from "@/lib/nav";
import RUNS from "@/data/runs.json";
import { FACTS } from "./facts";

export type Block =
  | { kind: "text"; lines: string[] }
  | { kind: "table"; label: string; head: string[]; rows: string[][] };

export type Actions = {
  navigate: (href: string) => void;
  boxbox: () => void;
  setMuted: (muted: boolean) => void;
  clear: () => void;
  exit: () => void;
};

/* Routes by name: the nav's five (lib/nav, so a rename lands here too) and
   the Pit Wall, which is not in the nav. */
const PIT_WALL = "/pit-wall/";
const ROUTES: Record<string, string> = {
  ...Object.fromEntries(NAV_ITEMS.map((n) => [n.label.toLowerCase(), n.href])),
  "pit-wall": PIT_WALL,
};
const routeBy = (label: string) => NAV_ITEMS.find((n) => n.label === label)?.href ?? "/";

/* g w / g g / g s / g c / g p: the jump shortcuts. */
const JUMPS: Record<string, string> = {
  w: routeBy("Work"),
  g: routeBy("Garage"),
  s: routeBy("Season"),
  c: routeBy("Crew"),
  p: PIT_WALL,
};

const SLUGS = FACTS.projects.map((p) => p.slug);

export const COMMANDS = [
  "help",
  "whoami",
  "ls",
  "projects",
  "open",
  "kubectl get projects",
  "uptime",
  "tail deploy.log",
  "boxbox",
  "mute",
  "unmute",
  "clear",
  "exit",
] as const;

const HELP: [string, string][] = [
  ["help, ?", "this list"],
  ["whoami", "who is on the radio"],
  ["ls, projects", "every project, with its year"],
  ["open <slug|route>", "go to a project or a page"],
  ["kubectl get projects", "projects with their status"],
  ["uptime", "time on track"],
  ["tail deploy.log", "the latest deploys of this site"],
  ["boxbox", "the reaction test"],
  ["mute, unmute", "site sounds"],
  ["g w, g g, g s, g c, g p", "jump to Work, Garage, Season, Crew, Pit Wall"],
  ["clear", "clear the log"],
  ["exit, Esc", "close the radio"],
];

const text = (...lines: string[]): Block => ({ kind: "text", lines });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function uptime(now: Date = new Date()): string {
  const [y, m] = FACTS.start.split("-").map(Number);
  const months = now.getUTCFullYear() * 12 + now.getUTCMonth() - (y * 12 + (m - 1));
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const up = [years ? plural(years, "year") : "", rest ? plural(rest, "month") : ""].filter(Boolean).join(", ");
  return `up ${up || "0 months"}, on track since ${MONTHS[m - 1]} ${y}`;
}

type Run = { workflow: string; conclusion: string | null; duration: number | null; created_at: string; head_sha: string };

function deployLog(): Block {
  const runs = ((RUNS as { runs?: Run[] }).runs ?? [])
    .filter((r) => r.workflow === "deploy")
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(-5);
  if (!runs.length) return text("No deploy data in this build.");
  return {
    kind: "table",
    label: "The latest deploys of this site",
    head: ["Started (UTC)", "Result", "Time", "Commit"],
    rows: runs.map((r) => [
      r.created_at.slice(0, 16).replace("T", " "),
      r.conclusion ?? "running",
      r.duration == null ? "pending" : `${r.duration} s`,
      r.head_sha.slice(0, 7),
    ]),
  };
}

/** Where `open <target>` goes, or null. */
export function resolveTarget(target: string): string | null {
  const t = target.toLowerCase().replace(/^\/+|\/+$/g, "");
  if (t in ROUTES) return ROUTES[t];
  if (t === "" || t === "home") return "/";
  const slug = t.replace(/^projects\//, "");
  if (SLUGS.includes(slug)) return `/projects/${slug}/`;
  return null;
}

/** Tab completion: the longest common completion of what is typed. */
export function complete(input: string): { value: string; options: string[] } {
  const lower = input.toLowerCase();
  const pool = lower.startsWith("open ")
    ? [...Object.keys(ROUTES), "home", ...SLUGS].map((t) => `open ${t}`)
    : [...COMMANDS];
  const options = pool.filter((c) => c.startsWith(lower));
  if (!options.length) return { value: input, options };
  let common = options[0];
  for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
  const value = options.length === 1 ? `${common}${common === "open" ? " " : ""}` : common.length > input.length ? common : input;
  return { value, options: options.length > 1 ? options : [] };
}

/** Runs one command line; returns what to print. */
export function run(line: string, act: Actions): Block[] {
  const cmd = line.trim().replace(/\s+/g, " ");
  const lower = cmd.toLowerCase();
  if (!cmd) return [];

  const jump = lower.match(/^g ([a-z])$/);
  if (jump) {
    const href = JUMPS[jump[1]];
    if (!href) return [text("Copy, unknown jump. Try g w, g g, g s, g c or g p.")];
    act.navigate(href);
    return [text(`Copy, boxing for ${href}.`)];
  }

  switch (lower) {
    case "help":
    case "?":
      return [{ kind: "table", label: "Commands", head: ["Command", "Does"], rows: HELP }];
    case "whoami":
      return [text(`${FACTS.name}, #78`, FACTS.role, FACTS.location)];
    case "ls":
    case "projects":
      return [
        {
          kind: "table",
          label: "Projects",
          head: ["Project", "Year"],
          rows: FACTS.projects.map((p) => [p.slug, p.year === null ? "year pending" : String(p.year)]),
        },
      ];
    case "kubectl get projects":
      return [
        {
          kind: "table",
          label: "Projects with status",
          head: ["Name", "Status", "Repo", "Year"],
          rows: FACTS.projects.map((p) => [p.slug, p.status, p.private ? "private" : "public", p.year === null ? "pending" : String(p.year)]),
        },
      ];
    case "uptime":
      return [text(uptime())];
    case "tail deploy.log":
      return [deployLog()];
    case "boxbox":
      act.boxbox();
      return [];
    case "mute":
    case "unmute":
      act.setMuted(lower === "mute");
      return [text(lower === "mute" ? "Copy, sounds off." : "Copy, sounds on.")];
    case "clear":
      act.clear();
      return [];
    case "exit":
      act.exit();
      return [];
  }

  if (lower === "open" || lower.startsWith("open ")) {
    const target = cmd.slice(5).trim();
    if (!target) return [text("Open what? Try open work, or ls for project names.")];
    const href = resolveTarget(target);
    if (!href) return [text(`Copy, no route or project called ${target}. Try ls.`)];
    act.navigate(href);
    return [text(`Copy, boxing for ${href}.`)];
  }
  return [text("Copy, unknown command. Try help.")];
}
