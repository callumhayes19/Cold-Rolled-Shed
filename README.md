# Cold Rolled Shed Designer

A single-file web app for cold rolled steel portal sheds: a live 3D model, a full drawing set
(plans, elevations, section, schedules and cut list as SVG / DXF / PDF) and the job file, all
driven by the same building settings. The layout and workflow match the Timber Pole Shed Designer.

**Use it:** open `ColdRolledShedDesigner.html` in Chrome or Edge (the full app). `ColdRolledShedPortal.html` is the client
version. Nothing else is needed; both work offline.

## Client version, inbox and packages

- **Client version** (`ColdRolledShedPortal.html`): the client enters their details and site, sizes the shed, adds openings and
  cladding (members are sized automatically and hidden), sees an indicative price and sends the design. Sending saves a request
  file (`.crreq`) and opens an email to you to attach it to; in the same browser it also lands straight in the inbox.
  Its prices, margin and company details come from `src/data/portal-config.json` — make it with **Drawings → Quote → Price list →
  Export for the client version**, then rebuild.
- **Inbox** (full app): requests received in this browser or imported from a `.crreq`, with status (new → in review → quoted →
  accepted → package issued → closed), notes, *Open in designer*, the client quote, and the **drawing package** and **kitset build
  package** (zip) to send back.
- **Quote** (Drawings → Quote): client quote and priced materials from the parts list and a cladding take-off, with your price list.

## Layout

- **+ New job** — four pop-ups: job & site, geometry & bays, walls & openings (click a wall on the plan), cladding & slab.
- **3D Model** — the settings in six steps beside the live model: Job & site · Size · Walls · Cladding · Members · QC.
  Members come after the walls and cladding because they are sized for the openings and loads. The viewer bar toggles dimensions, grids and the galvanised look.
- **Drawings** — every sheet, with its own scale; click a sheet to view it full screen. Steps: Sheets · 3D view · Parts.
- **Downloads** — the drawing set (PDF / DXF / SVG), the kitset parts list, the calc pack and the job file (.crjob).

## Kitset parts list

**Drawings → Parts** (and the Downloads page; the container length limit and stock lengths are set there too): every piece cut to length with its part mark, holes, grade and coating,
grouped into marks, plus brackets, bolts, anchors and screws — as a CSV for the manufacturer and a printable PDF.
Purlins and girts are cut over the portals (single span or lapped), and no piece is longer than the container limit
(11 800 mm by default). Connection holes and brackets come from `src/data/connections.js`: the base cleats are in;
knee and apex connections are added per member size and roof pitch from the supplied details.

## Structural design

Like the timber pole designer, the shed is framed automatically: every change to the size, openings, cladding or loads
re-sizes the members to the lightest sections that pass (**Members → Size members automatically**, on by default).
Picking a member by hand turns automatic sizing off and keeps the pick; the design check (QC step) still runs on every change:

- **Loads** — AS/NZS 1170.2 wind (regional speed, importance level, terrain, topography, lee, Cpe / Cpi, Ka, Kl),
  AS/NZS 1170.3 snow, AS/NZS 1170.1 dead and live, AS/NZS 1170.0 combinations.
- **Portal frames** — a 2D stiffness analysis of every frame line for wind across and along the building;
  AS/NZS 4600:2018 member checks by the Direct Strength Method using the Metalcraft section data
  (compression, bending with lateral-torsional / local / distortional buckling, combined actions, shear), eave sway and rafter deflection.
- **Purlins and girts** — the Metalcraft MS Top Hat span tables (general and edge zones).
- **End-wall posts, wall bracing, F1 pad footings** (uplift and bearing).
- **Calc pack** — printable calculations for the engineer's review and the PS1. Connections are specific design.

Data: `src/data/metalcraft.js` (Metalcraft Roofing Structural Guide, April 2020). Tests: `node tests/design.test.js`.

## Source

| File | What it is |
| --- | --- |
| `src/app.html` | the main page: settings panel, drawing engine, jobs, new-job pop-ups |
| `src/generator.html` | the 3D model (three.js); runs in an iframe on the 3D Model tab |
| `src/vendor/three.r128.min.js` | three.js r128 (MIT), inlined by the build so the 3D view works offline |
| `src/assets/brand-logo.datauri` | the default company logo (a different one can be loaded in the app) |
| `src/design.js` | structural design engine (loads, frame analysis, member checks, auto-sizing) |
| `src/data/metalcraft.js` | Metalcraft MC section data and MS Top Hat span tables |
| `src/data/connections.js` | base / knee / apex connection library: member holes, brackets, bolts, anchors |
| `src/data/detail-sheets.js` | the standard detail sheets (connection sheets per size / pitch / frame type, and the typical details), gzipped SVG |
| `tests/design.test.js` | engine checks against hand calculations and the guide |
| `build.py` | bundles the above into `ColdRolledShedDesigner.html` |

Edit the files in `src/`, then run `python3 build.py` and commit the rebuilt `ColdRolledShedDesigner.html` too.
`src/app.html` also runs on its own (it loads `generator.html` from the same folder, with three.js from the CDN).

## Standard connection details

`src/data/connections.js` is extracted from **Cold Rolled Shed – Standard Details** (DXF) with the scripts in `tools/`
(`dxf_sheets.py`, `dxf_blocks.py`, `extract_connections.py`; they need `pip install ezdxf`). It holds, for MC250, MC300 and
MC400 at 11°, 15° and 22° (gable) and 5° (single slope, lower and upper haunch): the haunch (HB) and apex (APB) bracket hole
patterns in the column and rafter, the SED baseplate brackets (MC200–MC400) and the EPB150S / EPB150D eave purlin brackets.
Columns are cut flush with the haunch bracket top, as in the details. Automatic sizing only uses sizes with a standard
connection at the shed's pitch, and the client version only offers the standard pitches. It also keeps the columns and
rafters the same depth (the brackets join equal-depth members), picking the lightest same-depth pair that passes.

### Detail sheets in the drawing set

Every job's set now includes, after the section and before the schedules, at 1:10 inside the RCE title block:

- **Portal connections** for the shed's column size and pitch: base plate, knee (haunch) and apex — or lower and upper
  haunch on a single slope — with the HB / APB bracket plate details and dimensions and the SED baseplate bracket.
  One sheet for single frames (`MC300-11`) and one for back-to-back pairs (`2-MC300-11`) when the shed has both.
  If there is no standard sheet (non-standard pitch, mixed depths, MC400 at 15° / 22°) the QC step warns and the notes
  say the connections are specific design.
- **Typical details**, picked under Drawings → Sheets: strap bracing & GP brackets, mullions & fly braces, eave purlins /
  girts / door header, girt connections and base plates are on by default; gutters, flashings, ridge, fire and WB1 are optional.

The sheets are the user's own DXF drawings, converted once and stored in `src/data/detail-sheets.js`:

    python3 -I tools/dxf_sheets_to_svg.py "Cold Rolled Shed - Standard Details.dxf" viewports.pkl <svg folder> @names.txt
    python3 tools/pack_detail_sheets.py <svg folder>

(`viewports.pkl` holds each layout's 1:10 viewport window, read from the DXF paper-space layouts with `tools/dxf_sheets.py`.)
To change a detail, edit the DXF and re-run both. Detail sheets are SVG / PDF only — no DXF export, the DXF is the source.
