/*
 * Handows 1.0 - Scramjet service worker entry
 *
 * This file is intentionally NOT registered by the current Void Browser UI.
 * First publish the Scramjet controller bundle at ./controller/controller.sw.js
 * and verify the matching runtime paths before enabling registration.
 */
importScripts("./controller/controller.sw.js");

self.addEventListener("fetch", event => {
  if (self.$scramjetController?.shouldRoute?.(event)) {
    event.respondWith(self.$scramjetController.route(event));
  }
});

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
