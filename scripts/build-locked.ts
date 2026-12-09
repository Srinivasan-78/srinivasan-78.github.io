/* Serialised build for parallel agents on one machine.

     npx tsx scripts/build-locked.ts <name>

   Waits for .cache/build.lock (an atomic mkdir), runs `npm run build`,
   then copies out/ to .cache/out-<name>/ so the caller can serve its own
   snapshot: OUT_DIR=.cache/out-<name> npx tsx scripts/serve-out.ts <port>.
   A lock older than 15 minutes is treated as stale (a crashed build). */
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const name = (process.argv[2] ?? "agent").replace(/[^a-z0-9-]/gi, "");
const LOCK = join(".cache", "build.lock");
const STALE_MS = 15 * 60 * 1000;
mkdirSync(".cache", { recursive: true });

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let waited = 0;
for (;;) {
  try {
    mkdirSync(LOCK);
    writeFileSync(join(LOCK, "owner"), `${name} ${new Date().toISOString()}\n`);
    break;
  } catch {
    if (existsSync(LOCK) && Date.now() - statSync(LOCK).mtimeMs > STALE_MS) {
      rmSync(LOCK, { recursive: true, force: true });
      continue;
    }
    if (waited % 30000 === 0) console.log(`build-locked: ${name} waiting for the build lock (${waited / 1000}s)`);
    sleep(5000);
    waited += 5000;
  }
}
let code = 0;
try {
  execSync("npm run build", { stdio: "inherit" });
  const dest = join(".cache", `out-${name}`);
  rmSync(dest, { recursive: true, force: true });
  cpSync("out", dest, { recursive: true });
  console.log(`build-locked: built; snapshot in ${dest}`);
} catch {
  code = 1;
  console.error("build-locked: build failed");
} finally {
  rmSync(LOCK, { recursive: true, force: true });
}
process.exit(code);
