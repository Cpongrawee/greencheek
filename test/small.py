"""Small bugs found in a review: python test/small.py [work|screen|care|load]"""

import json, sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = """([age, o, two]) => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; if (two) L.welcome(f, b, L.strangers(b, t)[0], two, t); Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 60, peak: 60, skin: 'normal', up: t + 9e8 }); Object.assign(b.bar, { food: 60, water: 70, energy: 80, mood: 70, fun: 70, clean: 80, health: 90 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Object.assign(f.work, o || {}); b.log.push(...['eyes','color','perch','c2','c3','c4','c5','fly'].map(k => [t, k])); G.start(f); G.save(); }"""
want = sys.argv[1:] or ["work", "screen", "care", "load"]
bad = []


def check(name, ok, got=""):
    print(("pass " if ok else "FAIL ") + name, got, flush=True)
    ok or bad.append(name)


with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"]
    )
    logs = []
    raw = lambda w=393, h=851: b.new_context(viewport={"width": w, "height": h}, has_touch=True).new_page()
    page = lambda w=393, h=851: ready(wire(raw(w, h), logs))
    txt = lambda pg, s: " ".join((pg.text_content(s) or "").split())
    W = lambda pg: pg.evaluate("window.__gc.F.work")

    def heard(pg, word, secs=14):  # wait for a message on the screen
        for _ in range(int(secs * 2)):
            pg.evaluate(RUN, 0.5)
            if word in txt(pg, "#say"):
                return True
            pg.wait_for_timeout(220)
        return False

    if "work" in want:
        pg = page()
        pg.evaluate(MAKE, [12, {"coins": 0}])
        pg.click("#work")
        pg.fill("#lab", "อ่านหนังสือ")
        pg.press("#lab", "Enter")
        pg.wait_for_selector("[data-k=stop]")
        pg.wait_for_timeout(300)
        check(
            "Enter only starts a session, it does not press Stop",
            txt(pg, "[data-k=stop]") == "หยุด" and (W(pg)["run"] or {}).get("label") == "อ่านหนังสือ",
            txt(pg, "#desk"),
        )
        pg.evaluate("window.__gc.Desk.leave()")
        pg.evaluate(MAKE, [12, {"coins": 0}])
        pg.click("#work")
        pg.focus("#lab")
        pg.keyboard.down("Enter")
        [pg.keyboard.down("Enter") for _ in range(6)]
        pg.keyboard.up("Enter")
        pg.wait_for_selector("[data-k=stop]")
        pg.wait_for_timeout(200)
        check("holding Enter does not stop the session", bool(W(pg)["run"]) and not W(pg)["log"], W(pg)["log"])
        r = pg.evaluate(
            """() => { const G = __gc, s = () => document.querySelector('[data-k=stop]').click(); const k = G.F.work.run.end - Date.now(); G.skew = k - 200; s(); G.skew = k + 30; s(); return [G.F.work.coins, G.F.work.log.length, G.F.work.run && G.F.work.run.kind]; }"""
        )
        check("Stop tapped exactly at the end still pays", r == [10, 1, "rest"], r)
        pg.close()
        pg = page()
        pg.evaluate(MAKE, [12, {"coins": 0}])
        old = pg.evaluate(
            "() => { const f = JSON.parse(JSON.stringify(__gc.F)), t = Date.now(); f.work.run = { kind: 'focus', at: t - 9e6, end: t - 72e5, label: '' }; return JSON.stringify(f); }"
        )
        pg.close()
        pg = wire(raw(), logs)
        pg.add_init_script(f"localStorage.setItem('greencheek-v1', {json.dumps(old)})")
        ready(pg)
        check(
            "a session that ended while closed is announced",
            heard(pg, "10 เหรียญ") and W(pg)["coins"] == 10,
            txt(pg, "#say"),
        )
        pg.close()

    if "screen" in want:
        BOX = "() => { const d = document.getElementById('desk'); d.scrollTop = 0; const r = [...d.children].filter(e => e.offsetHeight).map(e => { const x = e.getBoundingClientRect(); return [e.className || e.dataset.k, Math.round(x.top), Math.round(x.bottom)]; }); return { top: Math.min(...r.map(x => x[1])), end: Math.max(...r.map(x => x[2])), r }; }"
        for w, h in ((740, 360), (667, 375), (851, 393), (320, 568), (360, 640), (393, 851), (1440, 860)):
            pg = page(w, h)
            pg.evaluate(MAKE, [12, {"coins": 1240}])
            pg.evaluate(RUN, 0.5)
            top = pg.evaluate(
                "() => [...document.querySelectorAll('#top > *')].filter(e => e.offsetWidth && getComputedStyle(e).position !== 'absolute').map(e => { const r = e.getBoundingClientRect(); return [e.id, Math.round(r.left), Math.round(r.right)]; })"
            )
            check(f"{w}x{h} the top bar fits", all(l >= 0 and r <= w for _, l, r in top), top)
            n = pg.evaluate("() => { const e = document.getElementById('nm'); return [e.clientWidth, e.scrollWidth]; }")
            if w >= 360:
                check(f"{w}x{h} the bird's name is complete", n[0] >= n[1] > 0, n)
            for name, act in (("พร้อม", None), ("ทำงาน", "go"), ("พัก", "end")):
                if act is None:
                    pg.evaluate("__gc.Desk.open()")
                elif act == "go":
                    pg.click("[data-k=go]")
                else:
                    pg.evaluate("__gc.skew = 31 * 6e4")
                pg.wait_for_timeout(750)
                x = pg.evaluate(BOX)
                check(f"{w}x{h} the {name} screen is complete", x["top"] >= 0 and x["end"] <= h, (x["top"], x["end"]))
                (w in (740, 320, 393)) and pg.screenshot(path=str(out / f"small-{w}-{name}.png"))
            pg.evaluate("__gc.Desk.leave()")
            pg.evaluate(RUN, 1)
            w in (320, 360, 393) and pg.screenshot(path=str(out / f"small-{w}-rest.png"))
            top = pg.evaluate(
                "() => [...document.querySelectorAll('#top > *')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(); return [e.id, Math.round(r.left), Math.round(r.right)]; })"
            )
            check(f"{w}x{h} the top bar fits during a break", all(l >= 0 and r <= w for _, l, r in top), top)
            pg.close()
        pg = wire(raw(), logs)
        pg.goto("about:blank")
        ready(pg)
        pg.evaluate(MAKE, [12, None])
        pg.click("#coin")
        pg.wait_for_timeout(400)
        pg.go_back()
        pg.wait_for_timeout(400)
        check(
            "a phone's Back button closes the shop, not the game",
            "index.html" in pg.url
            and not pg.evaluate(
                "document.getElementById('sheet') && document.getElementById('sheet').classList.contains('on')"
            ),
            pg.url[-20:],
        )
        if "index.html" in pg.url:
            pg.click("#work")
            pg.click("[data-k=go]")
            pg.wait_for_selector("[data-k=stop]")
            pg.wait_for_timeout(300)
            pg.go_back()
            pg.wait_for_timeout(400)
            check(
                "Back during a session: it runs on and the game stays open",
                "index.html" in pg.url and pg.is_visible("[data-k=stop]"),
            )
        pg.close()

    if "care" in want:
        pg = page()
        CUP = "() => { const G = __gc, t = G.now(); G.F.work.stock.plate = 2; G.F.work.fresh.greens = [t]; G.F.cage.food = { id: 'plate', left: 96, at: t }; G.Mind.stop(); G.open('food'); }"
        F = lambda: pg.evaluate("[__gc.F.cage.food.id, __gc.F.work.fresh.greens.length]")
        pg.evaluate(MAKE, [12, None])
        pg.evaluate(RUN, 6)
        pg.evaluate(CUP)
        pg.click("[data-a=f-greens]")
        pg.evaluate(RUN, 4)
        check("cup nearly full: one tap does not throw it away", F() == ["plate", 1], (F(), txt(pg, "#say")))
        pg.screenshot(path=str(out / "small-swap.png"))
        if F()[0] == "plate":
            pg.evaluate(RUN, 9)
            pg.evaluate(CUP)
            pg.click("[data-a=f-greens]")
            pg.click("[data-a=f-greens]")
            pg.evaluate(RUN, 5)
            check("a second tap replaces it", F() == ["greens", 0], F())
        pg.evaluate(MAKE, [3.7, None])
        pg.evaluate("() => { __gc.S.bar.food = 30; __gc.F.work.stock.formula = 4; __gc.F.work.stock.plate = 3; }")
        pg.evaluate(RUN, 1.5)
        pg.click("[data-a=feed]")
        pg.evaluate(RUN, 7)
        check(
            "a chick in the nest gets formula, not the main dish",
            pg.evaluate("__gc.S.bar.food") > 70 and W(pg)["stock"]["plate"] == 3,
            pg.evaluate("__gc.S.bar.food"),
        )
        pg.evaluate(MAKE, [40, None, "ฟ้าใส"])
        pg.evaluate(
            "() => { const o = __gc.F.birds[1], t = __gc.now(); o.bar.health = 12; o.low = t - 22 * 36e5; o.sick = { since: t, dose: 0, next: t, by: 'food' }; }"
        )
        check("another bird is dying: there is a warning", heard(pg, "ฟ้าใส อาการหนัก", 30), txt(pg, "#say"))
        pg.screenshot(path=str(out / "small-dying.png"))
        pg.close()
        pg = page()
        pg.evaluate(MAKE, [40, None, "ก & ข"])
        pg.evaluate(RUN, 3)
        pg.evaluate("() => { const S = __gc.S; S.dead = __gc.now(); S.cause = 'food'; }")
        pg.evaluate(RUN, 2)
        pg.wait_for_selector("#fb")
        pg.click("#fb")
        pg.wait_for_timeout(200)
        check(
            "a name with & is shown correctly",
            "&amp;" not in txt(pg, "#say") and "ก & ข" in txt(pg, "#say"),
            txt(pg, "#say"),
        )
        pg.close()

    if "load" in want:
        pg = page()
        pg.evaluate(MAKE, [12, None])
        pg.evaluate(
            "() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }"
        )
        pg.evaluate("__gc.save()")
        check("cannot save: there is a warning", heard(pg, "เซฟไม่ได้"), txt(pg, "#say"))
        pg.evaluate("() => { __gc.Mind.stop(); __gc.settings(); }")
        pg.wait_for_timeout(200)
        check("settings do not claim that it is saved", "เซฟไม่ได้" in txt(pg, "#body"), txt(pg, "#body")[-60:])
        pg.close()
        for name, url in (("three.js", "https://cdn.jsdelivr.net/**"), ("ไฟล์เกม", "**/js/models.js")):
            pg = raw()
            wire(pg)
            pg.route(url, lambda r: r.abort())
            pg.goto((root / "index.html").as_uri())
            pg.wait_for_timeout(2500)
            check(f"{name} did not load: the player is told", "ไม่สำเร็จ" in txt(pg, "#boot"), txt(pg, "#boot"))
            pg.screenshot(path=str(out / "small-fail.png"))
            pg.close()
    print("\n".join(logs) or "no errors")
    b.close()
if bad or logs:
    sys.exit(f"{len(bad)} checks failed")
print("all passed")
