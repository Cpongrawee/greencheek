"""A wrong device clock must not kill the bird or stretch a session, and the bell must ring or ask for a tap: python test/clock.py [bird|timer|bell]"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 60, peak: 60, skin: 'normal', up: t + 9e8 }); Object.assign(b.bar, { food: 60, water: 70, energy: 80, mood: 70, fun: 70, clean: 80, health: 90 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Object.assign(f.work, o || {}); b.log.push(...['eyes','color','perch','c2','c3','c4','c5','fly'].map(k => [t, k])); G.start(f); G.save(); }"""
SPY = """() => { window.__osc = []; const P = AudioContext.prototype, c0 = P.createOscillator; P.createOscillator = function () { const o = c0.call(this), ac = this, s = o.start.bind(o), e = o.stop.bind(o), r = { at: 0, off: false, ac }; o.start = t => { r.at = t; window.__osc.push(r); s(t); }; o.stop = t => { if (t === undefined) r.off = true; e(t); }; return o; }; }"""
BELLS = "() => window.__osc.filter(o => !o.off).map(o => +((o.at - o.ac.currentTime) / 60).toFixed(1))"
want = sys.argv[1:] or ["bird", "timer", "bell"]
bad = []


def check(name, ok, got=""):
    print(("pass " if ok else "FAIL ") + name, got, flush=True)
    ok or bad.append(name)


