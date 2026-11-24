/* Hindu YUVA Dashboard — offline app shell.
   The shell and Firebase SDK are cached after the first online visit. Live
   Firebase requests are intentionally not intercepted: Firestore's IndexedDB
   persistence in index.html owns cached dashboard data and queued writes. */
const CACHE_NAME = "hy-dashboard-shell-v23";
const SHELL_FILES = [
  "./", "./index.html", "./404.html", "./manifest.json",
  "./logo-mark.png", "./logo-full.png", "./logo-wordmark.png",
  "./favicon-32.png", "./favicon-48.png", "./apple-touch-icon.png",
  "./icon-192.png", "./icon-512.png", "./sacred-shiva.jpeg", "./sacred-hanuman.jpeg", "./sacred-shakti.jpeg", "./sacred-vishnu.jpeg", "./sacred-krishna.jpeg", "./figma-event-ganesh-utsav.jpg", "./figma-event-khel-mahotsav.jpg", "./figma-event-fundraisers.jpg", "./gita-public-domain.json",
  "./icon-192.png?v=2", "./icon-512.png?v=2"
];
const CDN_FILES = [
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js",
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap"
];
const STATIC_CDN_HOSTS = new Set([
  "www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"
]);

async function cacheFiles(cache, files){
  // One unavailable optional resource must never prevent installation.
  await Promise.allSettled(files.map(async file => {
    const response = await fetch(file, { mode: "no-cors" });
    await cache.put(file, response);
  }));
}

self.addEventListener("install", event => {
  event.waitUntil((async ()=>{
    const cache = await caches.open(CACHE_NAME);
    await cacheFiles(cache, SHELL_FILES);
    await cacheFiles(cache, CDN_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async ()=>{
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("hy-dashboard-") && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

function cacheFirst(request){
  return caches.match(request).then(cached => cached || fetch(request).then(response => {
    // Cache static resources, including valid opaque CDN responses.
    if(response) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    return response;
  }));
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if(request.method !== "GET") return;
  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isStaticCDN = STATIC_CDN_HOSTS.has(url.hostname);

  if(!isSameOrigin && !isStaticCDN) return;

  if(isSameOrigin && (request.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname === "/")){
    // Prefer a fresh online deployment, but always fall back to the cached
    // dashboard shell when there is no connection.
    event.respondWith(
      fetch(request).then(response => {
        caches.open(CACHE_NAME).then(cache => cache.put("./index.html", response.clone()));
        return response;
      }).catch(()=> caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(cacheFirst(request));
});
