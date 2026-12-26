"""Traces the die-cut outlines once, so the page need not: -> assets/outlines.json  (see fromDrawing, lib/paperkit-2d.js)
   python3 tools/make_outlines.py            rebuild, after a drawing has changed (a changed one only costs speed)
                                             or the tracing itself (else the page keeps the old outlines!)
   python3 tools/make_outlines.py --check    build nothing: report outlines that are missing, stale or different
   ... [--check] 0:2                         only PAGES[0:2] (a full run takes some minutes): adds to the file
Needs Playwright with Chrome (as the capture tools) and the network for three.js. No server: the files are served here."""
import json, pathlib, sys
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/outlines.json'
URL = 'http://paper.invalid/'
TYPES = {'.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg',
         '.png': 'image/png', '.woff2': 'font/woff2'}
PARTS = {'country': 28500, 'village': 24400, 'wharf': 19400, 'bridge': 14400, 'inn': 11500, 'street': 8500, 'gate': 5300, 'city': 1800}
# the whole scroll travelled both ways and every part alone: what is drawn first may change a later drawing
PAGES = [('?at=28500', list(PARTS.values())), ('?at=1800', list(PARTS.values())[::-1]),
         *[(f'?seg={p}', None) for p in PARTS]]


def serve(route):
    rel = unquote(urlsplit(route.request.url).path).lstrip('/') or 'index.html'
    f = ROOT / rel
    if rel == 'assets/outlines.json':                          # an empty table: every outline is traced and noted
        return route.fulfill(body='{}', content_type='application/json')
    if not f.is_file():
        return route.fulfill(status=404, body='no')
    route.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, 'application/octet-stream'))


def trace(pages):
    found = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal', '--enable-gpu'])
        for query, places in pages:
            page, errors = browser.new_page(viewport={'width': 1280, 'height': 720}), []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route(URL + '**', serve)
            page.goto(URL + query)
            page.wait_for_function('window.__papercraft && window.__outlines?.table', timeout=60000)
            for x in places or []:
                page.evaluate('x => __scroll.snap(x)', x)
                page.wait_for_function('() => !__scroll.busy', timeout=60000, polling=100)
            got = page.evaluate('() => [...__outlines.missed]')
            page.close()
            if errors:
                sys.exit(f'{query}: {errors[:3]}')
            for key, points in got:                            # as steps from point to point
                steps, last = [], (0, 0)
                for p in points:
                    steps += [p[0] - last[0], p[1] - last[1]]
                    last = p
                found[key] = steps
            print(f'{query}: {len(got)} outlines, {len(found)} in all', flush=True)
        browser.close()
    return found


if __name__ == '__main__':
    span = next((a for a in sys.argv[1:] if ':' in a), None)
    found = trace(PAGES[slice(*(int(v) if v else None for v in span.split(':')))] if span else PAGES)
    old = json.loads(OUT.read_text()) if OUT.is_file() else {}
    if '--check' in sys.argv:
        missing, stale = found.keys() - old.keys(), () if span else old.keys() - found.keys()
        wrong = [k for k in found.keys() & old.keys() if found[k] != old[k]]
        print(f'{len(found)} traced: {len(missing)} missing, {len(stale)} stale, {len(wrong)} different')
        sys.exit(1 if missing or stale or wrong else 0)
    if span:
        found = {**old, **found}
    OUT.write_text(json.dumps(dict(sorted(found.items())), separators=(',', ':')))
    print(f'{OUT.relative_to(ROOT)}: {len(found)} outlines, {OUT.stat().st_size // 1024} KB')
