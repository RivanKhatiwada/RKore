const CACHE_NAME = "rkore-shell-v2";
const SHELL_URL = new URL("./", self.registration.scope);
const MANIFEST_URL = new URL("manifest.webmanifest", self.registration.scope);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shellResponse = await fetch(SHELL_URL);
      if (!shellResponse.ok) throw new Error(`Rkore shell request failed: ${shellResponse.status}`);
      const shellMarkup = await shellResponse.clone().text();
      const assetPattern = /(?:src|href)=["']([^"']+\.(?:css|js|webmanifest|svg)(?:\?[^"']*)?)["']/gi;
      const assets = [...shellMarkup.matchAll(assetPattern)]
        .map((match) => new URL(match[1], SHELL_URL))
        .filter((asset) =>
          asset.origin === self.location.origin
          && asset.pathname.startsWith(new URL("./", self.registration.scope).pathname),
        );
      const cache = await caches.open(CACHE_NAME);
      await cache.put(SHELL_URL, shellResponse);
      await cache.addAll([...new Set([MANIFEST_URL.href, new URL("icon.svg", self.registration.scope).href, ...assets.map((asset) => asset.href)])]);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("rkore-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
        }
        return response;
      } catch {
        return (await caches.match(request)) ?? (await caches.match(SHELL_URL)) ?? Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      await caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
    }
    return response;
  })());
});
