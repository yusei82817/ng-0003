# Handows 1.0: Scramjet integration notes

This repository is hosted as a GitHub Pages project site:

- Site base: `https://yusei82817.github.io/ng-0003/`
- Service worker URL: `/ng-0003/sw.js`
- Intended service-worker scope: `/ng-0003/`

## Current status

The existing Void Browser still uses its original iframe renderer. The bookmark deletion drawer bug has been fixed.

A Scramjet 2.x integration is being prepared, but it is **not enabled yet**. The worker entry point is present at `sw.js`; it must not be registered until the matching Scramjet runtime files have been built and committed.

## Runtime layout expected by the integration

The exact package versions and file outputs must be pinned together. The current Scramjet 2.x architecture separates the core, controller, utilities, and transport:

```text
/
  sw.js
  scram/
    scramjet.js
    scramjet.wasm
  controller/
    controller.api.js
    controller.inject.js
    controller.sw.js
  utils/
    scramjet-utils.js
  epoxy/
    index.mjs
  libcurl/
    index.mjs
```

The service worker imports `./controller/controller.sw.js`. All paths must remain relative to the GitHub Pages project root. Do not copy an origin-root example verbatim: GitHub Pages project sites live under `/ng-0003/`.

## Browser-side initialization sequence

1. Load the Scramjet core, controller API, and utilities in that order.
2. Register `./sw.js` with scope `./`.
3. Construct one controller using the active service worker and a selected transport.
4. Wait for `controller.wait()`.
5. Create one Scramjet frame for each Void Browser tab with `controller.createFrame(iframeElement, { plugins })`.
6. Navigate with `frame.go(url)`; use `UrlWatcherPlugin` to synchronize the address bar and tab history.
7. Keep the Wisp WebSocket URL in user-editable settings. Do not hard-code a public proxy endpoint.

## Wisp endpoint

The Wisp server is a separate deployment from GitHub Pages. GitHub Pages only serves static files and cannot host the long-lived WebSocket relay itself. A compatible Wisp deployment must expose a secure WebSocket endpoint such as `wss://your-host.example/wisp/`.

Do not enable an unrestricted public relay. The deployment needs access controls, sensible connection and bandwidth limits, and abuse monitoring. Never put private server credentials in this repository or browser code.

## Important limitations

- Scramjet still uses an iframe as its browsing context. The difference is that Scramjet rewrites and routes page requests through its proxy transport; it is not a custom browser engine replacing Chromium.
- Some websites may still fail due to authentication, anti-automation, DRM, browser compatibility, or their own security controls. This integration must not attempt to bypass those controls.
- The existing UI cannot report successful proxy navigation until the controller and transport are connected and tested.
- The current GitHub Pages site should continue working with the existing renderer until the Scramjet runtime is complete.
