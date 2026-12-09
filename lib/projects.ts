import type { TodoSrini } from "./todo";
import { upstreamState, type UpstreamState } from "./github";

export type ProjectLink = { url: string; label: string };

/* A project may legitimately have no links: some of these live in
   repositories that are not public. An empty `links` array is that case,
   said out loud — app/projects/[slug]/page.tsx turns it into a contact CTA
   rather than rendering an empty button row. What must never appear here is
   a URL that 404s: a "View repo" button that goes nowhere is worse than no
   button, and every entry below is checked against the live URL. */

export type Project = {
  slug: string;
  title: string;
  /* Shown top-left on the card, the way the reference shows a client name. */
  client: string;
  category: string;
  status: string;
  teaser: string;
  /* Short pills on the card face — kept to 3 so the texture never overflows. */
  tags: string[];
  stack: string[];
  overview: string;
  architecture: { label: string; body: string }[];
  highlights: string[];
  /* The live, running build, when there is one. Deployed tools live
     under the DevShed GitHub Pages suite (srinidevops.com/devshed/...)
     or on their own domain, so the index can offer a one-click route to
     the real thing instead of making a visitor read the write-up first to
     find it. Only URLs verified to answer 200 belong here. */
  demo?: string;
  links: ProjectLink[];
  /* True for the 11 projects whose repository is not public (empty
     `links`). They render with a "Private repository" badge, no repo link
     and no GitHub stats. */
  private: boolean;
  /* Public repos: the year the work was first published (repo creation
     year from data/github.json; for a project inside a monorepo, the year
     of its folder's first commit). Private repos: the year Srinivasan
     gives, until then a TODO. */
  year: number | TodoSrini;
  /* The /off-track section this project is listed under. */
  group: ProjectGroup;
  /* Deterministic livery: `seed` feeds the generator, `palette` indexes
     one of LIVERY_PALETTE_COUNT palettes. */
  livery: { seed: string; palette: number };
  /* Position on the home Livery Wall, 1-based. Absent: /off-track only. */
  featuredOrder?: number;
  /* "owner/name" of the public GitHub repository the code lives in.
     Several projects share one repository (devshed, pennywright); the
     folder is in their source link. Absent for private projects. */
  repo?: string;
};

export type ProjectGroup =
  | "Homelab & offline AI"
  | "Infra & DevOps tools"
  | "AI tooling"
  | "Hardware & imaging";

export const PROJECT_GROUPS: ProjectGroup[] = [
  "Homelab & offline AI",
  "Infra & DevOps tools",
  "AI tooling",
  "Hardware & imaging",
];

/* Livery palettes are indexed 0..LIVERY_PALETTE_COUNT-1. The index is a
   32-bit FNV-1a hash of the seed, so it never changes between builds. */
export const LIVERY_PALETTE_COUNT = 8;

export function liveryPalette(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % LIVERY_PALETTE_COUNT;
}

function livery(seed: string): { seed: string; palette: number } {
  return { seed, palette: liveryPalette(seed) };
}

