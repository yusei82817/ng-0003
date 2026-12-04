# Handows 1.0: Scramjet integration

This repository is hosted as a GitHub Pages project site:

- Site base: `https://yusei82817.github.io/ng-0003/`
- Service worker URL: `https://yusei82817.github.io/ng-0003/sw.js`
- Service-worker scope: `/ng-0003/`

## Implemented in the frontend

Void Browser now has a Scramjet 2.x client initialization path:

- Pinned Scramjet core: `2.0.67-alpha.2`
- Pinned controller: `0.0.14`
- Pinned utils: `0.0.3`
- Pinned libcurl transport: `2.0.5`
- Loads the core, controller API, and utils from jsDelivr.
- Loads the controller service-worker bundle from jsDelivr using `importScripts()`.
- Registers the local `./sw.js` under the GitHub Pages project path.
- Creates one Scramjet Frame per browser tab and synchronizes the address bar with `UrlWatcherPlugin`.
- Allows the user to configure a Wisp WebSocket endpoint in Void Browser settings.
- Checks whether the configured WSS endpoint accepts a WebSocket connection before saving it and starting Scramjet; this is a reachability check, not a complete Wisp protocol or browsing test.
- Removes closed frames from the controller's frame list to avoid accumulating stale tabs.

The original browser view remains available until the user configures a Wisp endpoint and presses Connect.

## Required Wisp server

The browser UI is only the client. It does not create or host a Wisp relay.

To use the proxied browser, deploy a compatible Wisp server that you control and enter its secure WebSocket URL in **Void Browser → プロキシ設定**, for example:

```text
wss://your-host.example/wisp/
```

The URL is saved locally in the browser's localStorage. Do not enter passwords, private keys, or other secrets there. Do not use an unrestricted public relay; operate the endpoint with access controls, connection and bandwidth limits, and abuse monitoring.

GitHub Pages is static hosting and cannot run the long-lived Wisp WebSocket server. The relay must be deployed separately.

## Runtime paths

The client currently references the pinned CDN package files:

```text
@mercuryworkshop/scramjet@2.0.67-alpha.2/
  scramjet.js
  scramjet.wasm

@mercuryworkshop/scramjet-controller@0.0.14/
  controller.api.js
  controller.inject.js
  controller.sw.js

@mercuryworkshop/scramjet-utils@0.0.3/
  scramjet-utils.js

@mercuryworkshop/libcurl-transport@2.0.5/
  index.mjs
```

These paths and CDN availability still need a browser-side smoke test on the published GitHub Pages site.

## Important limitations and verification status

- Scramjet 2.x still uses an iframe as its browsing context. It rewrites and routes requests through the configured transport; it is not a replacement browser engine.
- No Wisp server has been deployed or configured by this repository; an operator-managed endpoint is still required.
- The CDN package URLs have not yet been tested in the actual Chromebook browser.
- Some sites may still fail because of their own authentication, anti-automation, DRM, compatibility, or security restrictions. This project does not attempt to bypass those controls.
- Cross-origin isolation headers (COOP/COEP) are not configurable through ordinary GitHub Pages static files. Sites requiring `SharedArrayBuffer` may therefore remain incompatible.
- The service worker's CDN import and the controller/transport handshake must be verified in a real browser before the feature can be marked operational.

## References

- Scramjet 2.x wiring and controller initialization: https://docs.crllect.dev/guides/wiring
- Scramjet version matrix: https://docs.crllect.dev/reference/versions
- Scramjet controller API: https://docs.crllect.dev/reference/controller-api
