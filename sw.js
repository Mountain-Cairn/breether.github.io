/* Breether — service worker PWA.
 * Stratégie :
 *  - app-shell (HTML/CSS/JS/icônes du même domaine) : cache-first, remplissage au passage ;
 *  - navigations : network-first, repli sur l'index en cache (hors-ligne) ;
 *  - API météo Open-Meteo & co : network-first, repli sur la dernière réponse en cache
 *    (les dernières données restent consultables hors-ligne) ;
 *  - tuiles cartographiques : cache-first avec plafond d'entrées.
 * Incrémenter VERSION à chaque changement de stratégie ou de shell critique.
 */
const VERSION = "breether-v14";
const STATIC_CACHE = VERSION + "-static";
const DATA_CACHE = VERSION + "-data";
const TILE_CACHE = VERSION + "-tiles";
const MAX_TILES = 250;

const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/logo-cropped.png",
  "assets/icons/pwa/icon-192.png",
  "assets/icons/pwa/icon-512.png",
  "assets/icons/pwa/maskable-512.png",
  "assets/icons/pwa/apple-touch-icon.png",
  "assets/icons/weather_clear_day.png",
  "assets/icons/weather_clear_night.png",
  "assets/icons/weather_cloudy.png",
  "assets/icons/weather_fog.png",
  "assets/icons/weather_hail.png",
  "assets/icons/weather_haze.png",
  "assets/icons/weather_partly_cloudy_day.png",
  "assets/icons/weather_partly_cloudy_night.png",
  "assets/icons/weather_rain.png",
  "assets/icons/weather_sleet.png",
  "assets/icons/weather_snow.png",
  "assets/icons/weather_thunder.png",
  "assets/icons/weather_thunderstorm.png",
  "assets/icons/weather_wind.png",
  "js/useweather-core.js",
  "js/atmoscene-client.mjs",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([STATIC_CACHE, DATA_CACHE, TILE_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((k) => cache.delete(k)));
}

function isTileRequest(url) {
  return /tile\.openstreetmap\.org|basemaps\.cartocdn\.com|tilecache\.rainviewer\.com|weathermaps\.weatherapi\.com/.test(url.hostname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Navigations : network-first, repli sur l'app-shell en cache.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put("index.html", copy));
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match("index.html", { ignoreSearch: true });
          return cached || caches.match("./");
        })
    );
    return;
  }

  // Tuiles cartographiques (même origine exclue) : cache-first plafonné.
  if (!sameOrigin && (req.destination === "image" || isTileRequest(url))) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp.ok || resp.type === "opaque") {
            const copy = resp.clone();
            caches.open(TILE_CACHE).then(async (cache) => {
              await cache.put(req, copy);
              await trimCache(TILE_CACHE, MAX_TILES);
            });
          }
          return resp;
        });
      })
    );
    return;
  }

  // Données (API météo, géocodage, webcam…) : network-first, repli cache.
  if (!sameOrigin) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Même domaine (CSS/JS/icônes, URLs versionnées ?v=…) : cache-first.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, copy));
        }
        return resp;
      });
    })
  );
});
