/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "export",
  /* Every route is a folder with an index.html (/on-track/index.html), so
     GitHub Pages serves it without a redirect and hash links resolve. */
  trailingSlash: true,
  images: { unoptimized: true },
  /* `agentUpgrade` records that the 16.4.6 security update was applied
     through `next upgrade --agent=security`, so the build stops nagging
     about the advisory it already carries the fix for. */
  experimental: { agentUpgrade: "security" },
  /* The pit radio line (PROMPT.md §11) names the build. CI sets GITHUB_SHA. */
  env: { NEXT_PUBLIC_BUILD_SHA: (process.env.GITHUB_SHA ?? "dev").slice(0, 7) },
  // srinivasan-78.github.io is a *user* page — it serves at the domain
  // root, so no basePath/assetPrefix is needed. If this ever moves to a
  // project repo (username.github.io/repo-name), set both to "/repo-name".
};

export default nextConfig;
