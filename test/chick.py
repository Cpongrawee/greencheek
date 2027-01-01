"""A chick of 4-7 days cannot fly to the bath, but must still be able to get clean: python test/chick.py"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

BIRD = """([g, o]) => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - 3 * L.DAY - g * L.GROW)), b = f.birds[0]; Object.assign(b, { name: 'มะม่วง', hatched: t - g * L.GROW, at: t, last: t, trust: 30, peak: 30, up: t + 9e7 }); f.begun = true; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Object.assign(b.bar, { food: 70, water: 70, energy: 80, mood: 70, fun: 70, clean: 10, health: 90 }, o || {}); b.log.push(...['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5'].map(k => [t, k])); G.start(f); }"""
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"]
    )
    logs = []
    pg = ready(wire(b.new_context(viewport={"width": 393, "height": 851}).new_page(), logs))
    ev = pg.evaluate
    txt = lambda s: " ".join(pg.inner_text(s).split())
    clean = lambda: ev("window.__gc.S.bar.clean")
    for g in (0.57, 0.75, 0.97):
        ev(BIRD, [g, None])
        ev(RUN, 1.5)
        pg.click("[data-a=wash]")
        pg.wait_for_timeout(350)
        print(f"age {g * 7:.1f} days, tray:", txt("#dock"))
        g == 0.75 and pg.screenshot(path=str(out / "chick-1-tray.png"))
        pg.click("[data-a=bath]")
        ev(RUN, 0.9)
        g == 0.75 and pg.screenshot(path=str(out / "chick-2-mist.png"))
        ev(RUN, 4)
        print("  clean", round(clean()), "|", txt("#say"))
        assert clean() > 70, "cannot be cleaned"
        assert ev("window.__gc.Mind.where()") == "home" and not ev("!!window.__gc.seq")
    ev(BIRD, [0.75, {"clean": 10, "health": 40}])
    ev("() => { const S = window.__gc.S, t = window.__gc.now(); S.sick = { since: t, dose: 0, next: t, by: 'dirt' }; }")
    ev(RUN, 1)
    pg.click("[data-a=wash]")
    pg.click("[data-a=bath]")
    ev(RUN, 5)
    assert clean() > 70
    print("can be wiped clean while ill from dirt: pass")
    ev(BIRD, [1.1, None])
    ev(RUN, 1)
    ev("() => { const M = window.__gc.Mind; M.M.roam = 999; M.clear(); }")
    pg.click("[data-a=wash]")
    pg.wait_for_timeout(300)
    assert "อาบน้ำ" in txt("#dock")
    pg.click("[data-a=bath]")
    ev(RUN, 9.5)
    assert ev("window.__gc.Mind.M.inPool")
    print("an older bird still uses the bath: pass")
    print("\n".join(logs) or "no errors")
    b.close()
    assert not logs
