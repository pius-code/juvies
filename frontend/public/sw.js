const CACHE_NAME = "juvies-assets-v2";
const STATIC_ICONS = ["/manifest.json", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));

      // Never stay active on localhost dev servers (prevents stale Next.js chunk reloads)
      if (
        self.location.hostname === "localhost" ||
        self.location.hostname === "127.0.0.1"
      ) {
        await Promise.all(keys.map((k) => caches.delete(k)));
        await self.registration.unregister();
        return;
      }

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // CRITICAL: Never intercept video streams, downloads, or Range requests
  if (request.headers.has("range")) return;
  const url = new URL(request.url);
  if (/\/api\/videos\/[^/]+\/(stream|download)$/.test(url.pathname)) {
    return;
  }

  // Only cache manifest, app icon, and TMDB poster/backdrop images
  const isIconAsset = url.origin === self.location.origin && STATIC_ICONS.includes(url.pathname);
  const isTmdbImage = url.hostname === "image.tmdb.org";

  if (!isIconAsset && !isTmdbImage) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
