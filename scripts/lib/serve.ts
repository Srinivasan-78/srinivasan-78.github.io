/* A static server for out/, the way the host serves it: a trailing slash
   is the folder's index.html, and an unknown path is 404.html with a 404.
   Shared by the build checks (pit-wall, scroll-audit). */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve } from "node:path";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
};

export const OUT = resolve("out");

export async function serve(port = 0): Promise<{ base: string; close: () => void }> {
  if (!existsSync(OUT)) throw new Error("out/ is missing; run the build first");
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = normalize(join(OUT, path));
    if (
      !file.startsWith(OUT) ||
      !existsSync(file) ||
      statSync(file).isDirectory()
    ) {
      res.writeHead(404, { "content-type": TYPES[".html"] });
      res.end(
        existsSync(join(OUT, "404.html"))
          ? readFileSync(join(OUT, "404.html"))
          : "Not found",
      );
      return;
    }
    res.writeHead(200, {
      "content-type": TYPES[extname(file)] ?? "application/octet-stream",
    });
    res.end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  return {
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => server.close(),
  };
}

/* SwiftShader gives headless Chromium a WebGL context, so the 3D stage
   loads as it does for a visitor. */
export const CHROMIUM_ARGS = [
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
];
