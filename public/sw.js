// Service worker: precaches the app shell so EkBaar opens offline after install.
// Pages and /api are network-first with a cached copy as fallback; static files are cache-first.
const CACHE = "ekbaar-v2";
const PRECACHE = [
  "/", "/registers", "/claim", "/manifest.webmanifest",
  "/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/apple-touch-icon.png",
  "/seed/beneficiaries.json", "/seed/events.json", "/seed/claim_status.json", "/seed/settings.json",
];

self.addEventListener("install", (e) => {
  // One missing file must not stop the rest from caching.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function networkFirst(req, fallbackUrl) {
  return fetch(req)
    .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
    .catch(() => caches.match(req).then((r) => r || (fallbackUrl ? caches.match(fallbackUrl) : null) || new Response("{}", { status: 503, headers: { "content-type": "application/json" } })));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/")) { e.respondWith(networkFirst(req)); return; }
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/seed/") || url.pathname.startsWith("/icons/") || /\.(svg|png|ico|woff2?)$/.test(url.pathname);
  if (isStatic) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  e.respondWith(networkFirst(req, "/"));
});
