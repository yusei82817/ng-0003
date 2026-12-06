# Handow legs

**Handow legs** is an independently implemented browser-engine experiment for Handows / Void Browser.

## Current version: 0.2.0

The engine owns its HTML parsing, document tree, CSS rule matching, basic layout, and Canvas painting. It does not use `DOMParser`, `innerHTML`, or an iframe to interpret the input document.

### Implemented

- Custom document, element, text, and comment node classes
- HTML tokenizer/parser for a deliberately limited HTML subset
- Entity decoding for common named entities and numeric references
- CSS declaration parsing that respects quoted strings and parentheses
- CSS rule parsing, selector groups, specificity ordering, descendant and child combinators
- Tag, class, ID, attribute, and a small set of structural pseudo-class selectors
- Basic inherited style calculation and inline style priority
- Block layout, text wrapping, margins, padding, borders, colors, and font styling
- Initial Flexbox row/column layout with equal-width row items and gap spacing
- Canvas 2D painting for text and basic boxes
- Void Browser HL mode integration and a standalone Engine Lab

## Run the demo

Open:

https://yusei82817.github.io/ng-0003/engine/demo.html

Edit the HTML and CSS source and select **Render**.

## Current limitations

This is not yet a standards-compliant browser engine. In particular:

- HTML tree construction and error recovery are much smaller than the WHATWG HTML parsing algorithm.
- CSS support is a subset. Flexbox is preliminary; Grid, full intrinsic sizing, floats, tables, positioning, transforms, animations, and media queries are not implemented.
- Inline formatting is basic. Text shaping, advanced line breaking, bidirectional layout, and full font fallback are not implemented.
- Images, video, external stylesheets, and web fonts are not yet loaded by the engine.
- JavaScript execution, DOM events, navigation, cookies, and web storage are not implemented.
- Cross-origin network access is subject to the host browser's CORS and security rules.
- The renderer uses Canvas 2D as a host drawing surface. It does not use the host browser's HTML/CSS layout engine for the page being rendered.

## Design rule

The engine implements the page model and rendering decisions itself. Browser APIs are currently used as host capabilities for JavaScript module loading, Canvas drawing, and (in future stages) safe resource access. Replacing those host capabilities is a separate project from implementing web standards.
