"""Session lengths in the real game: python test/long.py [pick|full|stop|late|two] [pc|phone|side]   default: pick pc"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

part = sys.argv[1] if len(sys.argv) > 1 else "pick"
which = sys.argv[2] if len(sys.argv) > 2 else "pc"
w, h = {"pc": (1440, 860), "phone": (360, 740), "side": (851, 393)}[which]
MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = new Date().setHours(o.h || 10, o.m || 0, 0, 0), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 70, peak: 70, skin: 'normal' }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 95, mood: 75, fun: 60, clean: 85, health: 95 }, o.bar || {}); b.moult.next = t + 90 * L.DAY; b.up = 0; for (const k of ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly']) b.log.push([t, k]); Object.assign(f.work, o.work || {}); if (G.Desk.on()) G.Desk.leave(); G.start(f); }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    bad = []
    pg = ready(wire(b.new_context(viewport={"width": w, "height": h}).new_page(), logs))
    ev = pg.evaluate
    pg.set_default_timeout(9000)

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    step = lambda n=1: ev(RUN, n)
    txt = lambda s: " ".join(pg.inner_text(s).split())
    shot = lambda n: (ev(RUN, 0.1), pg.screenshot(path=str(out / f"long-{which}-{n}.png")))
    W = lambda: ev("window.__gc.F.work")
    T = lambda: ev("window.__gc.F.trip")
    to = lambda m: (
        ev("m => { const G = window.__gc; G.skew = G.F.work.run.at + m * 6e4 - Date.now(); }", m),
        pg.wait_for_timeout(1100),
    )
    on = lambda: ev("document.getElementById('sheet').classList.contains('on')")
    fits = lambda: ev(
        "() => { const d = document.getElementById('desk'), c = d.getBoundingClientRect(); return d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('.big, .times button, .acts button, .lab input')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= -1 && r.right <= innerWidth + 1; }) && d.querySelector('.big').scrollWidth <= innerWidth; }"
    )

    def go(m, o={}):
        ev(MAKE, [12, o])
        step(1)
        pg.click("#work")
        pg.click(f"[data-m='{m}']")
        pg.click("[data-k=go]")
        pg.wait_for_timeout(200)
        step(5.5)
        pg.wait_for_selector("[data-k=stop]", timeout=9000)

    if part == "pick":
        ev(MAKE, [12, {}])
        step(1)
        pg.click("#work")
        check(
            "30 minutes by default",
            txt(".big") == "30:00" and txt("[aria-pressed=true]").startswith("30") and "10 เหรียญ" in txt(".what"),
            txt("#desk"),
        )
        shot("1-ready")
        check("fits the screen", fits())
        pg.fill("#lab", "เขียนรายงาน")
        for m, c, r in ((45, 15, 10), (60, 20, 10), (90, 30, 15), (120, 40, 20)):
            pg.click(f"[data-m='{m}']")
            pg.wait_for_timeout(120)
            s = txt(".what")
            check(
                f"choose {m}",
                txt(".big") == f"{m}:00"
                and f"{c} เหรียญ" in s
                and f"พัก {r} นาที" in s
                and pg.input_value("#lab") == "เขียนรายงาน",
                (s, txt(".plan")),
            )
        check("says that several trips are possible", "4 เที่ยว" in txt(".plan"), txt(".plan"))
        shot("2-120")
        check("120 minutes fits the screen", fits())
        pg.click("[data-k=home]")
        pg.wait_for_timeout(200)
        pg.click("#work")
        check("remembers the choice", txt(".big") == "120:00")
        pg.click("[data-k=home]")
        pg.wait_for_timeout(300)
        s = ev("JSON.parse(localStorage.getItem('greencheek-v1'))")
        check("the chosen length is saved", s["work"]["min"] == 120)
        ev(
            MAKE,
            [
                12,
                {
                    "work": {
                        "coins": 5,
                        "log": ev(
                            "() => { const t = new Date().setHours(9, 0, 0, 0), D = 864e5; return [[t - 6 * D, 'ก', 1, 30], [t - 5 * D, 'ก', 1, 120], [t - 5 * D + 9e6, 'ข', 1, 90], [t - 3 * D, 'ข', 1, 45], [t - 2 * D, 'ก', 0, 95], [t - D, 'ก', 1, 60], [t, 'ข', 1, 120]]; }"
                        ),
                    }
                },
            ],
        )
        step(1)
        ev("window.__gc.Desk.record()")
        step(1)
        pg.wait_for_timeout(1500)
        shot("3-record")
        v = ev(
            "() => { const w = window.__gc.F.work, t = window.__gc.now(); return Work.tally(w, Work.day0(t, -6), Work.day0(t, 1)).min; }"
        )
        check(
            "the record counts time, including minutes of stopped sessions",
            v == 560 and "2 ชม." in txt("#body") and "หยุดกลางทาง" not in txt("#body"),
            (v, txt("#body")),
        )
        pg.click("#shx")
        pg.wait_for_timeout(400)
        ev("window.__gc.Desk.shop('')")
        pg.wait_for_timeout(400)
        check("the shop explains the rate", "ทุก 30 นาทีได้ 10" in txt("#body"), txt("#body")[:90])
        shot("4-shop")
    if part == "full":
        go(120)
        r = W()["run"]
        check(
            "four trips are decided at the start",
            len(r["trips"]) == 4 and (r["end"] - r["at"]) == 72e5,
            [x["i"] for x in r["trips"]],
        )
        check("the first trip has left", "ออกไปเที่ยวแล้ว" in txt(".out"), txt("#desk"))
        shot("5-focus")
        keep = ev("() => JSON.parse(JSON.stringify(window.__gc.F))")
        to(45)
        check("the second trip", "อีกรอบ" in txt(".out") and W()["coins"] == 0, txt("#desk"))
        to(120.05)
        check(
            "40 coins and a 20-minute break at the end",
            W()["coins"] == 40
            and round((W()["run"]["end"] - W()["run"]["at"]) / 6e4) == 20
            and "40 เหรียญ" in txt(".what"),
            txt("#desk"),
        )
        shot("6-rest")
        rows = T()["rows"]
        check("all four trips came back", len(rows) == 4 and ev("window.__gc.S.trips.n") == 4)
        pg.click("[data-k=home]")
        step(10)
        pg.wait_for_timeout(2500)
        check(
            "the sheet opens by itself with four photos",
            on() and pg.locator("#body article.trip").count() == 4,
            txt("#sheet")[:120],
        )
        shot("7-gifts")
        pg.click("#shx")
        pg.wait_for_timeout(400)
        ev(
            "f => { const G = window.__gc; if (G.Desk.on()) G.Desk.leave(); G.skew = f.work.run.at + 300 * 6e4 - Date.now(); G.start(JSON.parse(JSON.stringify(f))); }",
            keep,
        )
        step(10)
        pg.wait_for_timeout(300)
        check(
            "closed during the session, reopened with the same result",
            T()["rows"] == rows and W()["coins"] == 40,
            W()["coins"],
        )
        check("no bird is left outside", ev("window.__gc.B.root.visible"))
    if part == "stop":
        go(120)
        to(95)
        pg.click("[data-k=stop]")
        check("shows the coins before stopping", "30 เหรียญ" in txt("[data-k=stop]"), txt("[data-k=stop]"))
        shot("8-stop")
        pg.click("[data-k=stop]")
        pg.wait_for_timeout(300)
        check(
            "stopped at 95 minutes: 30 coins and three trips",
            W()["coins"] == 30 and len(T()["rows"]) == 3 and W()["run"] is None,
            (W()["coins"], len(T()["rows"])),
        )
        step(10)
        pg.wait_for_timeout(1500)
        check("the sheet has three photos", on() and pg.locator("#body article.trip").count() == 3, txt("#sheet")[:90])
        pg.click("#shx")
        pg.wait_for_timeout(300)
        go(60)
        to(12)
        pg.click("[data-k=stop]")
        check(
            "under 30 minutes: says there are no coins",
            "ไม่ได้เหรียญ" in txt("[data-k=stop]") and "มือเปล่า" in txt("[data-k=stop]"),
            txt("[data-k=stop]"),
        )
        pg.click("[data-k=stop]")
        step(2)
        check(
            "stopped early: nothing brought home",
            W()["coins"] == 0 and not T()["rows"] and "ไม่มีอะไรติดมา" in txt("#say"),
            txt("#say"),
        )
        go(45)
        to(40)
        check("45 minutes: the bird returns first and the work goes on", "กลับถึงบ้านแล้ว" in txt(".out"), txt("#desk"))
        to(45.05)
        check("45 minutes: 15 coins and one trip", W()["coins"] == 15 and len(T()["rows"]) == 1)
    if part == "late":
        ev(MAKE, [12, {"h": 19, "m": 40}])
        step(1)
        pg.click("#work")
        pg.click("[data-m='120']")
        pg.wait_for_timeout(100)
        check(
            "in the evening it says the bird is home before 9 pm",
            "3 ทุ่ม" in txt(".plan") and "2 เที่ยว" in txt(".plan"),
            txt(".plan"),
        )
        shot("9-dusk")
        pg.click("[data-k=home]")
        go(120, {"h": 19, "m": 40})
        check("only two trips", [x["i"] for x in W()["run"]["trips"]] == [0, 1])
        to(90)
        check("home after 9 pm", "กลับถึงบ้านแล้ว" in txt(".out"), txt(".out"))
        to(120.05)
        check("still the full 40 coins", W()["coins"] == 40 and len(T()["rows"]) == 2)
        pg.click("[data-k=home]")
        step(6)
        pg.wait_for_timeout(500)
        check("finds can be opened at night too", on(), txt("#sheet")[:80])
        pg.click("#shx")
        pg.wait_for_timeout(300)
        ev(MAKE, [12, {"h": 6, "m": 20}])
        step(1)
        pg.click("#work")
        pg.click("[data-m='120']")
        pg.wait_for_timeout(100)
        check("early morning: leaves after waking up", "ตื่นแล้ว" in txt(".plan"), txt(".plan"))
        pg.click("[data-k=go]")
        pg.wait_for_selector("[data-k=stop]")
        check("does not leave at once", "อยู่บ้านก่อน" in txt(".out"), txt(".out"))
        pg.click("[data-k=stop]")
        pg.click("[data-k=stop]")
        pg.wait_for_timeout(200)
        ev(MAKE, [5, {}])
        step(0.5)
        pg.click("#work")
        pg.click("[data-m='90']")
        pg.click("[data-k=go]")
        pg.wait_for_selector("[data-k=stop]")
        to(90.05)
        check(
            "chick that cannot fly: 90 minutes give 30 coins and count three times for a seed",
            W()["coins"] == 30 and T()["owed"] == 3 and not T()["rows"],
            (W()["coins"], T()["owed"]),
        )
    if (
        part == "two"
    ):  # another tab has a newer save when this one stops or finishes a long session: nothing from that tab may be lost, and this tab's work must move over
        for act, coins, n in (("stop", 30, 3), ("end", 40, 4)):
            go(120)
            to(95) if act == "stop" else None
            ev(
                "() => { const k = 'greencheek-v1', x = JSON.parse(localStorage.getItem(k)); x.trail = (x.trail || []).concat(x.saved).slice(-20); x.saved += 5; x.cage.food.left = 77; x.work.run = null; localStorage.setItem(k, JSON.stringify(x)); }"
            )
            if act == "stop":
                pg.click("[data-k=stop]")
                pg.click("[data-k=stop]")
            else:
                to(120.05)
            pg.wait_for_timeout(900)
            w = W()
            check(
                f"{act}: coins and trips moved over completely, once",
                w["coins"] == coins
                and len(T()["rows"]) == n
                and len(w["log"]) == 1
                and ev("window.__gc.S.trips.n") == n,
                (w["coins"], len(T()["rows"]), len(w["log"])),
            )
            check(
                f"{act}: food from the other tab is still there",
                ev("window.__gc.F.cage.food.left") > 60,
                ev("window.__gc.F.cage.food.left"),
            )
            ev("window.__gc.save()")
            d = ev("JSON.parse(localStorage.getItem('greencheek-v1'))")
            check(f"{act}: both saves agree", d["work"]["coins"] == coins and len(d["trip"]["rows"]) == n)
            step(10)
            pg.wait_for_timeout(600)
            on() and (pg.click("#shx"), pg.wait_for_timeout(300))
            check(f"{act}: the game goes on", pg.is_hidden("#desk") or pg.is_visible("[data-k=home]"), txt("#say"))
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