with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"]
    )
    logs = []

    def page():
        pg = wire(b.new_context(viewport={"width": 393, "height": 851}).new_page(), logs)
        pg.add_init_script(f"({SPY})()")
        return ready(pg)

    txt = lambda pg, s: " ".join(pg.inner_text(s).split())
    bye = lambda pg: (
        pg.evaluate("document.getElementById('sheet').classList.contains('on')") and "ลาก่อน" in pg.text_content("#sht")
    )
    skew = lambda pg, days: pg.evaluate("d => { window.__gc.skew = d * 864e5; window.__gc.second(); }", days)
    S = lambda pg, k: pg.evaluate(f"window.__gc.S.{k}")
    left = lambda pg: pg.evaluate("(window.__gc.F.work.run.end - window.__gc.now()) / 6e4")

    if "bird" in want:
        pg = page()
        pg.evaluate(MAKE, [12, None])
        pg.evaluate(RUN, 6)
        skew(pg, 6)
        pg.evaluate(RUN, 2)
        dead = bye(pg)
        skew(pg, 0)
        pg.evaluate(RUN, 2)
        check(
            "clock six days ahead, then corrected: the bird is still here",
            dead and not S(pg, "dead") and S(pg, "bar.health") > 85 and not bye(pg),
            (S(pg, "bar.health"), "ขึ้นหน้าลาก่อน", dead),
        )
        pg.evaluate(MAKE, [12, None])
        skew(pg, 6)
        pg.evaluate(RUN, 2)
        pg.click("#fb")
        pg.wait_for_timeout(400)
        assert pg.evaluate("window.__gc.S.empty && window.__gc.F.work.graves.length === 1")
        pg.evaluate("window.__gc.save()")
        pg.reload()
        wait(pg)
        pg.evaluate(RUN, 2)
        check(
            "already put in the memorial, reopened with the right clock: the bird is back",
            S(pg, "name") == "มะม่วง"
            and not S(pg, "dead")
            and pg.evaluate("window.__gc.F.work.graves.length") == 0
            and not bye(pg),
            S(pg, "bar.health"),
        )
        pg.evaluate(MAKE, [12, None])
        skew(pg, -10)
        pg.evaluate(RUN, 1)
        skew(pg, 0)
        pg.evaluate(RUN, 1)
        check(
            "clock ten days behind, then corrected: the bird does not starve",
            not S(pg, "dead") and S(pg, "bar.food") > 50 and not bye(pg),
            S(pg, "bar.food"),
        )
        pg.evaluate(MAKE, [12, None])
        skew(pg, 6)
        pg.evaluate(RUN, 1)
        check("really away for six days: the bird still dies by the rules", bool(S(pg, "dead")))
        pg.close()

    if "timer" in want:
        pg = page()
        pg.evaluate(MAKE, [12, {"coins": 0}])
        pg.click("#work")
        pg.click("[data-k=go]")
        pg.wait_for_selector("[data-k=stop]")
        pg.wait_for_timeout(700)
        pg.evaluate("window.__gc.skew = 10 * 6e4")
        pg.wait_for_timeout(1100)
        a = left(pg)
        pg.evaluate("window.__gc.skew = -170 * 6e4")
        pg.wait_for_timeout(1300)
        check(
            "clock set back 3 hours during a session: the remaining time is the same",
            abs(a - left(pg)) < 0.2,
            (round(a, 1), round(left(pg), 1), txt(pg, ".big")),
        )
        old = pg.evaluate(
            "() => { const f = JSON.parse(JSON.stringify(window.__gc.F)), t = Date.now(); f.work.run = { kind: 'focus', at: t + 36e5, end: t + 90 * 6e4, label: '' }; f.birds.forEach(b => { b.at = b.last = t; }); return JSON.stringify(f); }"
        )
        pg.close()
        pg = wire(b.new_context(viewport={"width": 393, "height": 851}).new_page(), logs)
        pg.add_init_script("localStorage.setItem('greencheek-v1', " + __import__("json").dumps(old) + ")")
        ready(pg)
        pg.wait_for_timeout(700)
        check(
            "opened after the clock went back: the session is at most 30 minutes",
            29 < left(pg) <= 30.01,
            round(left(pg), 1),
        )
        pg.close()

    if "bell" in want:
        pg = page()
        pg.evaluate(MAKE, [12, None])
        pg.click("#work")
        pg.click("[data-k=go]")
        pg.wait_for_selector("[data-k=stop]")
        pg.wait_for_timeout(1200)
        n = pg.evaluate(BELLS)
        assert len(n) == 3 and min(n) > 29, n
        pg.evaluate("window.__gc.skew = 31 * 6e4")
        pg.wait_for_timeout(1500)
        n = pg.evaluate(BELLS)
        check(
            "computer slept past the end: the bell rings on waking and nothing old is left",
            sum(-0.2 < x < 0.1 for x in n) == 3 and not any(x > 6 for x in n),
            n,
        )
        pg.evaluate("() => { window.__gc.Desk.leave(); window.__gc.skew = 0; }")
        pg.evaluate(MAKE, [12, None])
        pg.click("#work")
        pg.click("[data-k=go]")
        pg.wait_for_timeout(700)
        assert not pg.is_visible("[data-k=bell]")
        pg.reload()
        wait(pg)
        pg.wait_for_timeout(1200)
        check(
            "reloaded during a session: the screen asks for a tap to turn on the bell",
            pg.is_visible("[data-k=bell]"),
            txt(pg, "#desk"),
        )
        pg.screenshot(path=str(out / "clock-bell-hint.png"))
        if pg.is_visible("[data-k=bell]"):
            pg.click("[data-k=bell]")
        else:
            pg.mouse.click(196, 60)
        pg.wait_for_timeout(1500)
        n = pg.evaluate(BELLS)
        check(
            "after the tap the bell is set again, the hint is gone and the session runs on",
            len(n) == 3 and not pg.is_visible("[data-k=bell]") and pg.is_visible("[data-k=stop]"),
            n,
        )
        pg.evaluate(
            "() => { const t = Date.now(); window.__gc.F.work.run = { kind: 'rest', at: t - 6e4, end: t + 24e4, label: '' }; window.__gc.save(); }"
        )
        pg.reload()
        wait(pg)
        pg.wait_for_timeout(800)
        assert pg.is_hidden("#desk")
        pg.mouse.click(196, 620)
        pg.wait_for_timeout(1500)
        n = pg.evaluate(BELLS)
        check("reloaded during a break: a tap anywhere turns on the bell", len(n) == 3, n)
        pg.evaluate("window.__gc.F.work.bell = false")
        pg.click("#work")
        pg.click("[data-k=go]")
        pg.wait_for_timeout(300)
        pg.reload()
        wait(pg)
        pg.wait_for_timeout(900)
        check("bell switched off: no hint", not pg.is_visible("[data-k=bell]"))
        pg.close()
    print("\n".join(logs) or "no errors")
    b.close()
if bad or logs:
    sys.exit(f"{len(bad)} checks failed")
print("all passed")
