"""Work and money: work clock, coins, shop, illness, death, memorial, new egg, on computer and phone screens"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 60, peak: 60, skin: 'normal', up: t + 9e7 }); Object.assign(b.bar, { food: 60, water: 70, energy: 80, mood: 70, fun: 70, clean: 80, health: 90 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Object.assign(f.work, o || {}); b.log.push([t, 'eyes'], [t, 'color'], [t, 'perch'], [t, 'c2'], [t, 'c3'], [t, 'c4'], [t, 'c5'], [t, 'fly']); G.start(f); }"""
sizes = {"phone": (393, 851), "pc": (1440, 860)}
which = sys.argv[1] if len(sys.argv) > 1 else "phone"
w, h = sizes[which]

with sync_playwright() as p:
    b = launch(p)
    logs = []
    pg = ready(wire(b.new_context(viewport={"width": w, "height": h}).new_page(), logs))
    ev = pg.evaluate
    shot = lambda n: (ev(RUN, 1.2), pg.screenshot(path=str(out / f"focus-{which}-{n}.png")))
    step = lambda n=1: ev(RUN, n)
    txt = lambda s: " ".join(pg.inner_text(s).split())
    W = lambda: ev("window.__gc.F.work")
    skew = lambda m: ev("m => { window.__gc.skew = m * 6e4; }", m)
    over = lambda: ev(
        "() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#top > *')].filter(e => e.offsetWidth).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + .5; })"
    )

    ev(MAKE, [12, None])
    ev(
        "() => { const G = window.__gc; G.F.trip.home = G.L.dayKey(G.now()); }"
    )  # keep the bird home. This test is about work and money, trips are in trip.py and long.py
    step(2)
    shot("1-bird")
    assert over(), "the top bar is wider than the screen"
    print("top bar:", txt("#top"))
    # work one session
    pg.click("#work")
    pg.wait_for_selector("#lab")
    shot("2-ready")
    pg.fill("#lab", "เขียนรายงาน")
    pg.click("[data-k=go]")
    pg.wait_for_selector("[data-k=stop]")
    assert W()["run"]["kind"] == "focus"
    pg.wait_for_timeout(1200)
    shot("3-focus")
    print("working:", txt("#desk"), "|", pg.title())
    skew(31)
    pg.wait_for_selector("[data-k=home]")
    assert W()["coins"] == 10
    shot("4-rest")
    print("finished:", txt("#desk"))
    pg.click("[data-k=home]")
    pg.wait_for_timeout(600)
    step(1)
    assert pg.is_hidden("#desk") and W()["run"]["kind"] == "rest"
    shot("5-back")
    print("break:", txt("#top"))
    skew(37)
    pg.wait_for_timeout(700)
    assert W()["run"] is None
    print("break over:", txt("#say"))
    # stopping early takes two taps
    pg.click("#work")
    pg.click("[data-k=go]")
    pg.wait_for_selector("[data-k=stop]")
    pg.click("[data-k=stop]")
    assert W()["run"]
    pg.wait_for_timeout(100)
    pg.click("[data-k=stop]")
    assert W()["run"] is None and W()["coins"] == 10 and pg.is_hidden("#desk")
    print("stopping early: pass")
    # shop
    ev("() => { window.__gc.F.work.coins = 95; }")
    pg.click("#coin")
    pg.wait_for_timeout(450)
    shot("6-shop")
    pg.click("[data-buy=greens]")
    pg.click("[data-buy=med]")
    k = W()
    assert k["coins"] == 65 and len(k["fresh"]["greens"]) == 1 and k["stock"]["med"] == 4
    ev("document.getElementById('body').scrollTop = 9999")
    shot("7-shop2")
    print("shop:", txt("#body")[:120])
    pg.click("#shx")
    pg.wait_for_timeout(400)
    # fill the cup from the supplies, and open the shop when they run out
    ev("() => { const G = window.__gc; G.F.cage.food.left = 10; G.open('food'); }")
    step(0.5)
    shot("8-tray")
    pg.click("[data-a=f-greens]")
    step(5)
    assert len(W()["fresh"]["greens"]) == 0 and ev("window.__gc.F.cage.food.id") == "greens"
    ev("() => { const G = window.__gc; G.Mind.stop(); G.open('food'); }")
    pg.click("[data-a=f-corn]")
    pg.wait_for_timeout(300)
    shot("8b-out")
    assert "หมดแล้ว" in txt("#body"), (
        txt("#body")[:80],
        txt("#say"),
        txt("#dock"),
        ev("[window.__gc.Mind.M.job, window.__gc.hand.on, !!window.__gc.seq]"),
    )
    pg.click("#shx")
    print("filling the cup and running out: pass")
    pg.wait_for_timeout(400)
    # critically ill
    ev(
        "() => { const G = window.__gc, S = G.S, t = G.now(); S.bar.health = 12; S.low = t - 5 * 36e5; S.sick = { since: t, dose: 0, next: t, by: 'food' }; G.vet(); }"
    )
    pg.wait_for_timeout(450)
    shot("9-health")
    print("health:", txt("#body")[:170])
    m0 = W()["stock"]["med"]
    pg.click("#pill")
    step(3)
    assert W()["stock"]["med"] == m0 - 1 and ev("window.__gc.S.sick.dose") == 1
    assert ev("window.__gc.S.bar.health") > 25
    print("medicine: pass")
    # death
    ev("() => { const S = window.__gc.S; S.bar.food = 0; S.dead = window.__gc.now(); S.cause = 'food'; }")
    step(1.5)
    pg.wait_for_selector("#fb")
    pg.wait_for_timeout(450)
    shot("10-farewell")
    print("farewell:", txt("#sheet")[:150])
    pg.click("#fb")
    pg.wait_for_timeout(400)
    step(2)
    assert ev("window.__gc.S.empty") and len(W()["graves"]) == 1
    shot("11-empty")
    print("empty home:", txt("#dock"), "|", txt("#say"))
    assert over()
    pg.click("[data-a=mem]")
    pg.wait_for_timeout(450)
    shot("12-memorial")
    print("memorial:", txt("#body"))
    pg.click("#shx")
    pg.wait_for_timeout(400)
    # new egg
    ev("() => { window.__gc.F.work.coins = 500; }")
    step(1.2)
    pg.click("[data-a=new]")
    pg.wait_for_timeout(400)
    pg.click("#egg")
    pg.click("#egg")
    pg.wait_for_timeout(400)
    step(2)
    assert W()["coins"] == 20 and not ev("!!window.__gc.S.empty") and ev("window.__gc.W.egg.g.visible")
    shot("13-newegg")
    print("new egg:", txt("#top"), "|", txt("#dock"))
    assert over()
    s = ev("JSON.parse(localStorage.getItem('greencheek-v1'))")
    assert s["work"]["coins"] == 20 and len(s["work"]["graves"]) == 1 and len(s["birds"]) == 1
    print("save: pass")
    print("\n".join(logs) or "no errors")
    b.close()
    assert not logs
