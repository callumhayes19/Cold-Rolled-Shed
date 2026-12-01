# Architecture & AI Editing Guide

This project was unpacked from a single-file bundle into a clean Vite web app so **Gemini 4 Neon** in Google AI Studio can iterate quickly on the UI, 3D modelling, and 2D CAD drafting without burning context on static assets.

## File Map

- `index.html` — Main CAD Studio shell (top bar, split 3D+2D pane, sidebar steps, drawing sheets & downloads).
- `src/main.js` & `src/styles/*.css` — Styling (`base.css`, `ui-refresh.css`, `cad-studio.css`). Vite serves these with HMR.
- `public/js/app.js` — Main application: data model (`FACTORY`, `normalise`, `buildModel`), clash detection (`detectClashes`), 2D SVG drawings (Foundation, Anchor Bolt Plan, Set-Out Plan with S1/S2 callouts, Roof Framing, Elevations, Section S1, Longitudinal Section S2, Parametric 1:10 Details D1–D4), paper-space & 1:1 model-space DXF export (`sheetDXF`, `modelSpaceDXF`), Undo/Redo, Split View, parts list, and quoting.
- `public/generator.html` — Embedded 3D WebGL CAD viewport shell loaded inside `#modelFrame`.
- `public/js/generator-main.js` — Parametric Three.js geometry kernel (true MC & Top Hat cross-sections, 3D `HB`/`APB`/`SED` brackets & bolts, fly braces `FB1`, lean-tos `C3`/`R3`/`P2`/`F2`, per-bay wall cladding, Colorsteel colours, thickened concrete edge beams, gutters/downpipes/ridge cap).
- `public/js/generator-bridge.js` — 3D viewport CAD HUD (Iso/Top/Front/Rear/Left/Right views, Ortho/Persp toggle, X-Ray, 3D Section Clipping Box, Click-to-Inspect HUD, 3D Millimetre Tape Measure) + `postMessage` bridge to `app.js`.
- `public/data/metalcraft.js` — Metalcraft MC & MS Top Hat structural properties and span tables.
- `public/data/connections.js` — Shared bracket/bolt/cleat geometry (`CONNECTIONS`) used by both `app.js` and `generator-main.js`.
- `public/engine/design.js` — AS/NZS 1170 loads, 2D portal stiffness solver, AS/NZS 4600 member & connection checks.

## Static Assets (DO NOT EDIT OR READ INTO CONTEXT UNLESS REQUIRED)

- `public/data/detail-sheets.js` (~2.0 MB) — Pre-baked gzip+base64 standard DXF detail SVGs.
- `public/vendor/three.min.js` (~603 KB) — Bundled Three.js runtime for `generator.html`.

## Key Design Conventions

1. **Millimetre Precision:** `app.js` computes 2D geometry in `mm`; `generator-main.js` converts `S` inputs to metres (`* 1000` for mm display/metadata). Keep shared datums (`hAt`, `roofY`, `colTop`, `ext`, `zEnd0`/`zEnd1`, `leanto`, `wallBayMode`, `edgeBeam`) synchronized between `public/js/app.js` and `public/js/generator-main.js`.
2. **State Sync:** Settings flow from `app.js` -> `generator.html` via `cr-shed-set-settings` and back via `cr-shed-settings`.
3. **Global Scripts:** Files in `public/` load as classic browser scripts so both `vite dev` and `vite build` work reliably with zero bundler overhead.
