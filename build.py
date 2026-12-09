#!/usr/bin/env python3
"""Bundle the app into one self-contained HTML file.

  src/app.html          drawings, settings panel, jobs (the main page)
  src/generator.html    3D model (runs inside an iframe on the 3D Model tab)
  src/vendor/three.r128.min.js   three.js, inlined so the 3D view works offline
  src/assets/brand-logo.datauri  default company logo
  src/design.js         structural design engine (AS/NZS 1170 loads, frame analysis, AS/NZS 4600 checks)
  src/data/metalcraft.js  Metalcraft section data and MS Top Hat span tables
  src/data/connections.js base / knee / apex connection library (holes, brackets, bolts)
  src/core.js           shed model, drawing set, schedules, parts list, DXF (no UI)
  src/data/detail-sheets.js  standard connection + typical detail sheets (from the standard details DXF)
  src/data/portal-config.json  prices, margin and company details for the client version

Output: ColdRolledShedDesigner.html  (the full app: design, engineering, drawings, quotes, inbox)
        ColdRolledShedPortal.html    (the client version: design, indicative price, send)
        Both open straight from disk; nothing else needed.
Run:    python3 build.py
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'ColdRolledShedDesigner.html'
PORTAL_OUT = ROOT / 'ColdRolledShedPortal.html'
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'

def main():
    app = (SRC / 'app.html').read_text(encoding='utf-8')
    gen = (SRC / 'generator.html').read_text(encoding='utf-8')
    three = (SRC / 'vendor' / 'three.r128.min.js').read_text(encoding='utf-8')
    logo = (SRC / 'assets' / 'brand-logo.datauri').read_text(encoding='utf-8').strip()

    # inline the design engine and its data (src/app.html loads them as separate files when opened on its own)
    for tag, path in (('<script src="data/metalcraft.js"></script>', SRC / 'data' / 'metalcraft.js'), ('<script src="design.js"></script>', SRC / 'design.js'), ('<script src="data/connections.js"></script>', SRC / 'data' / 'connections.js'), ('<script src="data/detail-sheets.js"></script>', SRC / 'data' / 'detail-sheets.js'), ('<script src="core.js"></script>', SRC / 'core.js')):
        if app.count(tag) != 1:
            sys.exit(f'build: expected exactly one {tag} in src/app.html')
        app = app.replace(tag, '<script>\n' + path.read_text(encoding='utf-8').replace('</script', '<\\/script') + '\n</script>')

    if CDN not in gen:
        sys.exit('build: three.js <script src> tag not found in src/generator.html')
    gen = gen.replace(CDN, '<script>/* three.js r128 (MIT licence) embedded so the 3D view works offline */\n' + three + '\n</script>')

    # JSON string inside <script type="application/json">: "</" must not appear literally
    payload = json.dumps(gen).replace('</', '<\\/')
    for token, value in (('__GENERATOR__', payload), ('__BRAND_LOGO__', logo)):
        if app.count(token) != 1:
            sys.exit(f'build: expected exactly one {token} in src/app.html, found {app.count(token)}')
        app = app.replace(token, value)

    OUT.write_text(app, encoding='utf-8')
    print(f'build: wrote {OUT.name} ({OUT.stat().st_size/1e6:.2f} MB)')

    # client version: the same app in portal mode, with the published price list and company details
    cfg = (SRC / 'data' / 'portal-config.json').read_text(encoding='utf-8')
    json.loads(cfg)
    flag = ('<script>window.CR_PORTAL=true;document.documentElement.classList.add("portal")</script>\n'
            '<script>const PORTAL_CONFIG=' + cfg.replace('</', '<\\/') + ';</script>\n')
    anchor = '<script>\n/* Metalcraft Roofing Structural Guide'
    if app.count(anchor) != 1:
        sys.exit('build: portal anchor not found')
    portal = app.replace(anchor, flag + anchor).replace('<title>Cold Rolled Shed — 3D Model and Drawings</title>', '<title>Shed Designer</title>')
    PORTAL_OUT.write_text(portal, encoding='utf-8')
    print(f'build: wrote {PORTAL_OUT.name} ({PORTAL_OUT.stat().st_size/1e6:.2f} MB)')

if __name__ == '__main__':
    main()
