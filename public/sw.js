// Minimal service worker: its only job is an offline fallback page.
// It never caches pages, API responses or any user data — only the static
// offline page and its icon, which contain nothing private.
const CACHE = "offline-v1"
const OFFLINE_URL = "/offline.html"

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"]))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  // Only page navigations, and only to show the fallback when the network
  // fails. Everything else (API, RSC, assets) goes straight to the network.
  if (request.mode !== "navigate") return
  event.respondWith(
    fetch(request).catch(() => caches.match(OFFLINE_URL))
  )
})
