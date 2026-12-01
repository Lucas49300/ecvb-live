// Service worker : rend l'appli installable et la fait s'ouvrir même avec un réseau faible.
// Stratégie : on essaie toujours le réseau d'abord (pour avoir la dernière version du site),
// et on se rabat sur la copie en cache si le réseau ne répond pas.
// Pour forcer une mise à jour du cache, change le numéro de VERSION.
const VERSION = "ecvb-v1";
const SHELL = [
  "./", "index.html", "remote.html", "overlay.html", "config.js", "style.css",
  "manifest.json", "logo.png", "icon-192.png", "icon-512.png"
];
// Fichiers externes versionnés (ils ne changent jamais) : on peut les garder en cache.
const STATIC_HOSTS = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req) {
  const fromCache = () => caches.match(req, { ignoreSearch: true });
  const net = fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  });
  // Réseau trop lent (gymnase…) : au bout de 4 s on sert la copie en cache si on en a une.
  const slow = new Promise((resolve) => setTimeout(() => fromCache().then((r) => r && resolve(r)), 4000));
  return Promise.race([net, slow]).catch(() => fromCache().then((r) => r || Response.error()));
}

function cacheFirst(req) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(networkFirst(req)); return; }
  if (STATIC_HOSTS.includes(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
  // Tout le reste (Firebase temps réel, etc.) passe directement, sans cache.
});
