"""The demo page: every button opens the game without errors, and the visitor's real save is never touched.

python test/demo.py            all buttons
python test/demo.py 0 3        only these buttons
GC_LANG=en opens the pages in English. Pictures go to shots/demo-*.png
"""

import os
import sys
import threading

from playwright.sync_api import sync_playwright

from rig import *

sys.path.insert(0, str(root / "lab"))
import serve

REAL = '{"v":2,"note":"a real bird"}'
server = serve.make(0)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = launch(p)
    logs = []
    pg = wire(browser.new_context(viewport={"width": 1280, "height": 720}).new_page(), logs)
    pg.on("requestfailed", lambda r: logs.append(f"not loaded: {r.url[-40:]} {r.failure}"))
    url = f"http://127.0.0.1:{server.server_port}/demo.html"
    pg.goto(url)
    lang = os.environ.get("GC_LANG", "th")
    pg.screenshot(path=str(out / f"demo-list-{lang}.png"))
    pg.evaluate("save => localStorage.setItem('greencheek-v1', save)", REAL)
    buttons = pg.locator("#list button")
    for i in [int(a) for a in sys.argv[1:]] or range(buttons.count()):
        pg.goto(url)
        name = buttons.nth(i).locator("b").inner_text()
        buttons.nth(i).click()
        pg.wait_for_url("**/index.html?demo")
        wait(pg)
        pg.evaluate(RUN, 1.5)
        pg.wait_for_timeout(400)
        pg.evaluate("window.__gc.save()") if pg.evaluate("typeof window.__gc.save") == "function" else None
        assert pg.evaluate("localStorage.getItem('greencheek-v1')") == REAL, "the real save was changed"
        pg.screenshot(path=str(out / f"demo-{i}-{lang}.png"))
        print("ok", name, flush=True)
    browser.close()
    print("\n".join(logs) or "no errors")
    assert not logs
