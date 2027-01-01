"""Drawing pace: 30 when calm, 60 when touched or flying, 20 when another program is in use. The bird moves at every pace and the picture never gets less sharp by itself: python test/pace.py"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = """age => { const G = window.__gc, L = G.L, t = new Date().setHours(12, 0, 0, 0), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 70, peak: 70, skin: 'normal' }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 95, mood: 75, fun: 60, clean: 85, health: 95 }); b.log.push(...['eyes','color','perch','c2','c3','c4','c5','fly'].map(k => [t, k])); G.start(f); G.close(); }"""
# count the frames really drawn in a period, and check that the bird moves
COUNT = "ms => new Promise(ok => { const G = window.__gc, i = G.W.gl.info.render, a = i.frame, t0 = performance.now(), P = () => JSON.stringify([G.B.headWorld().toArray().map(x => +x.toFixed(4)), G.W.cam.position.toArray().map(x => +x.toFixed(4))]), p = P(); setTimeout(() => ok({ fps: (i.frame - a) / (performance.now() - t0) * 1000, moved: P() !== p }), ms); })"
STILL = "() => { const D = window.__gc.Mind; D.clear(); D.M.roam = D.M.seek = D.M.rest = 1e9; }"  # keep the bird in place, or it sometimes walks just then and draws at 60
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"]
    )
    logs = []
    bad = []

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    pg = ready(wire(b.new_context(viewport={"width": 1280, "height": 610}, device_scale_factor=1.5).new_page(), logs))
    pg.evaluate(MAKE, 30)
    pg.wait_for_timeout(1500)
    pg.evaluate(
        "() => { const M = window.__gc.Mind.M; M.roam = 1e9; window.__gc.B.play = () => null; window.__gc.roll(); }"
    )
    pg.evaluate(STILL)
    pg.wait_for_timeout(3500)
    r = pg.evaluate(COUNT, 3000)
    check("calm: about 30 and the bird moves", 26 < r["fps"] < 33 and r["moved"], r)
    pg.mouse.move(640, 250)
    pg.mouse.down()
    pg.mouse.move(660, 255)
    pg.mouse.up()
    r = pg.evaluate(COUNT, 2000)
    check("faster when touched", r["fps"] > 40 and r["moved"], r)
    pg.evaluate(STILL)
    pg.wait_for_timeout(3500)
    check("back to 30 after the touch", pg.evaluate("window.__gc.pace(performance.now())") == 30)
    pg.evaluate("() => { document.hasFocus = () => false; }")
    check("just switched programs: not slower yet", pg.evaluate("window.__gc.pace(performance.now())") == 30)
    check(
        "another program in use for over 15 seconds", pg.evaluate("window.__gc.pace(performance.now() + 16000)") == 20
    )
    pg.evaluate(
        "() => { const n = performance.now.bind(performance), r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => f(t + 20000)); }"
    )
    pg.wait_for_timeout(600)
    r = pg.evaluate(COUNT, 3000)
    check("another program in use: about 20 and the bird still moves", 17 < r["fps"] < 23 and r["moved"], r)
    check("sharpness was not lowered", pg.evaluate("window.__gc.sharp") == 1.5, pg.evaluate("window.__gc.sharp"))
    pg.evaluate("() => { document.hasFocus = () => true; window.__gc.Mind.enter(); }")
    q = 0
    for _ in range(12):
        pg.wait_for_timeout(300)
        q = max(q, pg.evaluate("window.__gc.Mind.air() ? window.__gc.pace(performance.now()) : 0"))
    check("60 in flight", q == 60, q)
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
