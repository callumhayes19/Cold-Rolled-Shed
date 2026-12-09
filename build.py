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
  src/data/detail-sheets.js  standard connection sheets + individual typical details (from the standard details DXF)

Output: ColdRolledShedDesigner.html  (the full app: design, engineering, drawings, quotes, inbox)
        Both open straight from disk; nothing else needed.
Run:    python3 build.py
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'ColdRolledShedDesigner.html'
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'

def main():
    app = (SRC / 'app.html').read_text(encoding='utf-8')
    gen = (SRC / 'generator.html').read_text(encoding='utf-8')
    three = (SRC / 'vendor' / 'three.r128.min.js').read_text(encoding='utf-8')
    logo = (SRC / 'assets' / 'brand-logo.datauri').read_text(encoding='utf-8').strip()

    # inline every local <script src="..."> (data, design engine, core, ui/*.js) in page order
    def inline(m):
        path = SRC / m.group(1)
        if not path.is_file():
            sys.exit(f'build: {m.group(1)} not found')
        return '<script>\n' + path.read_text(encoding='utf-8').replace('</script', '<\\/script') + '\n</script>'
    app = re.sub(r'<script src="(?!https?:)([^"]+)"></script>', inline, app)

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


if __name__ == '__main__':
    main()
