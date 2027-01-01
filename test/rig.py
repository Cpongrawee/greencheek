"""Shared by all tests: opens the browser with the real fonts of the game and a local copy of three.js"""

import base64
import os, pathlib

root = pathlib.Path(__file__).parent.parent
out = root / "shots"
(root / "shots").mkdir(exist_ok=True)
three = (root / "node_modules/three/build/three.min.js").read_text(encoding="utf-8")
ARGS = [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--allow-file-access-from-files",
]
RUN = "(n) => { const g = window.__gc; for (let i = 0; i < n * 30; i++) g.step(1 / 30); g.W.render(); }"


def fonts():
    css = ""
    for fam, ws in (("Anuphan", (400, 500, 600, 700)), ("Trirong", (600, 700))):
        for w in ws:
            for sub, rng in (("latin", "U+0000-00FF,U+2013-2014,U+2026"), ("thai", "U+0E01-0E5B,U+200C-200D,U+25CC")):
                d = base64.b64encode(
                    (
                        root / f"node_modules/@fontsource/{fam.lower()}/files/{fam.lower()}-{sub}-{w}-normal.woff2"
                    ).read_bytes()
                ).decode()
                css += f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{rng}}}"
    return css


FONT = fonts()
# The tests check the original Thai text. GC_LANG=en opens the game in English instead
START = "window.__test = true; try { localStorage.setItem('greencheek-lang', '%s'); } catch {}" % os.environ.get(
    "GC_LANG", "th"
)


def wire(pg, logs=None):
    if logs is not None:
        pg.on("pageerror", lambda e: logs.append(f"{e} {e.stack}"[:900]))
    pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(body=three, content_type="text/javascript"))
    pg.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(body=FONT, content_type="text/css"))
    pg.add_init_script(START)
    return pg


def launch(p, *more):
    return p.chromium.launch(channel="chrome", args=ARGS + list(more))


def wait(pg):  # asks once at a time with evaluate, because wait_for_function uses eval, which the CSP forbids
    for _ in range(100):
        if pg.evaluate("() => !!(window.__gc && window.__gc.S)"):
            return
        pg.wait_for_timeout(200)
    raise TimeoutError("the game did not open")


def ready(pg, url=None):
    pg.goto(url or (root / "index.html").as_uri())
    wait(pg)
    pg.evaluate("() => document.fonts.ready")
    return pg
