import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
(ROOT / "shots").mkdir(exist_ok=True)
import functools, http.server, sys, threading

sys.path.insert(0, str(ROOT / "test"))
from playwright.sync_api import sync_playwright
from rig import *

CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'"


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        super().end_headers()


class Srv(http.server.ThreadingHTTPServer):
    request_queue_size = (
        128  # the normal queue holds 5 connections, so some files were refused and the game did not open
    )


srv = Srv(("127.0.0.1", 0), functools.partial(H, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = launch(p, "--autoplay-policy=document-user-activation-required")
    cx = b.new_context(viewport={"width": 393, "height": 851}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = cx.new_page()
    logs = []
    pg.on("console", lambda m: m.type == "error" and logs.append(m.text[:240]))
    wire(pg, logs)
    ready(pg, f"http://127.0.0.1:{srv.server_port}/index.html")
    T = lambda a: (pg.tap(a), pg.wait_for_timeout(420), pg.evaluate(RUN, 0.6))
    say = lambda: pg.inner_text("#say")
    T("#snd")
    print("speaker:", say())
    T("[data-a=begin]")
    print("start:", say())
    T("[data-a=heat]")
    x = pg.locator("#hs").bounding_box()
    pg.touchscreen.tap(x["x"] + x["width"] * 0.5, x["y"] + x["height"] / 2)
    pg.wait_for_timeout(200)
    print("tap the middle of the warmth bar:", pg.inner_text("#hv"), say())
    T("[data-a=ok]")
    T("[data-a=turn]")
    print("turn the egg:", say())
    T("[data-a=torch]")
    print("candling:", say())
    T("[data-a=torch]")
    T("[data-a=more]")
    T("[data-a=room]")
    box = lambda: pg.locator("#sheet header").bounding_box()
    r = box()
    for _ in range(40):  # wait until the sheet has stopped moving before swiping
        pg.wait_for_timeout(250)
        n = box()
        if n["y"] < 851 and n["y"] == r["y"]:
            break
        r = n
    cdp = cx.new_cdp_session(pg)
    y = r["y"] + 14
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 190, "y": y}]})
    for i in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 190, "y": y + i * 16}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    pg.wait_for_timeout(500)
    print(
        "swipe the sheet down to close:",
        not pg.evaluate("() => document.getElementById('sheet').classList.contains('on')"),
    )
    T("[data-a=more]")
    pg.touchscreen.tap(200, 300)
    pg.wait_for_timeout(300)
    print("tap empty space to close the tray:", " ".join(pg.inner_text("#dock").split())[:40])
    print(list(dict.fromkeys(logs)) or "no errors and nothing was blocked")
    b.close()
srv.shutdown()
