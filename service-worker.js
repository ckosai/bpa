const CACHE = "new-bet-v2";

const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png"
];

// Pre-cache the app shell so the launcher screen works offline
self.addEventListener(
  "install",
  event => {

    event.waitUntil(
      caches.open(CACHE)
        .then(cache => cache.addAll(APP_SHELL))
        .then(() => self.skipWaiting())
    );

  }
);

// Clean up old cache versions
self.addEventListener(
  "activate",
  event => {

    event.waitUntil(
      caches.keys()
        .then(keys =>
          Promise.all(
            keys
              .filter(key => key !== CACHE)
              .map(key => caches.delete(key))
          )
        )
        .then(() => clients.claim())
    );

  }
);

// Network-first, falling back to cache, falling back to the shell
self.addEventListener(
  "fetch",
  event => {

    // Only handle GET requests for our own origin (the Apps Script
    // app itself lives on a different origin and should never be
    // intercepted or cached by this service worker).
    if (event.request.method !== "GET") {
      return;
    }

    if (new URL(event.request.url).origin !== self.location.origin) {
      return;
    }

    event.respondWith(
      fetch(event.request)
        .then(response => {

          const copy = response.clone();

          caches.open(CACHE)
            .then(cache => cache.put(event.request, copy));

          return response;

        })
        .catch(async () => {

          const cached = await caches.match(event.request);

          if (cached) {
            return cached;
          }

          return caches.match("/index.html");

        })
    );

  }
);
