"""The picture fits the screen: sharp clock digits, start button on screen, chick's head below the top edge: python test/view.py [clock|rest|chick]   default: all"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

part = sys.argv[1:] or ["clock", "rest", "chick"]
MAKE = """age => { const G = window.__gc, L = G.L, t = new Date().setHours(10, 0, 0, 0), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 70, peak: 70 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 95, mood: 75, fun: 60, clean: 85, health: 95 }); b.up = t + 9e7; f.work.min = 120; ['เขียนรายงานบทที่สอง', 'อ่านหนังสือ', 'ภาษาอังกฤษ', 'งานกลุ่ม'].forEach((n, i) => f.work.log.push([t - 2 * L.DAY + i * 36e5, n, 1, 30])); for (const k of ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly'].slice(0, age > 7 ? 8 : 2)) b.log.push([t, k]); G.start(f); }"""
CROWN = "() => { const G = window.__gc, v = G.B.headWorld(); v.y += .48 * G.B.size; v.project(G.W.cam); return (1 - v.y) / 2 * innerHeight; }"
OUT = "() => [...document.querySelectorAll('#desk button, #desk input, #desk .big')].filter(e => e.offsetWidth).filter(e => { const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight + .5 || r.left < 0 || r.right > innerWidth + .5; }).map(e => e.dataset.k || e.className || e.id)"
LAP = "() => { const n = [...document.querySelectorAll('#desk .nook')].find(e => e.offsetWidth); if (!n) return ['ไม่มีปุ่มมุมจอ']; const a = n.getBoundingClientRect(); return [...document.querySelectorAll('#desk .what, #desk .big, #desk .won, #desk .plan, #desk input, #desk button:not(.nook)')].filter(e => e.offsetWidth).filter(e => { const t = document.createRange(); t.selectNodeContents(e); const r = e.matches('.what, .big, .won, .plan') ? t.getBoundingClientRect() : e.getBoundingClientRect(); return r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map(e => e.dataset.k || e.className || e.id); }"
with sync_playwright() as p:
    b = launch(p)
    logs = []
    bad = []

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    def page(w, h, d):
        return ready(wire(b.new_context(viewport={"width": w, "height": h}, device_scale_factor=d).new_page(), logs))

    if "clock" in part:
        pg = page(1280, 610, 1.5)
        pg.evaluate(MAKE, 14)
        pg.click("#work")
        pg.wait_for_selector("#lab")
        for w, h in (
            (1280, 540),
            (1280, 610),
            (1440, 860),
            (1707, 830),
            (1920, 950),
            (853, 830),
            (640, 610),
            (360, 640),
            (360, 670),
            (360, 700),
            (360, 745),
            (360, 780),
            (393, 851),
        ):
            pg.set_viewport_size({"width": w, "height": h})
            pg.wait_for_timeout(700)
            px = pg.evaluate(
                "parseFloat(getComputedStyle(document.querySelector('#desk .big')).fontSize) * devicePixelRatio"
            )
            o = pg.evaluate(OUT)
            q = pg.evaluate(LAP)
            n = pg.locator("#desk .recent button").count()
            check(f"start screen {w}x{h}", n == 4 and not o and not q and px <= 320, (n, o, q, round(px)))
            w == 360 and pg.screenshot(path=str(out / f"view-ready-{w}x{h}.png"))
        pg.set_viewport_size({"width": 1280, "height": 610})
        pg.wait_for_timeout(200)
        pg.screenshot(path=str(out / "view-ready.png"))
        pg.close()
    if "rest" in part:  # session over: little text, clearly a break, and the finish button visible without scrolling
        pg = page(1280, 610, 1.5)
        pg.evaluate(MAKE, 14)
        pg.evaluate(
            "() => { const G = window.__gc, t = G.now(); G.F.work.run = { kind: 'focus', at: t - 1799e3, end: t + 1e3, label: '' }; G.Desk.resume(); }"
        )
        pg.wait_for_selector("#desk [data-k=home]")
        s = " ".join(pg.inner_text("#desk").split())
        see = pg.evaluate(
            "() => [...document.querySelectorAll('#desk .what, #desk .won, #desk button')].filter(e => e.offsetWidth > 1).map(e => [...e.childNodes].filter(n => !(n.classList && n.classList.contains('sr'))).map(n => n.textContent).join(''))"
        )
        check(
            "only what is needed",
            see == ["พัก", "+10", "วันนี้ 30 นาที", "เสร็จแล้ว", "ทำต่อ 120 นาที"] and "ได้ 10 เหรียญ" in s,
            see,
        )
        for w, h in (
            (1280, 540),
            (1280, 610),
            (1440, 860),
            (1707, 830),
            (1920, 950),
            (853, 830),
            (640, 610),
            (360, 640),
            (851, 393),
        ):
            pg.set_viewport_size({"width": w, "height": h})
            pg.wait_for_timeout(250)
            o = pg.evaluate(OUT)
            q = pg.evaluate(LAP)
            check(f"break screen {w}x{h}", not o and not q, (o, q))
            w in (1280, 360, 851) and pg.screenshot(path=str(out / f"view-rest-{w}x{h}.png"))
        pg.set_viewport_size({"width": 1280, "height": 610})
        pg.click("#desk [data-k=rec]")
        pg.wait_for_timeout(500)
        check("the corner button opens the record", pg.is_hidden("#desk") and "บันทึกการทำงาน" in pg.inner_text("#sheet"))
        pg.click("#shx")
        pg.wait_for_timeout(400)
        pg.click("#work")
        pg.wait_for_selector("#desk .won")
        pg.click("#desk [data-k=home]")
        pg.wait_for_timeout(200)
        check(
            "Done leaves the screen with all coins",
            pg.is_hidden("#desk") and pg.evaluate("window.__gc.F.work.coins") == 10,
        )
        pg.close()
    if "chick" in part:
        pg = page(1280, 610, 1)
        for age in (2.6, 3.3, 3.84):
            pg.set_viewport_size({"width": 1280, "height": 610})
            pg.evaluate(MAKE, age)
            r = []
            for _ in range(3):
                pg.evaluate(RUN, 0.8)
                r.append(pg.evaluate(CROWN))
            pg.set_viewport_size({"width": 1707, "height": 830})
            pg.wait_for_timeout(150)
            pg.evaluate(RUN, 0.3)
            r.append(pg.evaluate(CROWN))
            check(f"chick in the nest, day {age}", min(r) > 50, [round(x) for x in r])
            pg.set_viewport_size({"width": 1280, "height": 610})
            pg.click("[data-a=hand]")
            pg.evaluate(RUN, 5)
            q = pg.evaluate(CROWN)
            check(f"chick in the hand, day {age}", q > 50, round(q))
        pg.screenshot(path=str(out / "view-chick.png"))
        pg.close()
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
