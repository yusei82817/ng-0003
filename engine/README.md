# Handow legs

**Handow legs** is an experimental, independently implemented web-engine project for Handows / Void Browser.

## Current version: 0.1.0

The first milestone implements a small engine core rather than claiming complete web-platform support.

- hl-core.js: custom document, element, text, and comment node classes
- html-parser.js: HTML tokenization and custom-tree construction
- css-parser.js: CSS declaration/rule parser and selector matcher
- renderer.js: basic block layout and text painting through Canvas 2D
- handow-legs.js: public engine facade
- demo.html: standalone browser-hosted engine lab

## Run the demo

Open the engine demo at:

https://yusei82817.github.io/ng-0003/engine/demo.html

Edit the HTML and CSS source and select Render. The engine parses the input into its own node tree and paints the result to a canvas. The preview does not use innerHTML, DOMParser, or an iframe to interpret the input document.

## Void Browser integration

Void Browser now includes an **HL** toolbar toggle.

- Normal mode continues to use the existing iframe / Scramjet display path.
- HL mode imports the Handow legs module and displays the active tab through the custom parser, custom node tree, CSS subset, layout code, and Canvas renderer.
- Same-origin HTTP(S) pages can be fetched by the host page and passed to Handow legs.
- The HTML source editor can be opened to paste or modify markup, then render it without executing the page's scripts.
- The reload and browser history controls work in HL mode as well.

Cross-origin page retrieval is not generally available to this web-hosted engine because of browser CORS enforcement. For those pages, paste HTML into the source editor. External stylesheets, image downloads, JavaScript execution, navigation links inside rendered pages, and standards-complete page behavior are not implemented yet.

## Current limitations

This is an early prototype, not a standards-compliant browser yet.

- The host browser still supplies the JavaScript execution environment and Canvas 2D graphics API.
- No JavaScript execution, networking, image loading, forms, events, cookies, or storage for parsed pages yet.
- CSS support is limited to basic selectors, declarations, block flow, text, colors, spacing, and simple borders.
- Tables, flexbox, grid, positioning, floats, pseudo-classes, cascade layers, media queries, and full inline formatting are not implemented.
- HTML error recovery and parsing behavior are intentionally much smaller than the WHATWG HTML parsing algorithm.
- Untrusted page scripts are never executed.

## Design rule

The engine owns parsing, its document tree, CSS matching, layout decisions, and painting commands. Browser APIs are used only as the host platform for the prototype. Later milestones can replace or extend the renderer, graphics backend, JavaScript VM, and network layer independently.