export const PROJECTS: Project[] = [
  {
    slug: "self-healing-deployment",
    private: false,
    year: 2026,
    group: "Infra & DevOps tools",
    livery: livery("self-healing-deployment"),
    featuredOrder: 2,
    repo: "Srinivasan-78/devshed",
    title: "Self-Healing Deployment",
    client: "Live & deployed",
    category: "Platform",
    status: "Live",
    teaser:
      "Trigger a fault on purpose, then watch the pipeline spot it and heal itself.",
    tags: ["CI/CD", "Chaos", "Recovery"],
    stack: ["Ansible", "Docker", "FastAPI", "GitHub Actions", "Python", "GitHub Pages"],
    overview:
      "A deployment pipeline that ships a new version of a web service, checks whether the new version actually works, and puts the old one back automatically when it does not. Two container slots sit behind one port: the outgoing version is stopped but kept, the new one takes the port, and a health gate decides which of them keeps it. Every attempt — success, rollback, or a build that never got that far — is written to a log that a small dashboard draws as a timeline. It generalises the rollback and validation automation I built for production microservices into an open demo you can run for yourself.",
    architecture: [
      {
        label: "Two slots, one door",
        body: "The outgoing version is stopped and renamed `previous` rather than deleted, and the new one starts as `active` on port 8080. A stopped container keeps its filesystem, so restoring it takes a second — which is exactly why nothing here runs with `--rm`.",
      },
      {
        label: "Health gate",
        body: "validate.py requires all three of HTTP 200, a body reporting healthy, and a reply inside the latency budget. A 200 from a service that is broken underneath, or so slow it is useless, does not count as healthy.",
      },
      {
        label: "Retry with backoff",
        body: "A service that has just started often needs a moment, so a failed check retries on a growing delay — 2s, 3s, 4.5s, capped at 10s — before the gate gives up and hands over to rollback.",
      },
      {
        label: "Rollback role",
        body: "It deletes the broken release, renames `previous` back to `active`, starts it and waits for the port. First it checks whether the deploy actually touched anything: a build that failed before the swap must never turn into an outage.",
      },
      {
        label: "Chaos on demand",
        body: "Running the workflow with force_fail set makes the deployed container return HTTP 500 from its health endpoint on purpose. Recovery gets proved whenever you like, instead of waiting for a real outage to prove it for you.",
      },
      {
        label: "Log and dashboard",
        body: "Every ending appends one atomic entry — success, rollback or failed — to deployments.json. A dependency-free HTML page draws it newest-first as a colour-coded timeline and publishes to GitHub Pages after each run.",
      },
    ],
    highlights: [
      "A rollback deliberately fails the run: recovering from a broken release is not a successful release",
      "Health is three checks, not a curl — status code, body and response time",
      "Chaos testing is one workflow input away",
      "A failed build never becomes an outage, because nothing is torn down before the swap",
      "Every tunable lives in one group_vars file, with secrets kept separate",
    ],
    demo: "https://srinidevops.com/devshed/self-healing-deployment/dashboard/",
    links: [
      { url: "https://srinidevops.com/devshed/self-healing-deployment/dashboard/", label: "Open demo" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/self-healing-deployment", label: "Source" },
    ],
  },
  {
    slug: "pdf-tools",
    private: false,
    year: 2026,
    group: "Infra & DevOps tools",
    livery: livery("pdf-tools"),
    featuredOrder: 10,
    repo: "Srinivasan-78/devshed",
    title: "PDF Tools",
    client: "Live & deployed",
    category: "Utility",
    status: "Live",
    teaser:
      "Drag-and-drop PDF processing that stays entirely in your browser. Your files stay yours.",
    tags: ["Client-side", "Zero upload", "Static"],
    stack: ["pdf-lib", "pdf.js", "JSZip", "Vanilla JS", "PyMuPDF", "FastAPI"],
    overview:
      "Nine PDF tools — merge, split, remove, extract, reorder, rotate, page numbers, add text and edit existing text — on one static page with no build step and no framework. Eight of the nine run entirely in your browser tab: the file is opened, changed and saved without ever leaving your machine, which is what makes it work offline and safe for documents you would never upload anywhere. The ninth, Edit Text, is honest about needing a small helper you run yourself, because rewriting a word in a PDF's own embedded font is something a browser genuinely cannot do.",
    architecture: [
      {
        label: "One page, four screens",
        body: "index.html holds four sections and shows one at a time, so changing screen is a CSS class rather than a page load. Three files — markup, styling and about 490 lines of JavaScript — are the whole site.",
      },
      {
        label: "One state object",
        body: "The chosen tool, the files, the page order, the removed and kept sets, rotations and edits all live in a single state object. Start over throws it away wholesale, so two jobs can never bleed into each other.",
      },
      {
        label: "Page order as numbers",
        body: "Reorder, remove and extract never move real pages while you work; they rearrange a list of indices, and the PDF is built once at the end by copying pages in that order. Three tools, one function, a different list each time.",
      },
      {
        label: "Thumbnails with a personality",
        body: "pdf.js paints each page onto a canvas at 40%, and the chosen tool attaches its own behaviour to that same grid: tap to delete, tap to keep, a rotate button, a drag handle, or a click that opens the page editor.",
      },
      {
        label: "Local output",
        body: "The finished bytes become a Blob and an invisible download link. Nothing was ever on a server — the file was invented in memory a second earlier.",
      },
      {
        label: "Edit Text, the exception",
        body: "A small FastAPI and PyMuPDF helper genuinely removes the old glyphs rather than covering them with a white box, pulls the original embedded font out by its xref, and redraws the new text in it. With no backend configured, that one tool says it is unavailable and the other eight carry on.",
      },
    ],
    highlights: [
      "Eight of the nine tools work with the network unplugged",
      "No build step, no npm install, no framework — open the file and it runs",
      "Redaction deletes the glyphs, because a white box leaves the words copy-pasteable underneath",
      "Click position is flipped and unscaled from screen pixels to PDF points",
      "The one tool that needs a server says so, rather than quietly uploading your file",
    ],
    demo: "https://srinidevops.com/devshed/browser-pdf-tools/",
    links: [
      { url: "https://srinidevops.com/devshed/browser-pdf-tools/", label: "Open tool" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/browser-pdf-tools", label: "Source" },
    ],
  },
  {
    slug: "vfactor-solutions",
    private: false,
    year: 2026,
    group: "Infra & DevOps tools",
    livery: livery("vfactor-solutions"),
    featuredOrder: 9,
    repo: "Srinivasan-78/vfactor-solutions-site",
    title: "vFactor Solutions",
    client: "Live & deployed",
    category: "Client build",
    status: "Live",
    teaser:
      "A full recruitment-consultancy site on its own domain: services, reviews, contact.",
    tags: ["Static site", "DNS", "HTTPS"],
    stack: ["Static site", "Vanilla JS", "GitHub Pages", "Formspree", "GoatCounter", "DNS + HTTPS"],
    overview:
      "A complete marketing site for a recruitment, RPO and lead-generation consultancy in Chennai: five static pages, no CMS, no build step. The front page asks visitors to say which of three people they are — hiring for a team, looking for a role, or buying a lead list — and sends each to the section that answers them. I delivered the whole thing: build, custom domain, DNS and HTTPS, forms, analytics consent and the legal pages. It has run itself ever since.",
    architecture: [
      {
        label: "Five pages, two shared files",
        body: "Home, privacy, terms, thank-you and 404 all point at one stylesheet and one script, so fixing the menu or changing a colour once fixes it everywhere. No page carries its own copy of anything.",
      },
      {
        label: "Three audiences, one hero",
        body: "The three 'I am here to' buttons scroll a visitor to the section built for their case and note which type they were, so one page serves three intents without three landing pages.",
      },
      {
        label: "Forms without a backend",
        body: "The review and candidate forms post to Formspree, with a hidden honeypot field that quietly discards bot submissions. They still work with JavaScript off: plain HTML validation, and a hidden field naming the thank-you page.",
      },
      {
        label: "Consent before counting",
        body: "Nothing is requested from the analytics provider until the banner is answered — not the script, not a pixel. The answer lives in localStorage on the visitor's own device, and the privacy page has a button that clears it.",
      },
      {
        label: "Theme before first paint",
        body: "A tiny inline script picks light or dark from the stored choice, or the system preference, before a single pixel is drawn. A dark-mode visitor never gets the flash of white.",
      },
      {
        label: "Delivery",
        body: "GitHub Pages publishes the docs folder on every push to main, with a CNAME file holding the custom domain. The founder photo ships as WebP and JPEG at two widths, and the multi-megabyte original never leaves the repository.",
      },
    ],
    highlights: [
      "Delivered end to end: build, domain, DNS, TLS",
      "Both forms keep working with JavaScript disabled",
      "Reduce-motion, a skip link and a keyboard-closable menu, handled rather than bolted on",
      "Analytics stays entirely unloaded unless the visitor says yes",
      "Push to main and it goes live; there is no build server anywhere",
    ],
    demo: "https://vfactorsolutions.com/",
    links: [
      { url: "https://vfactorsolutions.com/", label: "Visit site" },
      { url: "https://github.com/Srinivasan-78/vfactor-solutions-site", label: "Source" },
    ],
  },
  {
    slug: "multi-cloud-free-tier-platform",
    private: false,
    year: 2026,
    group: "Infra & DevOps tools",
    livery: livery("multi-cloud-free-tier-platform"),
    featuredOrder: 8,
    repo: "Srinivasan-78/devshed",
    title: "Multi-Cloud Free-Tier Platform",
    client: "Platform engineering",
    category: "Infrastructure",
    status: "Work in progress",
    teaser:
      "One dashboard provisions free-tier compute across four clouds with Terraform, and an hourly sweep keeps every account tidy.",
    tags: ["Terraform", "Flask", "Ansible", "Multi-tenant"],
    stack: ["Terraform", "Python (Flask)", "Ansible", "Docker Compose", "PostgreSQL", "Bash Worker", "Fernet"],
    overview:
      "One dashboard that provisions real compute on AWS, GCP, Azure or Oracle Cloud with Terraform, strictly inside each provider's free tier, then lists it all in one place and tears it down automatically after 24 hours. It owns no hardware: you supply your own cloud credentials and it acts on your behalf, more valet than rental company. Provisioning is the straightforward part — the interesting work is making a surprise bill structurally impossible.",
    architecture: [
      {
        label: "Request path",
        body: "A clean Flask app factory saves credentials and state-change requests to PostgreSQL with a connection pool. Building an instance takes one to three minutes, so the API inserts a pending row and answers straight away while the frontend refreshes via 5-second HTML partial polling.",
      },
      {
        label: "The browser never picks the machine",
        body: "A request carries only a provider and a resource type. Instance size, region and image are looked up server-side and written into Terraform, so there is no field in which to ask for a $5,000 GPU box, however the request is forged.",
      },
      {
        label: "Four independent locks",
        body: "The allowlist, the server-side locked spec, Terraform variable validation inside the module itself, and a cap of one resource per provider with a 24-hour timer. All four have to be picked, not one.",
      },
      {
        label: "Tenant isolation",
        body: "Each user and provider gets its own Terraform workspace, with the module files symlinked rather than copied — one blueprint, many private state files — and every database query scoped by user, so another tenant's resource simply 404s.",
      },
      {
        label: "Worker & hourly sweeper",
        body: "Lean shell daemons replace heavy message brokers: worker.sh claims pending jobs and drives Ansible playbooks (provision.yml / destroy.yml), while sweeper.sh runs an hourly loop to flag expired resources for automated teardown.",
      },
      {
        label: "Credentials & encryption",
        body: "Cloud keys are Fernet-encrypted before reaching PostgreSQL and decrypted in memory only by the worker playbooks at provision or destroy time. User passwords use bcrypt; session state is managed via secure session cookies.",
      },
    ],
    highlights: [
      "Free-tier enforcement in four layers, two of them below the API",
      "Lean orchestration: worker.sh and sweeper.sh replace Celery with Ansible playbooks",
      "Every resource is destroyed within 25 hours, forgotten or not",
      "Per-tenant Terraform state, with shared modules by symlink",
      "Cloud credentials encrypted at rest with Fernet and never exposed",
      "Honest about its edges: Azure and Oracle modules are stubs, and state locking is local",
    ],
    links: [
      { url: "https://srinidevops.com/devshed/panels/multicloud.html", label: "Open panel" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/multicloud-free-tier", label: "View repo" },
    ],
  },
  {
    slug: "multi-ai-toolkit",
    private: true,
    year: "TODO(srini): year",
    group: "AI tooling",
    livery: livery("multi-ai-toolkit"),
    featuredOrder: 13,
    title: "Multi-AI Toolkit",
    client: "Platform engineering",
    category: "Orchestration",
    status: "Active",
    teaser:
      "Claude does the planning, free-tier APIs do the legwork, and one request gets spread across five providers.",
    tags: ["Python", "LLM routing", "Failover"],
    stack: ["Python", "Claude CLI", "Groq", "Gemini", "Mistral", "OpenRouter", "Cloudflare Workers"],
    overview:
      "One strong model plans, a crowd of free ones does the legwork. Claude splits a task into subtasks and writes the final answer, while Groq, Gemini, Mistral, Cerebras and OpenRouter run those subtasks in parallel underneath. There are three faces on the same logic — a command line, a terminal app that shows the plan executing live, and a hosted web page. Run locally, Claude is called through the CLI you are already logged into, so the planning rides your existing subscription instead of billing per token.",
    architecture: [
      {
        label: "Planner",
        body: "Claude reads the task, splits it into subtasks, tags each one with a type, and writes the synthesis prompt that will put the results back together later.",
      },
      {
        label: "Routing by subtask type",
        body: "config.yaml maps a type to a provider: extraction to Groq, summarisation to Gemini, bulk to Cerebras, coding to Mistral, hard reasoning to Claude. Rearranging the crew is a config edit, not a code change.",
      },
      {
        label: "Parallel execution",
        body: "Every subtask goes out at once instead of queueing, so a run takes as long as its slowest piece rather than the sum of all of them.",
      },
      {
        label: "Failover",
        body: "A provider that rate-limits or times out hands its subtask to OpenRouter. If that fails too, the subtask records an error and the run carries on — one broken piece never kills the answer, and the synthesiser sees the error like any other result.",
      },
      {
        label: "Synthesis",
        body: "Claude merges the results and settles the disagreements between them, so the expensive model is spent on judgement rather than on chopping.",
      },
      {
        label: "Keys behind a worker",
        body: "The hosted page holds no secrets. A Cloudflare Worker keeps the keys, checks the caller's origin server-side rather than trusting CORS, rate-limits per IP, and caps prompt length and output tokens before any provider is called.",
      },
    ],
    highlights: [
      "The expensive model only plans and synthesises",
      "Provider routing lives in config.yaml, so swapping one is not a code change",
      "Locally, Claude runs through the CLI login rather than a metered API key",
      "A provider that speaks the common OpenAI shape needs three config lines and no new code",
      "Automated pytest test suite with GitHub Actions matrix CI on Python 3.10 and 3.12",
      "Honest about the limit: an origin check stops casual abuse, and provider spend caps are the real backstop",
    ],
    /* No public link — the repository is private. */
    links: [],
  },
  {
    slug: "repo2graph",
    private: false,
    year: 2026,
    group: "AI tooling",
    livery: livery("repo2graph"),
    featuredOrder: 1,
    repo: "Srinivasan-78/repo2graph",
    title: "repo2graph",
    client: "AI & code intelligence",
    category: "Code intelligence",
    status: "Active",
    teaser:
      "A GraphRAG engine and MCP server that hands an AI agent the right code — cited, budget-capped, and nothing else.",
    tags: ["MCP server", "GraphRAG", "Token budget"],
    stack: [
      "Python 3.11+",
      "MCP (stdio + HTTP)",
      "LLM / GraphRAG",
      "tree-sitter",
      "sentence-transformers",
      "OIDC / JWT auth",
      "Neo4j / Cypher",
      "GraphML",
      "PyPI",
      "GitHub Actions",
    ],
    overview:
      "An AI agent asked about a codebase usually gets handed whichever files matched a keyword, and pays for all of them. repo2graph parses the repository with tree-sitter into a graph of every folder, file, function, class, import, call and inheritance, then serves retrieval over that graph to the agent directly as an MCP server — five read-only tools over stdio or authenticated HTTP, wired into Claude Code, Claude Desktop or Cursor with one command. Every answer comes back stamped with the file and line range it came from, and inside a hard token ceiling, so the model gets the function plus its callers and callees rather than a folder — and the context window stops being the thing that runs out first.",
    architecture: [
      {
        label: "MCP server, five read-only tools",
        body: "repo_map sketches the repository, repo_search retrieves cited chunks, repo_neighbours walks one hop from a node, and repo_cache_stats and repo_build_status expose the server's own state. All five are annotated readOnlyHint and idempotentHint, and each description says when not to use the tool as well as when to — an agent picking the wrong tool is a wasted round trip, paid for in tokens.",
      },
      {
        label: "Two transports, one dispatcher",
        body: "stdio for a local editor and JSON-RPC over POST /mcp for a hosted one, both driven by the same dispatch(). HTTP carries bearer-token or OIDC auth with stdlib-only JWT verification — the algorithm comes from the key rather than from the token, and tokens compare in constant time. Binding past loopback with no auth configured is refused at startup rather than warned about.",
      },
      {
        label: "The token budget is a ceiling, not a hint",
        body: "repo_search clamps any requested budget to 12,000 tokens and then re-measures the rendered result before returning it, so an overshoot cannot pass silently. repo_neighbours stops at 50 rows and says that it truncated; k caps at 50 and hops at 4, because one expensive call on a single event loop would otherwise stall every connected client.",
      },
      {
        label: "Chunks that carry their neighbourhood",
        body: "Roughly one chunk per function or class, cut at about 4,000 characters with eight lines of overlap so nothing is lost at a seam, and each one opens with its callers and its callees. That header is the difference between a model reading a function and a model placing it — and it removes the follow-up fetches that would have cost far more than the header did.",
      },
      {
        label: "Retrieval with citations",
        body: "BM25 lexical scoring with an identifier boost, optionally fused with dense MiniLM vectors, then a one-hop walk across the graph. Every block in the pack carries its file and line range and the reason it is there — seed, or the CALLS edge that pulled it in — so a claim about the code can be checked instead of trusted. Embeddings stay opt-in, so the default path never downloads a 90MB model, and a fusion that quietly degrades to lexical-only says so rather than pretending.",
      },
      {
        label: "Parsing, and where it stops",
        body: "tree-sitter reads real syntax trees for 17 languages, and every other file still lands on the map in its folder. Calls are matched by name: an ambiguous one draws up to five candidate edges each carrying 1/n confidence, same-file definitions win ties, and only a 1.0 is certain. Files over 1.5 MB, binaries, vendor folders and .gitignore'd paths are skipped outright.",
      },
      {
        label: "Incremental builds that stay identical",
        body: "--incremental reuses a cached parse only when both the file hash and the language match, but always recomputes the resolution phase — the global name index, call confidences, inheritance, entrypoints and reach. The output is byte-identical to a full rebuild rather than merely close, which is the only version of that promise worth making.",
      },
      {
        label: "Audit log with redaction by shape",
        body: "One JSON line per tool call to stderr, at none, errors or all. Sensitive values are redacted both by field name and by what they look like, keeping a length and a short fingerprint so two calls can be correlated without the secret ever being written down. Tool output excludes credential-store paths unconditionally, not behind an opt-in flag.",
      },
      {
        label: "Zero graph dependencies",
        body: "Degree counting, the force layout and GraphML generation are pure Python — no networkx. human/ gets a self-contained graph.html that settles its layout in batches across animation frames instead of one blocking loop; agent/ gets JSONL nodes, edges and chunks, an idempotent Cypher loader for Neo4j, and a manifest describing every other file.",
      },
      {
        label: "Shipped every way an agent might reach it",
        body: "pip install repo2graph from PyPI, npx from npm, a published Docker image, uvx --from \"repo2graph[mcp]\" repo2graph-mcp with nothing installed at all, and Srinivasan-78/repo2graph@v1 on the GitHub Marketplace as a workflow step. Releases publish over PyPI Trusted Publishing with OIDC, so there is no long-lived token anywhere to leak.",
      },
      {
        label: "Blast-radius analysis on a pull request",
        body: "The GitHub Action walks the graph outward from the files a PR touches and reports what else depends on them, so a reviewer sees the reach of a change before approving it rather than discovering it in production. It needs no LLM and no API key — the analysis is graph traversal, not inference.",
      },
    ],
    highlights: [
      "An MCP server AI agents talk to directly — five read-only tools over stdio or authenticated HTTP, one command to add in Claude Code, Claude Desktop or Cursor",
      "Token budgets are enforced rather than requested: a 12,000-token ceiling re-measured after rendering, a 50-row neighbour cap, and bounded k and hops",
      "Every retrieved block carries its file and line range and the edge that pulled it in, so an agent's claim about the code is checkable",
      "Chunks ship with their callers and callees in the header, which is what stops a model fetching three more files to understand one function",
      "Dense retrieval is opt-in, so the default install never downloads a 90MB embedding model — and a silent fall back to lexical-only warns instead",
      "Incremental rebuilds are byte-identical to full ones, because only parsing is cached and resolution is always recomputed",
      "HTTP refuses to bind past loopback without auth, JWT verification is stdlib-only, and audit logs redact by shape as well as by field name",
      "Honest about approximation: calls are matched by name with a confidence score, and a missing edge never proves a missing call",
      "Published to PyPI, npm, Docker, the GitHub Marketplace and the MCP Registry, released over OIDC with no stored secrets",
      "MIT licensed, created and maintained by Srinivasan — tree-sitter parsing across 17 languages with no LLM or API key required",
      "It indexes itself: a workflow rebuilds the graph on every push to main and publishes it to a branch",
    ],
    links: [
      { url: "https://pypi.org/project/repo2graph/", label: "Install from PyPI" },
      { url: "https://github.com/Srinivasan-78/repo2graph/blob/main/docs/mcp.md", label: "MCP setup" },
      { url: "https://github.com/marketplace/actions/repo2graph", label: "GitHub Marketplace" },
      { url: "https://github.com/Srinivasan-78/repo2graph", label: "View repo" },
    ],
  },
  {
    slug: "tokenmiser",
    private: false,
    year: 2026,
    group: "AI tooling",
    livery: livery("tokenmiser"),
    featuredOrder: 6,
    repo: "Srinivasan-78/pennywright",
    title: "tokenmiser",
    client: "Platform engineering",
    category: "Developer tooling",
    status: "Active",
    teaser:
      "Fifteen skills that teach Claude Code to spend fewer tokens on the same work, and two scripts that prove whether it actually worked.",
    tags: ["Claude Code", "Token cost", "Measurement"],
    stack: ["Node.js", "Python", "Bash", "Claude Code skills", "Markdown", "JSONL"],
    overview:
      "A model has no memory, so every message re-sends the entire conversation from the beginning. That is what you are billed for, and it means message forty in a long session can cost fifteen times what message one cost even if you only typed \u201cyes, do that\u201d. tokenmiser goes after the size of that pile rather than the length of the reply, which is where most advice stops and where under a tenth of the tokens live. Fifteen Markdown skills each take one contributor to the pile \u2014 the always-on rulebook, the conversation history, the tool output, the reply \u2014 and squeeze it, and a PreToolUse hook cuts the noisiest tool output before it ever gets into the context. Nothing runs in the background, nothing leaves the machine, and every claim it makes is checked against the session logs Claude Code already writes.",
    architecture: [
      {
        label: "The pile, not the reply",
        body: "Each turn re-sends the rulebook, the whole session so far, and everything any tool printed. A single test run that dumped 10,000 lines is not paid for once \u2014 it is re-sent with every message for the rest of the session. That is the trap the whole toolkit is built around.",
      },
      {
        label: "Fifteen skills, one lever each",
        body: "Every skill is a Markdown file of instructions and nothing else, and Claude reads the full file only when you invoke it. They split across the four buckets: context size (audit, compress, tools), history (session, prompt), retrieval and tool output (read, delegate, hooks), and the reply itself (speak, git, model).",
      },
      {
        label: "The filter hook",
        body: "A PreToolUse hook rewrites a noisy command before its output reaches the model: test runners keep failures plus context, builds keep errors, installers keep the tail, git log gets an --oneline head. Anything already piped, redirected or joined with && is left completely alone, because appending a pipe there would change what actually runs.",
      },
      {
        label: "Exit codes survive the filter",
        body: "Every rewritten command ends with exit ${PIPESTATUS[0]} and a one-line marker, so a hidden failure can never read as a pass. Custom rules go in a JSON file rather than the script, an environment variable turns it off for one shell, and the hook ships a --selftest.",
      },
      {
        label: "Measure before you type",
        body: "A report totals the always-on context \u2014 the CLAUDE.md, the settings, the description of every installed skill \u2014 and names what is fat. That number is paid at the start of every session, forever, whether any of it gets used or not.",
      },
      {
        label: "Session accounting",
        body: "The bench script reads the usage the API already reported into the local session logs, deduplicated by request id because Claude Code writes several lines per reply. It compares two runs per turn rather than in total, since a harder task honestly costs more \u2014 totals are not a score.",
      },
    ],
    highlights: [
      "The filter hook is usually the biggest single win, because it removes tokens from every later turn as well as this one",
      "Filtered commands preserve the real exit status, so a quiet failure can never be mistaken for a pass",
      "Bench figures are deduplicated by request id; tools that skip that step report sessions two to three times larger than they are",
      "A change that saves 30% and gets the answer wrong is recorded as a loss \u2014 the results log has a column for saying so",
      "Honest about its own cost: fifteen installed skills advertise roughly 1.5k tokens per session, and status prints your figure",
      "No network call anywhere in the repository, and the installer prints its plan and asks before writing",
      "20 automated smoke tests running in CI on push and PR with zero external network dependencies",
      "Fourteen of the fifteen skills are now vendored into Pennywright, where a router decides which one fires",
    ],
    links: [
      { url: "https://github.com/Srinivasan-78/pennywright/tree/main/tokenmiser", label: "View vendored source" },
      { url: "https://github.com/Srinivasan-78/pennywright", label: "Pennywright" },
    ],
  },
  {
    slug: "pennywright",
    private: false,
    year: 2026,
    group: "AI tooling",
    livery: livery("pennywright"),
    featuredOrder: 5,
    repo: "Srinivasan-78/pennywright",
    title: "Pennywright",
    client: "Platform engineering",
    category: "Developer tooling",
    status: "Active",
    teaser:
      "One front door for a coding agent: it reads what you asked for, works out what kind of work it is, and hands it to the right tool on the belt.",
    tags: ["Claude Code", "Subagents", "Token cost"],
    stack: ["Claude Code skills", "Codex agents", "Rust", "Node.js", "Python", "Bash", "Markdown", "TOML"],
    overview:
      "A utility belt for coding agents, grown out of the seven-phase build loop that started it. `/penny` is the only command you need day to day: it classifies a request from the prompt alone \u2014 no file reads, so routing is effectively free \u2014 and sends it down one of seven lanes, to a build loop, a five-member council, a bounded scout, or just does it when the request is smaller than the ceremony. Underneath sits one principle: an expensive brain plans, cheap hands do the work, and the verbose middle never reaches your context. Work is handed to a subagent whose context is discarded when it finishes, so what a phase reads while exploring a codebase never reaches the main session. The same repo drives Claude Code and Codex.",
    architecture: [
      {
        label: "Hard layer and soft layer",
        body: "The design knows which of its rules are guarantees. `model: haiku` is Haiku, a `tools` allowlist means no write tool exists to call, and `maxTurns` kills a run at its budget \u2014 the harness enforces those. Word caps and \"review the diff, not the summary\" are prose the model follows because the reasoning is given. The expensive guarantees are deliberately put in the hard layer.",
      },
      {
        label: "The front door, seven lanes",
        body: "REFINE sharpens an idea then re-routes, BUILD runs the loop, DECIDE convenes the council, FIND sends a scout, TUNE adjusts the agent rather than the app, DO skips the ceremony, EXPLAIN just answers. The lane is announced in one line so it can be redirected in one word.",
      },
      {
        label: "The test that does the routing",
        body: "Only REFINE versus BUILD is genuinely hard, and it has a sharp test: can three checkable acceptance criteria be written from the request alone, without inventing requirements? A thin request is not a vague one \u2014 \"add CSV export to the reports page\" is BUILD, because convention recovers the criteria and the loop's own gates catch a wrong guess. The router is biased against interrogating someone who was already clear.",
      },
      {
        label: "Refinement that sorts before it asks",
        body: "Gaps are split three ways first: a fact about the repo is scouted rather than asked, anything with an obvious default is assumed and labelled so it can be vetoed at a glance, and only a decision nobody else can make reaches you. Then one round, at most four questions, each with concrete options and a recommendation. The brief must come out sharper and shorter than the conversation that produced it \u2014 and must carry your exact words for error codes, numbers and anything you ruled out.",
      },
      {
        label: "The build loop, gated",
        body: "PLAN, TEST, IMPLEMENT, REVIEW, VERIFY, REMEMBER, IMPROVE \u2014 one subagent each, a gate between every pair, the orchestrator writing no feature code. Phases never talk; everything crosses through a single BUILD_STATE.md, with the baseline sha recorded up front because it is the only thing REVIEW and VERIFY can diff against later. Past ~1500 lines older iteration blocks collapse to their summaries, since by iteration three reading the file whole costs more than the phase did.",
      },
      {
        label: "Two rules the agents cannot talk themselves out of",
        body: "IMPLEMENT may never edit a test to make it pass \u2014 it hands back to TEST and explains which test and why, because editing a test to go green destroys the only evidence the loop has. REVIEW and VERIFY may never touch code at all, not even an obvious one-line fix: fixing it themselves hides the failure from the loop log and from the retro.",
      },
      {
        label: "The council, and its referee",
        body: "Five mandates rather than personalities \u2014 Architect on what the choice forecloses, Skeptic on how it breaks, Pragmatist on the shortest honest path, Operator on the day after, Economist on the maintenance tail nobody counts. Each writes its own file in parallel, capped at 250 words, and must state the strongest argument against its own position. One rebuttal round crosses only a ~40-line digest. A separate referee then separates verified fact from confident assertion and reduces each disagreement to a measurement.",
      },
      {
        label: "The scout",
        body: "One bounded question answered in a throwaway context, returning the answer rather than the files. Haiku, read-only, with no write tool at all, climbing a cheapest-first ladder \u2014 search, then signatures, then a range read, then the whole file only if it is small \u2014 and stopping as soon as it can answer. \"Not found\" is a valid answer, and it is told to report absence rather than widen the search until it finds something.",
      },
      {
        label: "Four tiers, and no subagent on Opus",
        body: "The orchestrator is the one place Opus earns its price; judgment work runs on Sonnet at high effort, craft at medium, and the hands on Haiku. If a subagent seems to need Opus the brief was too vague \u2014 tighten the brief, not the tier. Effort is left unset on Haiku agents deliberately, because the alias has pointed at models that reject the parameter outright and a rejected spawn costs more than the effort setting saves.",
      },
      {
        label: "Savings in order of effect",
        body: "Isolation first and by far the largest, then the PreToolUse hook that rewrites a noisy command before it runs so a 10,000-line log never becomes context, then bounded starts, then retrieval discipline \u2014 and only then model routing, because a Haiku agent carrying 150k tokens costs more than a Sonnet agent carrying 8k.",
      },
      {
        label: "Measured, not assumed",
        body: "A compiled Rust CLI (`pennywright-context` in `rust-cli/`) totals the always-on session load, and a bench script reads usage already written to the session logs, deduplicated by request id because Claude Code writes several lines per reply. Comparisons are per-turn rather than total, since a harder task honestly costs more. Cache read share below ~80% means something is mutating the prompt prefix, and model routing is irrelevant until that is fixed.",
      },
      {
        label: "Diagnosis that reports rather than fixes",
        body: "`/penny-doctor` runs its checks in severity order, and the first section is the one that matters: the failures that make the kit look installed while doing nothing \u2014 an effort override that flattens four tiers into one, a hook on disk that settings.json never references, an unset `$AGENT_KIT` that breaks every script path, a half-pinned agent inheriting an expensive value. It ends with one highest-value fix, not a list.",
      },
    ],
    highlights: [
      "Routing reads the prompt alone \u2014 no file reads, no tool calls \u2014 so picking the lane is effectively free",
      "A subagent's context is thrown away when it finishes, so a long exploration returns as a short report",
      "The expensive guarantees are enforced by the harness, not requested in prose: model, tool allowlist, turn cap, spawn depth",
      "IMPLEMENT cannot edit a test to go green, and REVIEW and VERIFY cannot touch code at all",
      "Every council member must state the strongest case against its own position, and exactly one rebuttal round is allowed",
      "Filtered commands keep the real exit status, so a suppressed failure can never read as a pass",
      "No subagent runs on Opus \u2014 two failed Sonnet attempts still cost less than one Opus subagent on a cold context",
      "Anything expensive to get wrong \u2014 schema migrations, auth, money movement, data deletion \u2014 is explicitly not delegated to a cheap tier",
      "Honest about its own cost: 31 skills (router, build loop, tokenmiser, Ponytail, Anti-Slop, Playwright) advertise always-on frontmatter tokens measured by pennywright-context, and a council spends more than deciding alone",
      "One repo drives both Claude Code and Codex: 14 agents mirrored as Codex TOML, with both model and effort pinned so neither half inherits an expensive default",
      "A maintainer audit script checks tier agreement, agent bounds, Codex pin pairing and dangling reference paths before a commit",
    ],
    links: [
      { url: "https://github.com/Srinivasan-78/pennywright", label: "View repo" },
    ],
  },
  {
    slug: "authormark-watch",
    private: false,
    year: 2026,
    group: "Infra & DevOps tools",
    livery: livery("authormark-watch"),
    featuredOrder: 7,
    repo: "Srinivasan-78/authormark-watch",
    title: "authormark-watch",
    client: "Platform engineering",
    category: "DevSecOps & Automation",
    status: "Active",
    teaser:
      "Cross-repo Rust security scanner, 15-category DevSecOps auditor, SHA-pinned PR transformer, and HMAC-SHA256 webhook server.",
    tags: ["Rust", "DevSecOps", "OSV / Secrets"],
    stack: ["Rust", "GitHub Actions", "OSV API", "REST API", "HMAC SHA-256", "reqwest", "clap"],
    overview:
      "A compiled Rust v3.0.0 CLI and supervisor that continuously audits, secures, and standardizes every repository across the GitHub account. It combines static lockfile CVE scanning against OSV, secret and git-history leak detection, GitHub Actions workflow security auditing, a 15-category engineering scorecard, and a stack-aware PR transformer that opens pull requests with SHA-pinned CI workflows, CodeQL, Dependabot, and governance files. It also ships CI-gated Dependabot auto-merge, snapshot diffing, and an HMAC-SHA256 verified webhook listener.",
    architecture: [
      {
        label: "External cross-repo supervisor",
        body: "Runs standalone outside target repositories (`cargo run` / `watch.sh`), auditing every active repo from the outside so a misconfigured workflow inside a repo can never suppress its own findings.",
      },
      {
        label: "Static dependency CVE checks via OSV",
        body: "Parses `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `requirements*.txt`, `poetry.lock`, `uv.lock`, `go.mod`, and `Cargo.lock`, then batch-queries `api.osv.dev` for known advisories without running untrusted build scripts.",
      },
      {
        label: "Secret, history & workflow scanning",
        body: "Walks tracked files, `.env*` files, and `git log` history for exposed PATs, cloud API keys, private keys, webhooks, and JWTs, while flagging `pull_request_target` head checkouts, unpinned action refs, `write-all` permissions, and script injection.",
      },
      {
        label: "15-category DevSecOps auditor & PR transformer",
        body: "Detects each repo's stack and scores 15 engineering categories (CI/CD, CodeQL, SAST, Secret Scanning, Dependency & Supply-Chain Security, Testing, Governance). In transform mode it opens/updates `chore/authormark-engineering-standards` PRs with SHA-pinned templates and optional Gemini AI insights.",
      },
      {
        label: "CI-gated Dependabot automation",
        body: "Evaluates open Dependabot PRs against CI check status and repository rules, auto-merging clean updates via configurable merge methods while leaving failing or unverified bumps untouched.",
      },
      {
        label: "Consolidated dashboard & HMAC webhook server",
        body: "Writes central `reports/PORTFOLIO_REPORT.md` snapshots with diff tracking, updates a single persistent GitHub dashboard issue in place to avoid alert fatigue, and provides an HMAC-SHA256 verified webhook subcommand (`authormark-watch webhook`).",
      },
    ],
    highlights: [
      "Compiled Rust binary (v3.0.0) with zero runtime dependencies and static CVE checks via OSV",
      "Full secret scanner catches exposed tokens, JWTs, and private keys across tracked trees and git history",
      "15-category DevSecOps scorecard generates stack-aware PRs with SHA-pinned GitHub Actions",
      "Audits workflows for unpinned actions, pull_request_target risks, write-all permissions, and script injection",
      "Single persistent status issue and central Markdown report prevent alert fatigue across repos",
      "Includes CI-gated Dependabot auto-merge, optional Gemini insights, and an HMAC-SHA256 webhook listener",
    ],
    links: [
      { url: "https://github.com/Srinivasan-78/authormark-watch", label: "View repo" },
    ],
  },
  {
    slug: "cairn",
    private: false,
    year: 2026,
    group: "Homelab & offline AI",
    livery: livery("cairn"),
    featuredOrder: 4,
    repo: "Srinivasan-78/cairn",
    title: "Cairn",
    client: "Platform engineering",
    category: "Homelab",
    status: "Active",
    teaser:
      "An offline-first knowledge and education server: Wikipedia, courses, maps, local AI and RAG, with the internet unplugged.",
    tags: ["Offline-first", "Docker", "Self-hosted"],
    stack: ["TypeScript", "AdonisJS", "React", "Rust", "Docker", "Kiwix", "Ollama", "Qdrant"],
    overview:
      "A self-contained knowledge and education server, built as a derivative of Crosstalk Solutions' Project NOMAD under Apache-2.0 and rebranded so none of the upstream marks are reused. A TypeScript AdonisJS/Inertia/React Command Center — backed by a static Rust `cairn-disk-collector` sidecar — installs, configures and updates a set of containerised tools: offline Wikipedia and reference libraries through Kiwix, Khan Academy courses through Kolibri, regional maps through ProtoMaps, a data workbench through CyberChef, local notes, and a local AI chat with document upload and semantic search over Ollama and Qdrant. An internet connection is needed only during install and when you choose to pull new content; after that there is zero telemetry and nothing leaves the box.",
    architecture: [
      {
        label: "Command Center over Docker",
        body: "A management UI and API orchestrate every tool as its own container, handling install, configuration and updates so a deployment is one script rather than a dozen compose files. A Debian-based host is the only requirement; no desktop environment, everything is reached through the browser.",
      },
      {
        label: "Offline by construction",
        body: "Connectivity is tested against 1.1.1.1 first and falls back to endpoints the app already contacts, so a network that blocks Cloudflare is not misread as offline. The check endpoint is overridable by env var or from the UI, and the whole stack runs with the link down.",
      },
      {
        label: "Local AI with retrieval",
        body: "Chat runs against a local Ollama model or any OpenAI-compatible server such as LM Studio, with uploaded documents chunked into Qdrant for semantic search. The model can also be pointed at a separate GPU host without moving the rest of the stack.",
      },
      {
        label: "Supply Depot",
        body: "A one-click catalogue of extra apps — PDF tools, file browser, e-book library, password manager — plus a path to run your own custom containers alongside the managed ones.",
      },
      {
        label: "Auto-updates with a dry run",
        body: "Opt-in updates install only minor and patch versions of the Command Center, inside a configurable window, after a cool-off, and only when pre-flight disk and queue checks pass. An Ace command runs the entire decision pipeline — window wrap, cool-off, prerelease, disk — without ever triggering an update, and the deterministic scenario suite is safe to wire into CI.",
      },
      {
        label: "Open by default",
        body: "There is no authentication: Cairn is meant to be reached without hurdles on a trusted LAN, and access is controlled at the network layer. It is explicitly not built to face the internet.",
      },
    ],
    highlights: [
      "Runs with the internet unplugged — install and content downloads are the only online steps",
      "Zero built-in telemetry; nothing is sent anywhere at runtime",
      "Connectivity check falls back past a blocked 1.1.1.1 instead of declaring the box offline",
      "Auto-update logic has a full dry-run mode and a deterministic scenario suite for CI",
      "Honest about scope: no auth by design, and not intended to be exposed to the internet",
      "Derivative of Project NOMAD (Apache-2.0), with upstream names, domains and services removed per §6",
    ],
    links: [{ url: "https://github.com/Srinivasan-78/cairn", label: "View repo" }],
  },
  {
    slug: "zim-assistant",
    private: true,
    year: "TODO(srini): year",
    group: "Homelab & offline AI",
    livery: livery("zim-assistant"),
    title: "Offline RAG Knowledge Assistant",
    client: "AI & homelab",
    category: "Homelab AI / RAG",
    status: "Archived",
    teaser: "A local chatbot over offline Wikipedia and Arch Wiki, answered by a self-hosted Llama 3.2.",
    tags: ["Local LLM", "RAG", "Self-hosted"],
    stack: ["Python", "FastAPI", "Ollama", "Llama 3.2", "Streamlit", "Kiwix", ".zim archives", "Batch", "Self-hosted"],
    overview:
      "A local chatbot over offline Wikipedia and Arch Wiki snapshots, built with FastAPI, Ollama running Llama 3.2, and Streamlit. The .zim archives are served locally through Kiwix, retrieval runs over them, and generation runs on the same box — so both halves of RAG are self-hosted. What you end up with is a knowledge assistant that keeps working happily with the internet unplugged, with no API key, no per-token bill, and nothing leaving the machine.",
    architecture: [
      {
        label: "Archive layer",
        body: "Kiwix serves the .zim files locally, which turns an offline Wikipedia and Arch Wiki snapshot into something you can search in full.",
      },
      {
        label: "Retrieval & API layer",
        body: "A FastAPI service sits over the archives, turning a question into a retrieval against the local corpus and handing the model only the passages that matter — the same bounded-context discipline that drives repo2graph, applied to prose instead of code.",
      },
      {
        label: "Local inference",
        body: "Ollama runs Llama 3.2 on the same hardware, so generation is local too. No request leaves the box and there is no per-token cost to think about while iterating.",
      },
      {
        label: "Interface",
        body: "A Streamlit front end for conversational querying, with a Windows batch launcher that brings the whole stack up in one go.",
      },
    ],
    highlights: [
      "Fully offline RAG: retrieval and generation both run locally, with the internet unplugged",
      "Self-hosted Llama 3.2 through Ollama — no API key and no per-token bill",
      "FastAPI retrieval layer over offline Wikipedia and Arch Wiki .zim archives",
      "Streamlit interface for conversational querying",
      "Runs on ordinary homelab hardware",
      "One command starts the whole stack",
    ],
    /* No public link — consolidated inside the private personal-tools repository. */
    links: [],
  },
  {
    slug: "simple-actions",
    private: true,
    year: "TODO(srini): year",
    group: "Infra & DevOps tools",
    livery: livery("simple-actions"),
    title: "GitHub Actions Snippets",
    client: "CI/CD & packaging",
    category: "Pipelines",
    status: "Archived",
    teaser:
      "Reusable GitHub Actions templates that build, sign and release Windows and Linux installers.",
    tags: ["Actions", "Signing", "Release"],
    stack: ["GitHub Actions", "Self-hosted runners", "MSBuild", "Code signing", "dpkg", "Batch"],
    overview:
      "A library of GitHub Actions workflow templates for building, signing, packaging and cleaning up release artifacts on Windows and Linux runners. It is the scaffolding that gets a desktop project shipping proper releases on day one.",
    architecture: [
      {
        label: "Build stage",
        body: "Runs on a Windows runner: NuGet restore, MSBuild, then building the installer.",
      },
      {
        label: "Signing stage",
        body: "Kept on a self-hosted runner so signing keys stay entirely under your own control. That split is the whole reason the pipeline is composite rather than a single job.",
      },
      {
        label: "Publish stage",
        body: "Pushes the signed output out as a GitHub release.",
      },
      {
        label: "Cleanup stage",
        body: "Clears the intermediate artifacts once the release is published, so storage stays lean build after build.",
      },
    ],
    highlights: [
      "Signing keys stay on infrastructure you own",
      "Windows and Linux packaging in one set of templates",
      "Artifact cleanup is part of the pipeline itself",
    ],
    /* No public link — consolidated inside the private devops-toolkit repository. */
    links: [],
  },
  {
    slug: "doc2md-action",
    private: false,
    year: 2026,
    group: "AI tooling",
    livery: livery("doc2md-action"),
    featuredOrder: 3,
    repo: "Srinivasan-78/devshed",
    title: "doc2md-action",
    client: "CI/CD & packaging",
    category: "Actions",
    status: "Active",
    teaser:
      "Turns PDFs, Office files and scans into Markdown \u2014 as a GitHub Action on every push, or in your browser with nothing uploaded.",
    tags: ["Actions", "OCR", "Markdown"],
    stack: ["GitHub Actions", "Python", "Tesseract OCR", "LibreOffice", "tesseract.js", "pdf.js", "Markdown"],
    overview:
      "AI tools and code search cannot read a PDF or a spreadsheet — they read text. This does the reading and leaves behind Markdown that anyone, or anything, can open. Point the Action at a folder of documents and it converts them on every push; or open the browser version, drop files straight in, and get the same Markdown back without committing anything anywhere.",
    architecture: [
      {
        label: "Per-format routing",
        body: "PDFs give up their text per page; Word, PowerPoint and HTML become headings, paragraphs and lists; Excel and CSV become one Markdown table per sheet. Legacy .doc, .xls and .ppt go through LibreOffice into the modern format first.",
      },
      {
        label: "OCR fallback",
        body: "A PDF page holding almost no extractable text is treated as a scan, rendered at the configured DPI and read with Tesseract. Whichever version has more text wins, so a page that did have text loses nothing to the attempt.",
      },
      {
        label: "Browser version",
        body: "The same conversion runs entirely in the tab, served from GitHub Pages. Files are read with the File API and never leave the machine — there is no upload endpoint, because a static host has nothing to upload to.",
      },
      {
        label: "Batch in the browser",
        body: "A dropped folder or .zip converts at once in a worker pool sized from the machine's core count, with a matching pool of OCR workers. Results are held as Blobs so a big batch never fills the JS heap, and folder structure survives into the downloaded zip.",
      },
      {
        label: "Token trimming",
        body: "Compact mode drops blank lines and the headers and footers repeated on every page, and the run reports total tokens and the percentage saved.",
      },
      {
        label: "Traceability and failures",
        body: "Every output file opens with a header naming the document it came from, and a manifest records page counts and whether OCR was needed. One unreadable document is counted as failed and everything else still converts, unless you ask the job to fail on error.",
      },
    ],
    highlights: [
      "Scanned pages picked up by OCR without being asked",
      "A browser version that converts locally, with nothing uploaded",
      "Whole folders and zips at once, on as many cores as the machine has",
      "One merged file when you want to paste a whole document set into a model",
      "A header on every output and a manifest, so any sentence traces back to its source",
    ],
    demo: "https://srinidevops.com/devshed/doc2md-action/site/",
    links: [
      { url: "https://srinidevops.com/devshed/doc2md-action/site/", label: "Convert a file" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/doc2md-action", label: "View repo" },
    ],
  },
  {
    slug: "wix-installer-template",
    private: true,
    year: "TODO(srini): year",
    group: "Infra & DevOps tools",
    livery: livery("wix-installer-template"),
    title: "WiX Installer Template",
    client: "CI/CD & packaging",
    category: "Packaging",
    status: "Reference",
    teaser: "A WiX scaffold that turns a build output into a signed MSI, shortcuts and all.",
    tags: ["WiX", "MSI", "MSBuild"],
    stack: ["WiX Toolset v3", "MSBuild", "Heat harvesting", "MSI", "XML"],
    overview:
      "A reusable WiX Toolset scaffold that turns a desktop app build into a Windows MSI. Directory layout, shortcuts, localization and upgrade handling are already wired up, so a new project starts from a working scaffold.",
    architecture: [
      {
        label: "Component harvesting",
        body: "Heat harvests the published build output into components automatically, so the manifest stays correct as the project grows.",
      },
      {
        label: "Install layout",
        body: "Directory structure, shortcuts and localization are set up front and reused.",
      },
      {
        label: "Upgrade handling",
        body: "Upgrade logic is in from the start, so every later version replaces the last one cleanly.",
      },
    ],
    highlights: [
      "Manifests stay accurate on their own",
      "Upgrade path is right from the first release",
      "Drops into any MSBuild desktop project",
    ],
    /* No public link — consolidated inside the private devops-toolkit repository. */
    links: [],
  },
  {
    slug: "brainrot-study",
    private: false,
    year: 2026,
    group: "AI tooling",
    livery: livery("brainrot-study"),
    featuredOrder: 12,
    repo: "Srinivasan-78/devshed",
    title: "Study Brainrot Generator",
    client: "CI/CD & packaging",
    category: "Automation",
    status: "In progress",
    teaser: "Type in a topic and get back a finished short-form study video: script, voiceover, render.",
    tags: ["Actions", "FFmpeg", "TTS"],
    stack: ["GitHub Actions", "Python", "FFmpeg", "edge-tts", "google-genai", "openai", "DeepSeek"],
    overview:
      "Type a topic into a workflow input and finished short-form study videos come back: researched, scripted, narrated, captioned and cut to phone shape. Four stages hand work to each other as files in a build folder rather than talking directly, so any one of them can be rerun or replaced on its own. GitHub Actions is the entire runtime — nothing is installed, nothing is hosted, and the machine disappears when the run ends.",
    architecture: [
      {
        label: "Research",
        body: "Takes the top three real Wikipedia articles, discarding disambiguation pages, and fits them into a 15,000-character budget by equal shares, shortest first, handing unused space back. Otherwise one enormous article crowds the other two out entirely.",
      },
      {
        label: "Script generation",
        body: "Asks for twelve chunks of 25 to 35 words under a strict-JSON contract, working down a ranked list of the Gemini models that are actually free today and falling back to DeepSeek. A quota or missing-model error moves to the next one; a bad key stops immediately, because retrying will never fix it.",
      },
      {
        label: "Validation before trust",
        body: "The script has to parse, hold 6 to 16 chunks, and keep every chunk non-empty and under 60 words — a hand-written script goes through exactly the same gate. A bad one fails here rather than five minutes later inside a finished video.",
      },
      {
        label: "Voice and word timings",
        body: "edge-tts narrates each chunk and returns the start and length of every spoken word. The newer conversational voices return none at all, so the run measures the audio with ffprobe and shares the time out by word length instead, and says so in the log.",
      },
      {
        label: "Captions and cut",
        body: "Word timings become karaoke subtitle tags, three words to a line, with a timer covering the silence before each word — without it the highlight drifts ahead of the voice and the error compounds along the line. FFmpeg burns them into background footage scaled and cropped to 1080×1920, with padding silence and loudness normalisation.",
      },
      {
        label: "Packing and background continuity",
        body: "Chunks are packed into videos up to 55 seconds and never cut in half, so no video ends mid-sentence. Background clips play as one continuous timeline across segments, seeked with the trim filter on a rotated playlist because seeking the concat demuxer silently drops frames.",
      },
    ],
    highlights: [
      "Runs entirely on GitHub Actions: no install, no hosting, no video editor",
      "Stages talk through files, so any one of them can be rerun alone",
      "Model failover ranked by which free models actually have quota today",
      "Caption timing pays for the silences, so it stays locked to the voice",
      "Typed workflow input never reaches the shell: passed as an environment variable and pattern-checked",
    ],
    links: [
      { url: "https://srinidevops.com/devshed/panels/brainrot.html", label: "Open panel" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/study-brainrot-generator", label: "View repo" },
    ],
  },
  {
    slug: "minecraft-server-setup",
    private: false,
    year: 2026,
    group: "Homelab & offline AI",
    livery: livery("minecraft-server-setup"),
    featuredOrder: 11,
    repo: "Srinivasan-78/devshed",
    title: "Minecraft Server GitOps",
    client: "CI/CD & packaging",
    category: "GitOps",
    status: "Active",
    teaser:
      "A game server run entirely by editing text files: push to main, and a robot backs up, deploys and verifies.",
    tags: ["GitOps", "Actions", "systemd"],
    stack: ["GitHub Actions", "Bash", "systemd", "SSH / rsync", "Linux", "PaperMC"],
    overview:
      "A Minecraft server that runs 24/7 on an ordinary Linux box and is administered without ever logging into it. The repository is the source of truth: difficulty, whitelist, ops, memory and game version are files in config/, and a push to main is the deployment. GitHub Actions is the only moving part on the GitHub side — a fresh runner loads a deploy key, rsyncs the repo across, backs the world up, applies the change and checks the service came back. The host stays a completely normal machine, so it can be any cloud VM, VPS or Pi you can SSH into.",
    architecture: [
      {
        label: "The repo is the server",
        body: "config/ holds server.env, server.properties, ops.json, whitelist.json and banned-players.json. Whatever those files say is what the host ends up running, so every change has an author, a date and a revert — and drift on the box loses the argument.",
      },
      {
        label: "Three workflows, one shared start",
        body: "provision, deploy and backup all begin with the same composite action: write the deploy key and rsync the repo. They share a concurrency group so only one may touch the machine at a time — two runners restarting the server at once would be a mess.",
      },
      {
        label: "Backup before touching anything",
        body: "The deploy takes a world archive first, then swaps the jar, syncs config and restarts. A change that turns out to be a bad idea always has yesterday's world sitting behind it.",
      },
      {
        label: "A backup that isn't corrupt",
        body: "You cannot tar a live world mid-write, so backup.sh sends save-off and save-all flush into the running server, waits, archives, then save-on — under a shell trap, so saving is switched back on even if the archive step dies. Seven archives are kept.",
      },
      {
        label: "Version switching by symlink",
        body: "server.jar is a symlink into jars/, and old jars are never deleted. Upgrading is one line of server.env; rolling back is reverting that line. Download URLs are resolved from Mojang's manifest or PaperMC's API, skipping any build with a pre-release marker so `latest` never lands friends on a beta.",
      },
      {
        label: "Clean shutdowns",
        body: "run.sh holds the console FIFO open with sleep infinity, because a server that reads EOF on stdin decides the operator has left and quits. It also traps SIGTERM and types `stop` into the console instead of letting Java die mid-save, with 180 seconds allowed for it.",
      },
      {
        label: "Least privilege on the host",
        body: "The service runs as a dedicated no-login user under NoNewPrivileges, ProtectHome, ProtectSystem=full and a single ReadWritePaths, restarting on failure. The deploy user gets a sudoers file listing named scripts rather than blanket root.",
      },
    ],
    highlights: [
      "Administered entirely through pull requests and pushes — nobody SSHes in to change a setting",
      "Every deploy backs up first, and provisioning is idempotent, so re-running it is never destructive",
      "The placeholder UUIDs deliberately fail the deploy, rather than quietly shipping a server nobody can op",
      "Nothing GitHub-specific is installed on the host: any Debian-family box you can SSH into works",
      "Honest about the trade: port 22 must stay open to the internet because runners have no fixed IPs, and push access to main is effectively root",
    ],
    links: [
      { url: "https://srinidevops.com/devshed/panels/minecraft.html", label: "Open panel" },
      { url: "https://github.com/Srinivasan-78/devshed/tree/main/minecraft-server-gitops", label: "View repo" },
    ],
  },
  {
    slug: "pi-image-tools",
    private: true,
    year: "TODO(srini): year",
    group: "Hardware & imaging",
    livery: livery("pi-image-tools"),
    title: "Pi Image Tools (Unified Monorepo)",
    client: "Hardware & imaging",
    category: "Hardware",
    status: "Active",
    teaser:
      "Unified Raspberry Pi appliance pipeline: disk benchmarking, unattended multi-reboot bootstrapping, Matter Test Harness provisioning, and compressed image generation with auto-expansion.",
    tags: ["Raspberry Pi", "Bash", "Appliance Imaging"],
    stack: ["Bash", "Raspberry Pi", "Ubuntu Server", "Docker", "Matter / CHIP", "dcfldd", "PiShrink", "sysctl IPv6"],
    overview:
      "A complete, four-stage appliance engineering suite that turns a stock Raspberry Pi running 64-bit Ubuntu into a certified, reproducible, production-ready system image. It unifies storage throughput benchmarking, an unattended multi-reboot bootstrap engine, comprehensive Matter (CHIP) Test Harness provisioning, and filesystem-level partition shrinking into a single, cohesive workflow. The pipeline runs end-to-end without manual intervention, surviving intermediate system restarts and outputting an auto-expanding, compressed .img ready for immediate mass flashing.",
    architecture: [
      {
        label: "Stage 1: Storage throughput benchmark (bench/)",
        body: "Sweeps 18 block sizes between 512 B and 64 MB using dd_test.sh, systematically clearing the kernel page cache (echo 3 > /proc/sys/vm/drop_caches) before every pass to pinpoint the fastest transfer rate for the target card reader.",
      },
      {
        label: "Stage 2: Unattended bootstrap engine (automation/)",
        body: "Survives multiple machine reboots via an idempotent sentinel block in ~/.bashrc. Upon system restart, control.sh resumes execution of single_script.sh automatically, self-deleting upon final completion to leave clean user logins.",
      },
      {
        label: "Stage 3: Matter appliance provisioning (matter-image/)",
        body: "Deploys the full CSA Matter Test Harness: configures wpa_supplicant services, kernel modules (ip6table_filter), and IPv6 router advertisement sysctls (accept_ra=2) essential for Thread border router communication, then builds Docker containers and syncs PAA certificates.",
      },
      {
        label: "Stage 4: Capture & partition compaction (shrink/)",
        body: "Uses dcfldd to snapshot the physical SD card (/dev/mmcblk0), then invokes pishrink.sh to shrink the ext4 root filesystem to its true data boundary via resize2fs, truncate unallocated sectors, and compress the image with gzip.",
      },
      {
        label: "Stage 5: First-boot auto-expansion hook",
        body: "Injects an expansion trigger into /etc/rc.local inside the shrunken image so that upon first boot on any physical SD card (32 GB, 64 GB, or 128 GB), the partition silently resizes to fill the storage medium.",
      },
    ],
    highlights: [
      "Consolidates four standalone imaging and benchmarking utilities into one unified repository",
      "Survives two full machine reboots completely unattended via ~/.bashrc sentinel orchestration",
      "Automates low-level networking: IPv6 sysctls, Thread border routing flags, and wpa_supplicant services",
      "Cuts raw card backups down to compressed distribution archives",
      "Auto-expanding first-boot hook guarantees zero manual partition resizing for end users",
    ],
    /* Internal hardware appliance repository; detail page presents contact CTA */
    links: [],
  },
  {
    slug: "matter-test-harness-image-builder",
    private: true,
    year: "TODO(srini): year",
    group: "Hardware & imaging",
    livery: livery("matter-test-harness-image-builder"),
    title: "Matter Test Harness Image Builder",
    client: "Hardware & imaging",
    category: "Hardware",
    status: "Archived",
    teaser: "Turns a bare Pi into a certified Matter test harness, then images the finished SD card.",
    tags: ["Bash", "Matter", "Raspberry Pi"],
    stack: ["Bash", "Raspberry Pi", "Ubuntu 22.04", "Docker", "Matter / CHIP", "PiShrink"],
    overview:
      "Bash automation that takes a Raspberry Pi running Ubuntu 22.04 and turns it into a complete Matter (CHIP) Test Harness. It then makes a compressed, distributable image of the finished SD card, so setting up the next machine is a single flash.",
    architecture: [
      {
        label: "Dependency install",
        body: "Installs Docker, Poetry and the rest of the system dependencies the harness needs on a clean Ubuntu 22.04 Pi.",
      },
      {
        label: "Harness build",
        body: "Clones and builds the chip-certification-tool harness on the device itself.",
      },
      {
        label: "Imaging",
        body: "Images the live SD card with dcfldd, capturing the fully provisioned environment exactly as it stands.",
      },
      {
        label: "Shrink",
        body: "PiShrink compresses the result down to a size you can share easily.",
      },
    ],
    highlights: [
      "A certification environment reduced to one flash",
      "Captures the fully built state, ready to flash",
      "PiShrink keeps the image a sane size",
      "Integrated as the matter-image/ provisioning module in the unified pi-image-tools suite",
    ],
    /* No public link — consolidated inside the private personal-tools repository. */
    links: [],
  },
  {
    slug: "imgautomation",
    private: true,
    year: "TODO(srini): year",
    group: "Hardware & imaging",
    livery: livery("imgautomation"),
    title: "Pi Image Build Automation",
    client: "Hardware & imaging",
    category: "Hardware",
    status: "Archived",
    teaser: "The unattended bootstrap half of the imaging pipeline. It picks itself back up after every reboot.",
    tags: ["Bash", "Bootstrap", "Unattended"],
    stack: ["Bash", "Raspberry Pi", "Auto-start hooks", "Git automation"],
    overview:
      "The bootstrap half of the imaging pipeline. It takes a plain Ubuntu Pi and gets it to the point where the image builder can take over, entirely on its own. That is the clever part, because the process spans several reboots.",
    architecture: [
      {
        label: "Repo staging",
        body: "Clones the build repo onto an attached external disk rather than the SD card, which keeps the card pristine for imaging.",
      },
      {
        label: "Reboot survival",
        body: "Installs a login hook so the build picks up again after a reboot. That hook is what makes the run genuinely unattended.",
      },
      {
        label: "Handoff",
        body: "Hands over to the main image-builder orchestrator once the machine is in a known state.",
      },
    ],
    highlights: [
      "Carries straight through the reboots a Pi provisioning run needs",
      "Build artifacts stay off the card being imaged",
      "Clean handoff to the image builder",
      "Integrated as the automation/ unattended bootstrap engine in the unified pi-image-tools suite",
    ],
    /* No public link — consolidated inside the private personal-tools repository. */
    links: [],
  },
  {
    slug: "azure-pipeline-trigger",
    private: true,
    year: "TODO(srini): year",
    group: "Infra & DevOps tools",
    livery: livery("azure-pipeline-trigger"),
    featuredOrder: 14,
    title: "Azure Pipeline Trigger",
    client: "CI/CD & packaging",
    category: "Pipelines",
    status: "Active",
    teaser:
      "One button in GitHub starts an Azure DevOps release, streams its logs back, and records the result.",
    tags: ["Actions", "Azure DevOps", "Datadog"],
    stack: ["GitHub Actions", "Azure DevOps REST API", "Bash", "curl", "jq", "Datadog"],
    overview:
      "GitHub and Azure DevOps do not talk to each other, so promoting a release meant leaving one tab, finding the right pipeline in the other, remembering the right parameters, and then refreshing a page until it finished. This is the telephone line between them: a dispatch form with three dropdowns triggers the Azure pipeline over its REST API, then polls it and copies its logs into the GitHub run as they appear. Success or failure is shipped to Datadog, so months later there is still an answer to which version went where, and whether it worked.",
    architecture: [
      {
        label: "A form instead of a runbook",
        body: "Direction, version and service are workflow_dispatch inputs, two of them dropdowns, so a subscription name cannot be typo'd. All three are handed to the pipeline as templateParameters and the run title repeats them, which makes a list of past runs readable at a glance.",
      },
      {
        label: "Trigger, then verify",
        body: "One POST starts the run. The step checks the HTTP status as well as the returned id, because a 401 with an error body and a successful run both come back as JSON — only one of them has an id, and neither is an exception.",
      },
      {
        label: "Pulling logs that are not pushed",
        body: "Azure DevOps does not stream logs out, so scripts/stream-ado-logs.sh polls the timeline API every 15 seconds and streams records by maintaining an ID seen-list, with a final drain pass ensuring trailing lines are never lost.",
      },
      {
        label: "Credentials never in the script",
        body: "The PAT and pipeline id arrive as step env vars rather than being interpolated into the shell, and the trigger call is silent — an earlier verbose curl printed the Basic auth header, which GitHub's secret masking cannot catch because the base64 is not the secret it was given.",
      },
      {
        label: "A bounded wait",
        body: "The poll loop has a timeout, so a wedged pipeline fails the job with that reason instead of holding a runner for six hours until GitHub kills it.",
      },
      {
        label: "The result outlives the run",
        body: "Status, timestamp, service, version and the GitHub run id go to Datadog at the end, and a failed deployment exits non-zero so the GitHub run is red too.",
      },
    ],
    highlights: [
      "One button: no second tab, no remembering pipeline parameters",
      "Azure's logs appear inside the GitHub run while it is still going",
      "A run that fails in Azure fails in GitHub — the two never disagree",
      "Secrets travel through env, never through string interpolation into a shell",
      "Honest about the cost: polling keeps a runner alive for the whole deployment",
    ],
    /* No public link — consolidated inside the private devops-toolkit repository. */
    links: [],
  },
  {
    slug: "pi-image-shrink",
    private: true,
    year: "TODO(srini): year",
    group: "Hardware & imaging",
    livery: livery("pi-image-shrink"),
    title: "Pi Image Shrink",
    client: "Hardware & imaging",
    category: "Hardware",
    status: "Archived",
    teaser:
      "Cuts a Raspberry Pi backup image down to the space actually used, and grows it back on first boot.",
    tags: ["Bash", "Raspberry Pi", "Imaging"],
    stack: ["Bash", "Raspberry Pi", "ext4 / resize2fs", "losetup", "gzip / xz"],
    overview:
      "A raw copy of a 64 GB card is a 64 GB file even when only 8 GB is in use, because dd copies the empty space too. This shrinks the filesystem and the partition to what is actually there, then plants a first-boot hook that expands it again to fill whatever card it lands on. It is the step that makes an image small enough to publish, and it is the piece the Matter harness image builder hands its output to.",
    architecture: [
      {
        label: "Shrink",
        body: "Checks the filesystem, resizes it to its minimum, then moves the partition end to match. Getting that end offset right is the whole job — one sector out and the image will not mount.",
      },
      {
        label: "Grow back on first boot",
        body: "A hook added inside the image expands the filesystem the first time it starts, so a shrunk image is not a smaller machine, just a smaller file.",
      },
      {
        label: "Compression",
        body: "Optionally gzip or xz the result, in parallel where the tool supports it, since a mostly-empty image compresses extremely well.",
      },
      {
        label: "Refusing the wrong target",
        body: "The script tests that it was handed a regular file, so pointing it at a block device like /dev/sda fails immediately rather than halfway through resizing a live disk.",
      },
    ],
    highlights: [
      "A 64 GB card becomes a file you can actually upload",
      "Expands itself on first boot, so nothing is lost by shrinking",
      "Refuses a block device rather than damaging one",
      "Distinct exit codes per failure, so a build script can tell what went wrong",
      "Integrated as the shrink/ compaction engine in the unified pi-image-tools suite",
    ],
    /* No public link — consolidated inside the private personal-tools repository. */
    links: [],
  },
  {
    slug: "local-photo-browser",
    private: true,
    year: "TODO(srini): year",
    group: "Homelab & offline AI",
    livery: livery("local-photo-browser"),
    title: "Local Photo Browser",
    client: "Utilities",
    category: "Utility",
    status: "Active",
    teaser:
      "Index a photo folder onto a USB drive, then browse it in an Apple-Photos-style grid that runs entirely in the browser.",
    tags: ["Local-first", "SQLite", "Ollama"],
    stack: ["Node.js", "node:sqlite", "sharp", "sql.js (WASM)", "Ollama", "WebP"],
    overview:
      "A two-part photo browser that never touches the internet at runtime. A Node.js CLI scans a source folder, reads EXIF, builds WebP thumbnails, optionally captions and tags each image with a local Ollama vision model, and writes everything to a portable .photoapp/ folder — SQLite plus thumbnails — on a USB drive. A dependency-free static viewer copied to the drive root reads that SQLite file in the browser through sql.js and gives an Apple-Photos-style grid with filters, sorting and a lightbox. Everything on the drive uses relative paths, so it works mounted at any drive letter.",
    architecture: [
      {
        label: "Indexer and viewer, no server",
        body: "The CLI produces the data; the viewer is HTML, CSS, JS and a sql.js WASM blob. The viewer makes zero network requests after load — queries run locally in WASM — and works from file:// or a bundled zero-dependency serve.js built on Node stdlib alone.",
      },
      {
        label: "Built-in SQLite, no build step",
        body: "Storage is the node:sqlite module, so there is no native compile: sharp ships prebuilt binaries and heic-convert is a pure-JS HEIF fallback. Requires Node 22.5 or newer.",
      },
      {
        label: "Resumable and content-addressed",
        body: "Every file is committed to SQLite before the next starts, so Ctrl+C and re-run is safe. Unchanged files are skipped on path plus mtime plus size without re-hashing; moved or duplicated content is matched on SHA-256 and reuses the existing thumbnails and row.",
      },
      {
        label: "Tagging is optional and local",
        body: "With a model configured, each image gets a caption and tags from Ollama over localhost; --skip-tagging does EXIF and thumbnails only, which is the recommended first pass. The only step that ever needs the internet is the one-time npm install.",
      },
      {
        label: "Fault-tolerant scan",
        body: "Corrupt files are logged to a scan_errors table and skipped rather than crashing the batch. Formats cover JPEG, PNG, HEIC, WebP, TIFF and RAW, with RAW decoded from its embedded preview.",
      },
      {
        label: "Viewer that scales",
        body: "A windowed grid stays smooth on large libraries, with date-range, format and tag filters read from the database, sortable by date taken, date added or filename, and a lightbox showing the 1200px preview with caption, tags and EXIF.",
      },
    ],
    highlights: [
      "No backend anywhere — the viewer runs from file:// and queries SQLite in WASM",
      "SQLite is the built-in node:sqlite module, so there is no native build step",
      "Indexing is resumable and deduplicates moved or copied photos on SHA-256",
      "AI captions and tags are optional and come from a local Ollama model over localhost",
      "Everything on the USB uses relative paths, so it works at any mount point",
      "The only online step is the one-time npm install; nothing else touches the network",
    ],
    /* No public link — the repository is private. */
    links: [],
  },
  {
    slug: "speedtestdd",
    private: true,
    year: "TODO(srini): year",
    group: "Hardware & imaging",
    livery: livery("speedtestdd"),
    title: "dd Block-Size Benchmark",
    client: "Utilities",
    category: "Benchmark",
    status: "Archived",
    teaser: "Sweeps dd block sizes from 512B to 64MB to find the fastest one for this disk.",
    tags: ["Bash", "dd", "I/O"],
    stack: ["Bash", "dd", "I/O benchmarking", "Cache-aware"],
    overview:
      "Works out the best dd block size for a given machine by sweeping from 512 B up to 64 MB and reporting throughput at each step. Worth running before you image or clone a drive, so the copy runs at the block size that suits it.",
    architecture: [
      {
        label: "Sweep",
        body: "Runs dd across the whole block-size range and records throughput at each step.",
      },
      {
        label: "Cache handling",
        body: "Clears the kernel page cache between runs, so every number reflects real disk I/O and you can trust the winner.",
      },
      {
        label: "Report",
        body: "Prints throughput per block size, so the right value for that particular machine and disk is obvious.",
      },
    ],
    highlights: [
      "Cache-aware, so you can trust every number",
      "Answers one narrow question properly",
      "Run it once before a long imaging job",
      "Integrated as the bench/ throughput benchmark module in the unified pi-image-tools suite",
    ],
    /* No public link — consolidated inside the private personal-tools repository. */
    links: [],
  },
];

export function projectBySlug(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

/* Upstream repositories I do not own, where a fix or a feature I wrote was
   sent back as a pull request. Kept separate from PROJECTS because these are
   contributions to other people's codebases, not things I built. `url` is
   omitted when the upstream repository is private, the same rule PROJECTS
   follows — a link that 404s for a visitor is worse than no link. */
export type Contribution = {
  /* Where the upstream lives; decides which API reports its state. */
  host: "github" | "gitlab";
  repo: string;
  project: string;
  description: string;
  stack: string[];
  pr: {
    title: string;
    number: number;
    /* Read from data/github.json (the host's own API at build time), never
       typed in here. Null when the upstream is private or the snapshot has
       no record, in which case no state badge is shown. Nothing on the
       site calls a change "merged" unless this says so. */
    state: UpstreamState | null;
    summary: string;
  };
  url?: string;
};

/* The change's reference in its host's own notation: GitLab numbers merge
   requests "!11008", GitHub numbers pull requests "#3145". Every surface
   uses this so the two never drift apart. */
export function changeKind(c: Contribution): "MR" | "PR" {
  return c.host === "gitlab" ? "MR" : "PR";
}
export function changeRef(c: Contribution): string {
  return `${changeKind(c)} ${c.host === "gitlab" ? "!" : "#"}${c.pr.number}`;
}

export const CONTRIBUTIONS: Contribution[] = [
  {
    host: "gitlab",
    repo: "wireshark/wireshark",
    project: "Wireshark",
    description: "Windows installer for THREAD protocol inspection, packaged with WiX.",
    stack: ["THREAD Protocol", "WiX Toolset", "GitLab CI", "C/C++"],
    pr: {
      title: "Thread: Adding support for v1.2 and 1.3",
      number: 11008,
      state: upstreamState("gitlab", "wireshark/wireshark", 11008),
      summary: "Windows installer for THREAD protocol inspection, packaged with WiX.",
    },
    url: "https://gitlab.com/wireshark/wireshark/-/merge_requests/11008",
  },
  {
    host: "github",
    repo: "Pumpkin-MC/Pumpkin",
    project: "Pumpkin",
    description:
      "A Minecraft server written from scratch in Rust — an open-source, drop-in alternative to the vanilla Java server, built for lower memory use and faster ticks.",
    stack: ["Rust", "Tokio", "Minecraft protocol"],
    pr: {
      title: "fix(net): honor movement lock for vehicle movement",
      number: 3145,
      state: upstreamState("github", "Pumpkin-MC/Pumpkin", 3145),
      summary:
        "The server enforced the per-player movement lock — used to hold a player still during dialogues and cutscenes — in the on-foot position handlers, but applied client-sent vehicle positions unconditionally, so a locked player could still drive a boat, minecart or horse anywhere. The patch rejects the packet and teleports the client back to the server-side position, mirroring what the on-foot handlers already do.",
    },
    url: "https://github.com/Pumpkin-MC/Pumpkin/pull/3145",
  },
  {
    host: "github",
    repo: "Jayanth-KM/AITrading",
    project: "AITrading",
    description:
      "A private algorithmic-trading toolkit that scans market data and manages simulated positions. I contribute to it through a fork.",
    stack: ["Python", "pandas", "yfinance"],
    pr: {
      title: "Free near-real-time price overlay for market data",
      number: 15,
      /* Private upstream: no link and no state badge. */
      state: null,
      summary:
        "Reworked the market-data cache to source from the live-price feed and cut the intraday TTL from 60s to 15s, so scanners act on fresher quotes. Live exit-price lookups now try the real-time price first and fall back to the one-minute bar only when it is unavailable.",
    },
    /* Upstream repository is private — no public link. */
  },
];


