self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          files.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (/^tm-[a-f0-9]{16}$/.test(name) && name !== version)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    scope = self.registration.scope;
  if (req.method !== "GET" || !req.url.startsWith(scope)) return;
  const path = req.url.slice(scope.length).split("?")[0] || "index.html";
  if (!files.includes(path)) return;
  event.respondWith(
    caches
      .open(version)
      .then(
        async (cache) =>
          (await cache.match(new URL(path, scope))) || fetch(req),
      ),
  );
});
