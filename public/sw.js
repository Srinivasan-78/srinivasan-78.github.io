/* Service worker for srinidevops.com (F1 edition).

   It replaces the old stale-while-revalidate worker (cache "sv-swr-v2") at
   the same path, so existing installs update. That worker served cached
   HTML first; left in place it would keep showing returning visitors the
   old site. On activate this one deletes every cache that is not its own.

   Strategy:
   - Navigations: network first, cached copy only when offline.
   - /_next/static/, fonts, /models/, /rive/, /decoders/: cache first
     (content-hashed or versioned, so a cached copy is always right).
   - /img/ and /sfx/: stale-while-revalidate (not hashed, so a re-rendered
     image updates on the next visit).
   - Never cached: /devshed/ (another repository's pages), /pit-wall.json,
     and anything that is not a same-origin GET (Formspree included). */

const CACHE = "srini-f1-v1";
const PRECACHE = ["/", "/on-track/", "/off-track/", "/calendar/", "/partners/", "/manifest.webmanifest", "/favicon.ico"];

const storable = (res) => !!res && res.status === 200 && res.type === "basic" && !res.redirected;

const offline = () =>
  new Response("Offline", { status: 504, statusText: "Offline", headers: { "Content-Type": "text/plain; charset=utf-8" } });

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      /* One by one: addAll() is all-or-nothing, and one 404 would discard
         the whole precache. */
      Promise.all(
        PRECACHE.map((url) =>
          fetch(url)
            .then((res) => (storable(res) ? cache.put(url, res) : undefined))
            .catch(() => undefined),
        ),
      ),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const put = (request, res) => {
  if (storable(res)) {
    const copy = res.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return res;
};

const networkFirst = (request) =>
  fetch(request)
    .then((res) => put(request, res))
    .catch(() => caches.match(request).then((hit) => hit || caches.match("/")).then((hit) => hit || offline()));

const cacheFirst = (request) =>
  caches.match(request).then(
    (hit) =>
      hit ||
      fetch(request)
        .then((res) => put(request, res))
        .catch(offline),
  );

const staleWhileRevalidate = (request) =>
  caches.match(request).then((hit) => {
    const fresh = fetch(request)
      .then((res) => put(request, res))
      .catch(() => hit || offline());
    return hit || fresh;
  });

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (path.startsWith("/devshed/") || path === "/devshed" || path === "/pit-wall.json" || path === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
  } else if (/^\/(_next\/static|models|rive|decoders)\//.test(path) || /\.woff2$/.test(path)) {
    event.respondWith(cacheFirst(request));
  } else if (/^\/(img|sfx)\//.test(path)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
