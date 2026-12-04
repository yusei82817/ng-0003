/*
 * Handows 1.0 - Scramjet 2.x service worker
 * The engine/controller versions are pinned to match the client bundles.
 */
importScripts("https://cdn.jsdelivr.net/npm/@mercuryworkshop/scramjet-controller@0.0.14/controller.sw.js");

self.addEventListener("fetch", event => {
  if (self.$scramjetController.shouldRoute(event)) {
    event.respondWith(self.$scramjetController.route(event));
  }
});

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
