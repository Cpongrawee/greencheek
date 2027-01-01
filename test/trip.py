"""Trips in the real game: python test/trip.py [go|storm|book|edge] [phone|pc]   default: go phone"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

part = sys.argv[1] if len(sys.argv) > 1 else "go"
which = sys.argv[2] if len(sys.argv) > 2 else "phone"
w, h = {"phone": (393, 851), "pc": (1440, 860)}[which]
MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = new Date().setHours(o.h || 10, o.m || 0, 0, 0), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 70, peak: 70, skin: 'normal' }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); if (o.storm) { f.room.since = t - 30 * L.DAY; f.room.pin = {}; for (let d = -1; d < 3; d++) f.room.pin[Sky.day(t) + d] = 'storm'; } Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 90, mood: 75, fun: 60, clean: 80, health: 95 }, o.bar || {}); Object.assign(f.trip, o.trip || {}); b.trips.n = o.n || 0; ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly', 'b35', 'b55'].forEach(k => b.log.push([t, k])); G.start(f); }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    ctx = b.new_context(viewport={"width": w, "height": h})
    pg = ready(wire(ctx.new_page(), logs))
    ev = pg.evaluate
    step = lambda n=1: ev(RUN, n)
    txt = lambda s: " ".join(pg.inner_text(s).split())
    shot = lambda n: (ev(RUN, 0.1), pg.screenshot(path=str(out / f"trip-{which}-{n}.png")))
    skip = lambda m: ev("m => { const G = window.__gc; G.skew = G.now() - Date.now() + m * 6e4; }", m)
    T = lambda: ev("window.__gc.F.trip")
    S = lambda k: ev("k => window.__gc.S[k]", k)
    on = lambda: ev("document.getElementById('sheet').classList.contains('on')")

    def go(wave=True):  # start a session and wait for the clock screen
        pg.click("#work")
        pg.wait_for_selector("[data-k=go]")
        pg.click("[data-k=go]")
        if wave:
            assert pg.is_hidden("#desk"), "the bird must be seen flying out first"
            step(1.2)
            shot("1-mood")
            step(3.6)
            assert not ev("window.__gc.B.root.visible"), "the bird is still on screen"
        pg.wait_for_selector("[data-k=stop]")

    def home():  # session over: back to the bird, which flies to its perch before the sheet opens by itself
        skip(30.2)
        pg.wait_for_timeout(1200)
        assert pg.query_selector("[data-k=home]"), (
            txt("#desk"),
            logs,
            ev("window.__gc.F.work.run"),
            ev("window.__gc.now()"),
        )
        m = txt("#desk")
        pg.click("[data-k=home]")
        pg.wait_for_timeout(100)
        return m

    if part == "go":
        ev(MAKE, [12, {"trip": {"owed": 9}}])
        step(2)
        pg.click("#work")
        pg.wait_for_selector(".plan")
        print("before leaving:", txt(".plan"))
        assert "ออกไปเที่ยว" in txt(".plan")
        shot("0-plan")
        pg.click("[data-k=home]")
        pg.wait_for_timeout(200)
        go()
        print("working:", txt("#desk"))
        assert "ออกไปเที่ยวแล้ว" in txt("#desk") and "สวน" not in txt("#desk")
        shot("2-clock")
        e0 = ev("window.__gc.S.bar.energy")
        m = home()
        print("bell:", m)
        assert "กลับถึงบ้าน" in m and "เสร็จแล้ว" in m
        assert ev("window.__gc.F.work.coins") == 10
        step(1.5)
        assert not on()
        shot("3-back")
        step(9)
        pg.wait_for_timeout(500)
        assert on(), txt("#say")
        pg.wait_for_timeout(2500)
        shot("4-gift")
        print("sheet:", txt("#sheet"))
        assert "เมล็ดปริศนา" in txt("#sheet")
        k = T()
        assert k["news"] == [] and len(k["rows"]) == 1 and len(k["seeds"]) == 1 and S("trips")["n"] == 1
        assert ev("window.__gc.S.bar.energy") < e0 - 7
        pg.click("#pl")
        step(2)
        shot("5-planted")
        assert len(T()["plants"]) == 1 and "ยังเป็นความลับ" in txt("#body") and ev("window.__gc.W.shot()") == "garden"
        pg.click("#shx")
        step(1)
        assert ev("window.__gc.W.shot()") != "garden" and ev("window.__gc.B.root.visible")
        shot("6-home")
        s = ev("JSON.parse(localStorage.getItem('greencheek-v1'))")
        assert len(s["trip"]["plants"]) == 1
        print("leave, return, plant and save: pass")
    if part == "storm":
        ev(MAKE, [12, {"storm": 1}])
        step(2)
        pg.click("#work")
        pg.wait_for_selector(".plan")
        assert "พายุ" in txt(".plan"), (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        pg.click("[data-k=home]")
        pg.wait_for_timeout(200)
        go()
        assert "กังวล" in txt("#desk"), (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        home()
        step(3)
        assert S("wet") > 0.8, S("wet")
        shot("7-wet")
        step(8)
        pg.wait_for_timeout(500)
        assert on() and "ตัวเปียก" in pg.text_content("#sheet"), (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        pg.wait_for_timeout(2500)
        shot("8-wetsheet")
        h0 = ev("window.__gc.S.bar.health")
        assert h0 > 90, (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        pg.click("#shx")
        pg.wait_for_timeout(300)
        step(1)
        assert pg.is_visible("[data-a=towel]"), (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        shot("9-dock")
        pg.click("[data-a=towel]")
        step(1.2)
        shot("10-towel")
        step(4)
        assert S("wet") == 0 and ev("window.__gc.B.wet") < 0.1, (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        assert not pg.query_selector("[data-a=towel]"), (
            txt("#say"),
            txt("#dock"),
            on(),
            ev("(({wet, sick, risk, bar}) => ({wet, sick, risk, bar}))(window.__gc.S)"),
            ev("window.__gc.B.wet"),
            ev("window.__gc.Mind.M.job"),
        )
        print("storm and towel: pass")
    if part == "book":
        ev(MAKE, [20, {"n": 12}])
        ev(
            "() => { const F = window.__gc.F, T = F.trip, t = window.__gc.now(), L = window.__gc.L; T.n = 12; T.who[1] = ['มะม่วง', 'normal', 5]; Object.values(Trip.FINDS).flat().forEach((x, i) => { if (i % 5) T.got[x[0]] = [t, 1 + i % 3, 1]; }); for (let i = 0; i < 9; i++) T.rows.push([t - (9 - i) * 36e5, 1, i % 2 ? 'orchard' : 'yard', i % 2, i % 5, 'peg', 1.3, 0]); Object.keys(Trip.PLANTS).forEach((k, i) => T.plants.push([k, t - 9 * L.DAY])); T.seeds = ['sun']; }"
        )
        step(1.2)
        pg.click("[data-a=more]")
        step(0.3)
        shot("11-more")
        pg.click("[data-a=trip]")
        pg.wait_for_timeout(500)
        shot("12-book")
        pg.click("[data-f=key]")
        pg.wait_for_timeout(300)
        shot("13-pick")
        assert "กุญแจ" in txt(".got.big")
        pg.click("[data-show]")
        pg.wait_for_timeout(500)
        assert T()["show"] == ["key"] and ev("window.__gc.W.shot()") == "garden"
        step(2)
        shot("14-garden")
        pg.click("[data-t=pic]")
        pg.wait_for_timeout(6000)
        assert ev("window.__gc.W.shot()") != "garden" and len(pg.query_selector_all(".shot")) == 6
        shot("15-photos")
        pg.click("#mr")
        pg.wait_for_timeout(500)
        assert len(pg.query_selector_all(".shot")) == 9
        pg.click("[data-t=got]")
        over = ev(
            "() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('body').scrollWidth <= document.getElementById('body').clientWidth"
        )
        assert over
        pg.click("#shx")
        print("collection: pass")
    if part == "edge":
        ev(MAKE, [12, {}])
        step(1)
        pg.click("#work")
        pg.click("[data-k=stay]")
        assert "อยู่บ้าน" in txt(".plan")
        pg.click("[data-k=go]")
        pg.wait_for_selector("[data-k=stop]")
        assert "trips" not in ev("window.__gc.F.work.run")
        m = home()
        step(9)
        assert "กลับถึงบ้าน" not in m and not on() and T()["owed"] == 1
        print("stay home: pass")
        ev(MAKE, [12, {}])
        step(1)
        go()
        pg.click("[data-k=stop]")
        print(txt("[data-k=stop]"))
        assert "มือเปล่า" in txt("[data-k=stop]")
        pg.click("[data-k=stop]")
        step(2)
        assert (
            T()["rows"] == []
            and S("trips")["n"] == 0
            and ev("window.__gc.B.root.visible")
            and "ไม่มีอะไรติดมา" in txt("#say")
            and ev("window.__gc.S.bar.energy") > 88
        )
        print("stopping early: pass")
        for o, word in (
            ({"h": 20, "m": 40}, "เวลานอน"),
            ({"bar": {"energy": 18}}, "เหนื่อย"),
            ({"bar": {"food": 12}}, "หิว"),
        ):
            ev(MAKE, [12, o])
            step(0.5)
            pg.click("#work")
            print("cannot go:", txt(".plan"))
            assert word in txt(".plan")
            pg.click("[data-k=home]")
            pg.wait_for_timeout(100)
        ev(MAKE, [5, {}])
        step(0.5)
        pg.click("#work")
        print("chick:", txt(".plan"))
        assert "ปีกแข็งแรง" in txt(".plan")
        pg.click("[data-k=home]")
        pg.wait_for_timeout(100)
        # closed while the bird is away and reopened after the end: the find is waiting and the result is the same
        ev(MAKE, [12, {}])
        step(1)
        go()
        f = ev("() => { const G = window.__gc; return JSON.parse(JSON.stringify(G.F)); }")
        res = []
        for m in (40, 90):
            ev(
                "([f, m]) => { const G = window.__gc; if (G.Desk.on()) G.Desk.leave(); G.skew = f.work.run.at + m * 6e4 - Date.now(); G.start(JSON.parse(JSON.stringify(f))); }",
                [f, m],
            )
            step(10)
            assert on(), txt("#say")
            res.append(T()["rows"])
            assert ev("window.__gc.F.work.coins") == 10
            pg.click("#shx")
            pg.wait_for_timeout(400)
        assert res[0] == res[1]
        print("closed during a session: pass")
        # Read the screen at once: the test turned the clock back on this same page, and at the next tick of the work clock (within half a second) the game ends this session
        s = ev(
            "f => { const G = window.__gc; if (G.Desk.on()) G.Desk.leave(); G.skew = f.work.run.at + 12 * 6e4 - Date.now(); G.start(JSON.parse(JSON.stringify(f))); return !!document.querySelector('[data-k=stop]') && document.getElementById('desk').innerText; }",
            f,
        )
        assert s and "ออกไปเที่ยวแล้ว" in s, s
        print("reopened during a session: pass")
    print("\n".join(logs) or "no errors")
    b.close()
    assert not logs
