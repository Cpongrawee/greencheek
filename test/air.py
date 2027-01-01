"""Weather, room sheet, equipment, decorations and work record: python test/air.py phone|pc [look|use]"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

which = sys.argv[1] if len(sys.argv) > 1 else "phone"
part = sys.argv[2] if len(sys.argv) > 2 else ""
w, h = {"phone": (393, 851), "pc": (1440, 860)}[which]
MAKE = """([age, hour, kind, gear, coins]) => { const G = window.__gc, L = G.L, d = new Date(); d.setHours(hour, 0, 0, 0); G.skew = d.getTime() - Date.now(); const t = G.now(), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; Object.assign(b, { name: 'มะม่วง', seed: 7, hatched: t - age * L.DAY, at: t, last: t, trust: 60, peak: 60, up: t + 9e7 }); b.moult.next = t + 9e9; b.genes = L.founder(Math.random, { want: 'normal' }); b.skin = 'normal'; Object.assign(b.bar, { food: 80, water: 80, energy: 85, mood: 70, fun: 70, clean: 85, health: 90 });
  f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); f.work.coins = coins; Sky.setup(f, t); Object.assign(f.room, { seed: 5, since: t - 20 * L.DAY, pin: {} }, gear); for (let i = -1; i < 4; i++) f.room.pin[Sky.day(t) + i] = Array.isArray(kind) ? kind[Math.max(0, Math.min(kind.length - 1, i))] : kind; for (const k of ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly', 'b35', 'b55']) b.log.push([t, k]); G.start(f); G.Mind.M.roam = 999; }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    pg = ready(wire(b.new_context(viewport={"width": w, "height": h}).new_page(), logs))
    ev = pg.evaluate
    shot = lambda n, s=1: (ev(RUN, s), pg.screenshot(path=str(out / f"air-{which}-{n}.png")))
    txt = lambda s: " ".join(pg.inner_text(s).split())
    st = lambda: ev("[window.__gc.F.room, window.__gc.F.work.coins, window.__gc.B.mode.chill, window.__gc.B.mode.hot]")
    if part in ("", "look"):
        for n, a in {
            "mild": [12, 13, "mild", {}, 0],
            "snow": [12, 13, "snow", {}, 0],
            "storm": [12, 13, "storm", {}, 0],
            "hot": [12, 14, "hot", {}, 0],
            "snownight": [12, 20.5, "snow", {"heat": 5, "own": {"heat": 1}}, 0],
        }.items():
            ev(MAKE, a)
            ev(RUN, 7)
            shot(n, 0.5)
            print(n, txt("#air"), "|", txt("#say"), "|", [round(x, 2) for x in st()[2:]])
            ev("() => { const G = window.__gc; G.Mind.clear(); G.Mind.M.rest = 60; G.W.rest(); G.B.gaze = null; }")
            shot(n + "-pose", 2.5)
            if n in ("snow", "storm"):
                ev("() => { const G = window.__gc; G.Mind.enter(); }")
                ev(RUN, 9)
                ev("() => window.__gc.zoom(true)")
                shot(n + "-wide", 3)
    if part in ("", "use"):
        ev(MAKE, [12, 13, ["mild", "snow"], {}, 330])
        ev(RUN, 2)
        shot("bar", 0.5)
        print("top bar:", txt("#top"))
        assert ev(
            "() => [...document.querySelectorAll('#top > *')].filter(e => e.offsetWidth).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + .5; })"
        )
        pg.click("#air")
        pg.wait_for_timeout(500)
        shot("sheet", 0.3)
        print("room sheet:", txt("#body")[:260])
        heat = pg.locator("[data-g=heat]")
        up = heat.locator("[data-s='1']")
        up.click()
        up.click()
        assert st()[0]["heat"] == 2 and up.is_disabled()
        buy = heat.locator("[data-b]")
        buy.scroll_into_view_if_needed()
        buy.click()
        assert st()[1] == 330
        buy.click()
        assert st()[1] == 230 and st()[0]["own"]["heat"]
        up.click()
        assert st()[0]["heat"] == 3
        print("adjust and buy a heater: pass")
        shot("sheet2", 0.3)
        pg.click("#shx")
        pg.wait_for_timeout(400)
        ev("() => window.__gc.room()")
        pg.wait_for_timeout(450)
        shot("decor", 0.3)
        e = "[data-k=toy][data-i='1']"
        pg.click(e)
        assert st()[1] == 230
        pg.click(e)
        assert st()[1] == 180 and ev("window.__gc.F.decor.toy") == 1
        pg.click("[data-k=toy][data-i='0']")
        assert ev("window.__gc.F.decor.toy") == 0 and st()[1] == 180
        print("buy a decoration: pass")
        pg.click("#shx")
        pg.wait_for_timeout(400)
        ev(
            "() => { const G = window.__gc, t = G.now(), D = 864e5; const l = ['เขียนรายงาน', 'อ่านหนังสือ', '']; for (let d = 0; d < 28; d++) for (let i = 0; i < [3, 5, 2, 0, 4, 6, 3][d % 7]; i++) G.F.work.log.push([t - d * D - i * 36e5, l[(d + i) % 3], 1, 30]); G.F.work.log.push([t, '', 0, 9]); G.Desk.record(); }"
        )
        pg.wait_for_timeout(450)
        shot("rec7", 0.3)
        print("record:", txt("#body")[:200])
        pg.click("[data-t='2']")
        pg.wait_for_timeout(200)
        shot("rec30", 0.3)
        s = ev("JSON.parse(localStorage.getItem('greencheek-v1'))")
        assert s["room"]["heat"] == 3 and s["work"]["deco"] == ["toy1"]
        print("save: pass")
    print("\n".join(logs) or "no errors")
    b.close()
    assert not logs
