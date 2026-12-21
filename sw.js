/*
 * Handows PWA + Void Browser Scramjet service worker.
 * Keep the Scramjet routing path intact while adding an app-shell cache.
 */
importScripts("https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet-controller@0.0.14/controller.sw.js");

const HANDOWS_CACHE = "handows-pwa-shell-v4";
const HANDOWS_BASE = new URL(self.registration.scope);
const HANDOWS_FILES = [
  "./",
  "./index.html",
  "./terminal.js",
  "./manifest.webmanifest",
  "./handows-icon.svg",
  "./cursor.svg",
  "./Handows%E5%85%AC%E5%BC%8F%E8%B5%B7%E5%8B%95%E9%9F%B301.mp3",
  "./Windows%20Notify.wav",
  "./desktop_4K.jpeg",
  "./%E9%8E%8C%E5%80%89%E9%AB%98%E6%A0%A1%E5%89%8D%E8%B8%8F%E5%88%87%E3%82%A4%E3%83%A9%E3%82%B9%E3%83%88_Dola.png"
].map(path => new URL(path, HANDOWS_BASE).href);
const HANDOWS_CACHE_PATHS = new Set(HANDOWS_FILES);

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(HANDOWS_CACHE);
    await Promise.allSettled(HANDOWS_FILES.map(async url => {
      const response = await fetch(url, { cache: "reload", credentials: "same-origin" });
      if (response.ok) await cache.put(url, response);
    }));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("handows-pwa-") && name !== HANDOWS_CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (self.$scramjetController && self.$scramjetController.shouldRoute(event)) {
    event.respondWith(self.$scramjetController.route(event));
    return;
  }

  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(HANDOWS_BASE.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(HANDOWS_CACHE);
          await cache.put(new URL("./index.html", HANDOWS_BASE).href, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(request)) ||
          (await caches.match(new URL("./index.html", HANDOWS_BASE).href)) ||
          Response.error();
      }
    })());
    return;
  }

  if (HANDOWS_CACHE_PATHS.has(url.href)) {
    event.respondWith((async () => {
      const cached = await caches.match(url.href);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(HANDOWS_CACHE);
        await cache.put(url.href, response.clone());
      }
      return response;
    })());
  }
});
