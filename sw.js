const version='tm-622d1e333f026b06', files=["game.webmanifest","index.html","midnight.png","assets/index-CARihzGw.css","assets/index-D4ClRBa1.js","assets/noto-sans-arabic-arabic-700-normal-3CqrwsiZ.woff2","assets/noto-sans-arabic-arabic-700-normal-DXnsSW3z.woff","assets/rajdhani-latin-700-normal-BPDUZo87.woff2","assets/rajdhani-latin-700-normal-e0Uj8ZlN.woff","assets/rapier-fydst1je.js","assets/russo-one-latin-400-normal-BfOuQF9V.woff2","assets/russo-one-latin-400-normal-CosRecV9.woff","assets/three-BX9HVeDn.js","assets/licenses/howler.txt","assets/licenses/noto-sans-arabic.txt","assets/licenses/rajdhani.txt","assets/licenses/rapier.txt","assets/licenses/russo-one.txt","assets/licenses/three.txt"];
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
