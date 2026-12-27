const CACHE_NAME = "smartcouture-static-v11";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/auth.css",
  "/sama-theme.css",
  "/sama-glass.css",
  "/sama-glass.js",
  "/photos/couturiere-foulard.jpg",
  "/photos/mains-machine.jpg",
  "/photos/aiguille.jpg",
  "/photos/atelier-equipe.jpg",
  "/photos/coupe-tissu.jpg",
  "/photos/piquage.jpg",
  "/photos/tenues.jpg",
  "/vendor/lucide.min.js",
  "/branding/sama-atelier-sombre.svg",
  "/auth-errors.js",
  "/auth.js",
  "/pwa.js",
  "/startup-screen.js",
  "/supabase-client.js",
  "/vendor/supabase.js",
  "/manifest.webmanifest",
  "/icons/icon-180.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];
const STATIC_PATHS = new Set(STATIC_ASSETS);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("smartcouture-static-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      url.search || !STATIC_PATHS.has(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
