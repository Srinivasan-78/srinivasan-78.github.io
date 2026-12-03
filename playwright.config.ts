import { defineConfig, devices } from "@playwright/test";

/* Browser tests for the built site (PROMPT.md §17). They run against the
   static export in out/, served the way the host serves it:

     npm run build && npm test

   WebKit runs in CI, where `playwright install webkit` is part of the job;
   locally it runs when PW_WEBKIT=1 is set. */
const webkit = Boolean(process.env.CI || process.env.PW_WEBKIT);
const GL = { launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } };

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://127.0.0.1:4179", trace: "retain-on-failure", serviceWorkers: "block" },
  webServer: { command: "npx tsx scripts/serve-out.ts 4179", url: "http://127.0.0.1:4179/robots.txt", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, ...GL } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, ...GL } },
    ...(webkit ? [{ name: "phone-webkit", use: { ...devices["iPhone 14"], viewport: { width: 390, height: 844 } } }] : []),
  ],
});
