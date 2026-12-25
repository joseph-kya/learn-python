// Service worker for the installable app. vite.config.ts fills in VERSION, PRECACHE and
// PYODIDE at build time and writes the result to dist/sw.js.
//
// - App shell (index.html, hashed JS/CSS, manifest, icons): precached on install.
// - Pyodide runtime (~16 MB): cached the first time Python boots, so Physics-only use never downloads it.
// - Page loads: network first (fresh deploys show up right away), cached shell when offline or slow.
// - The previous version's cache is kept so an open tab can still lazy-load its old chunks after an update.
const VERSION = "__VERSION__";
const PRECACHE = __PRECACHE__;
const SHELL = "shell-" + VERSION;
const RUNTIME = "pyodide-__PYODIDE__";
const SCOPE = self.registration.scope;
const NAV_TIMEOUT_MS = 3000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(PRECACHE.map((p) => new Request(new URL(p, SCOPE), { cache: "reload" }))))
      .then(() => {
        // Fresh first-time install: activate cleanly. Updates stay waiting until the user confirms reload.
        if (!self.registration.active) return self.skipWaiting();
      }),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const shells = names.filter((n) => n.startsWith("shell-") && n !== SHELL);
      // caches.keys() is in creation order: keep only the newest previous shell.
      const stale = [...shells.slice(0, -1), ...names.filter((n) => n.startsWith("pyodide-") && n !== RUNTIME)];
      await Promise.all(stale.map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

async function navigate(request) {
  const cached = () => caches.open(SHELL).then((c) => c.match(new URL("index.html", SCOPE)));
  const network = fetch(request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      void caches.open(SHELL).then((c) => c.put(new URL("index.html", SCOPE), copy));
    }
    return res;
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, NAV_TIMEOUT_MS));
  const first = await Promise.race([network.catch(() => undefined), timeout]);
  if (first) return first;
  return (await cached()) ?? network;
}

async function cacheFirst(request, cacheName) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && cacheName) {
    const copy = res.clone();
    void caches.open(cacheName).then((c) => c.put(request, copy));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(SCOPE)) return;
  const path = request.url.slice(SCOPE.length).split(/[?#]/)[0];
  if (request.mode === "navigate") return event.respondWith(navigate(request));
  if (path === "sw.js") return;
  if (path.startsWith("pyodide/")) return event.respondWith(cacheFirst(request, RUNTIME));
  // Hashed build output never changes under the same name; anything else unknown goes to the network.
  if (path.startsWith("assets/")) return event.respondWith(cacheFirst(request, SHELL));
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((hit) => hit ?? fetch(request)));
});
