"""The save must not be lost when the game is open in several tabs or devices: python test/stale.py [tabs|cloud|live|name] ...   default: all
tabs = two tabs in one browser (localStorage), cloud = two devices with one account and no live updates, live = the account reports at once when another device saves"""

import json, pathlib, sys, threading
from playwright.sync_api import sync_playwright
from rig import *

sys.path.insert(0, str(root / "lab"))
import serve

MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0]; Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 60, peak: 60, skin: 'normal', up: t + 9e7 }); Object.assign(b.bar, { food: 60, water: 70, energy: 80, mood: 70, fun: 70, clean: 80, health: 90 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Object.assign(f.work, o || {}); b.log.push(...['eyes','color','perch','c2','c3','c4','c5','fly'].map(k => [t, k])); G.start(f); G.save(); }"""
SEE = "h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }"
FAKE = """live => { window.__sets = 0; const box = v => ({ exists: !!v, data: () => v, metadata: { fromCache: false, hasPendingWrites: false } });
  window.claude = { use: async n => n === 'user' ? { id: async () => 'u1' } : { doc: () => ({ get: async () => box(await window.dget()), set: async v => { window.__sets++; await window.dset(v); },
    ...(live ? { onSnapshot: cb => { let was = 0; setInterval(async () => { const v = await window.dget(); if (v && v.saved !== was) { was = v.saved; cb(box(v)); } }, 250); return () => { }; } } : {}) }) } }; }"""
CARE = """day => { const G = window.__gc, F = G.F, S = G.S, L = G.L; G.skew = day * L.DAY; G.second(); const t = G.now(); F.cage.food = { id: day % 2 ? 'greens' : 'plate', left: 100, at: t }; F.cage.water = { left: 100, at: t }; F.cage.poop = 0; Object.assign(S.bar, { clean: 100, mood: 90, fun: 90, food: 90, water: 90, health: 100 }); S.last = t; G.save(); }"""
SUM = "f => ({ cup: Math.round(f.cage.food.left), plates: f.work.stock.plate, coins: f.work.coins, rounds: f.work.log.filter(l => l[2]).length, dead: !!f.birds[0].dead })"
want = sys.argv[1:] or ["tabs", "cloud", "live", "name"]
bad = []


def check(name, ok, got=""):
    print(("pass " if ok else "FAIL ") + name, got, flush=True)
    ok or bad.append(name)


with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome", args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"]
    )
    logs = []
    mem = lambda pg: pg.evaluate(f"() => ({SUM})(window.__gc.F)")
    disk = lambda pg: pg.evaluate(f"() => ({SUM})(JSON.parse(localStorage.getItem('greencheek-v1')))")
    see = lambda pg, h: pg.evaluate(SEE, h)
    bye = lambda pg: (
        "ลาก่อน" in pg.text_content("#sht") and pg.evaluate("document.getElementById('sheet').classList.contains('on')")
    )

    def feed(pg):  # fill the main dish with the real buttons
        pg.evaluate("() => { window.__gc.Mind.stop(); window.__gc.open('food'); }")
        pg.wait_for_timeout(250)
        pg.click("[data-a=f-plate]")
        pg.evaluate(RUN, 3)

    if "tabs" in want:
        srv = serve.make(0)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
        cx = b.new_context(viewport={"width": 393, "height": 851})
        tab = lambda: ready(wire(cx.new_page(), logs), url)
        a = tab()
        a.evaluate(MAKE, [12, {"coins": 20}])
        o = tab()
        see(o, True)
        a.click("#work")
        a.click("[data-k=go]")
        a.evaluate("window.__gc.skew = 31 * 6e4")
        a.wait_for_selector("[data-k=home]")
        a.wait_for_timeout(300)
        see(a, True)
        see(o, False)
        o.wait_for_timeout(400)
        check("the old tab sees coins earned in the other tab", mem(o)["coins"] == 30, mem(o))
        see(o, True)
        check(
            "a glance at the old tab does not lose the session",
            disk(o)["coins"] == 30 and disk(o)["rounds"] == 1,
            disk(o),
        )
        a.close()
        o.close()
        a = tab()
        a.evaluate(MAKE, [12, None])
        o = tab()
        see(o, True)
        for d in range(1, 6):
            o.evaluate("d => { window.__gc.skew = d * window.__gc.L.DAY; }", d)
            a.evaluate(CARE, d)  # two tabs on one device share one clock
        a.evaluate("window.__gc.save()")
        see(a, True)
        o.evaluate("window.__gc.skew = 5 * window.__gc.L.DAY")
        see(o, False)
        o.evaluate(RUN, 2.5)
        o.wait_for_timeout(500)
        check(
            "a tab forgotten for five days does not kill a well-kept bird",
            not mem(o)["dead"] and not disk(o)["dead"] and not bye(o),
            mem(o),
        )
        cx.close()
        srv.shutdown()

    for kind in [k for k in ("cloud", "live", "name") if k in want]:
        doc = {"v": None}
        live = kind != "cloud"

        def dev(w=393, h=851, local=None):
            pg = b.new_context(viewport={"width": w, "height": h}).new_page()
            pg.expose_function("dget", lambda: doc["v"])
            pg.expose_function("dset", lambda v: doc.__setitem__("v", v))
            pg.add_init_script(
                f"({FAKE})({json.dumps(live)});"
                + (
                    f"localStorage.getItem('greencheek-v1') || localStorage.setItem('greencheek-v1', {json.dumps(local)});"
                    if local
                    else ""
                )
            )
            ready(wire(pg, logs))
            pg.wait_for_timeout(500)
            return pg

        acc = lambda pg: pg.evaluate(f"s => ({SUM})(JSON.parse(s))", doc["v"]["json"])
        ONE = {"coins": 0, "stock": {"formula": 0, "plate": 1, "seed": 0, "med": 3}}

        def pc_and(o=ONE):
            doc["v"] = None
            pc = dev(1000, 700)
            pc.evaluate(MAKE, [12, o])
            pc.evaluate("() => { window.__gc.F.cage.food.left = 0; window.__gc.save(); }")
            pc.wait_for_timeout(2200)
            return pc

        def both():
            # the computer stays on the clock, the phone adds food, then the computer starts a session
            pc = pc_and()
            pc.click("#work")
            ph = dev()
            feed(ph)
            ph.wait_for_timeout(2200)
            assert acc(ph)["cup"] > 90
            see(pc, True)
            see(pc, False)
            pc.wait_for_timeout(500)
            pc.click("[data-k=go]")
            pc.wait_for_timeout(2400)
            r = acc(pc)
            check(
                f"{kind}: food added on the phone is still there after starting work on the computer",
                r["cup"] > 90 and r["plates"] == 0,
                r,
            )
            check(
                f"{kind}: the computer's session runs on", pc.evaluate("(window.__gc.F.work.run || {}).kind") == "focus"
            )
            pc.context.close()
            ph.context.close()

            # The computer runs a session, the phone stops it and adds food. When time is up on the computer, the food must be there and the stopped session must not pay
            pc = pc_and()
            pc.click("#work")
            pc.click("[data-k=go]")
            pc.wait_for_timeout(2200)
            ph = dev()
            ph.click("[data-k=stop]")
            ph.wait_for_timeout(80)
            ph.click("[data-k=stop]")
            ph.wait_for_timeout(400)
            feed(ph)
            ph.wait_for_timeout(2200)
            pc.evaluate("window.__gc.skew = 31 * 6e4")
            pc.wait_for_timeout(3000)
            r = acc(pc)
            check(
                f"{kind}: the phone stops the session and adds food, and the computer does not overwrite it",
                r["cup"] > 80 and r["coins"] == 0 and r["rounds"] == 0,
                r,
            )
            pc.context.close()
            ph.context.close()

            # two devices went separate ways: the session finished on the computer must join the food from the phone
            pc = pc_and()
            ph = dev()
            feed(ph)  # not yet sent to the account when the computer starts a session
            ph.wait_for_timeout(2200)
            pc.evaluate(
                "() => { const G = window.__gc, t = G.now(); G.F.work.run = { kind: 'focus', at: t - 30 * 6e4 - 100, end: t - 100, label: '' }; G.Desk.tick(); }"
            )
            pc.wait_for_timeout(5000)
            r = acc(pc)
            check(
                f"{kind}: the finished session and the food from the other device are both there",
                r["coins"] == 10 and r["rounds"] == 1 and r["cup"] > 80,
                r,
            )
            pc.context.close()
            ph.context.close()

            # the phone earns coins, then the water is changed on the computer that was open all the time
            pc = pc_and({**ONE, "coins": 20})
            ph = dev()
            ph.click("#work")
            ph.click("[data-k=go]")
            ph.wait_for_selector("[data-k=stop]")
            ph.evaluate("window.__gc.skew = 31 * 6e4")
            ph.wait_for_timeout(3000)
            assert acc(ph)["coins"] == 30
            pc.evaluate("() => { const G = window.__gc; G.Mind.stop(); G.F.cage.water.left = 10; G.refill(); }")
            pc.evaluate(RUN, 4)
            pc.wait_for_timeout(2600)
            check(
                f"{kind}: water changed on the computer, coins from the phone are kept",
                acc(pc)["coins"] == 30 and mem(pc)["coins"] == 30,
                (acc(pc), mem(pc)),
            )
            # open on two devices at once: they must not save against each other forever
            n = pc.evaluate("window.__sets") + ph.evaluate("window.__sets")
            pc.wait_for_timeout(5000)
            m = pc.evaluate("window.__sets") + ph.evaluate("window.__sets")
            check(f"{kind}: open at once without endless saving", m - n <= 2, m - n)
            pc.context.close()
            ph.context.close()

            # The computer sleeps for five days while the phone cares for the bird. No false farewell, neither in the open tab nor when reopened from the old save
            pc = pc_and()
            old = pc.evaluate("localStorage.getItem('greencheek-v1')")
            see(pc, True)
            ph = dev()
            for d in range(1, 6):
                pc.evaluate("d => { window.__gc.skew = d * window.__gc.L.DAY; }", d)
                ph.evaluate(CARE, d)
                ph.wait_for_timeout(150)  # the clocks of both devices move together
            ph.wait_for_timeout(2300)
            pc.evaluate("window.__gc.skew = 5 * window.__gc.L.DAY")
            see(pc, False)
            pc.evaluate("window.__gc.second()")
            flash = bye(pc)
            pc.wait_for_timeout(700)
            pc.evaluate(RUN, 2.5)
            check(
                f"{kind}: a computer left for five days shows no false death",
                not flash and not bye(pc) and not mem(pc)["dead"] and not acc(pc)["dead"],
                mem(pc),
            )
            pc.context.close()
            f = json.loads(old)
            day = 864e5  # a local save five days old, and an account that was cared for all along
            for k in ("at", "last", "hatched", "born"):
                f["birds"][0][k] -= 5 * day
            f["saved"] -= 5 * day
            f["cage"]["food"]["at"] -= 5 * day
            f["cage"]["water"]["at"] -= 5 * day
            g = json.loads(doc["v"]["json"])
            s = g["birds"][0]
            for k in ("at", "last", "hatched", "born"):
                s[k] -= 5 * day
            g["cage"]["food"]["at"] -= 5 * day
            g["cage"]["water"]["at"] -= 5 * day
            g["trail"] = []
            doc["v"] = {"saved": doc["v"]["saved"], "json": json.dumps(g)}
            pc = dev(1000, 700, json.dumps(f))
            pc.evaluate(RUN, 1.5)
            check(
                f"{kind}: a device unused for five days shows no farewell", not bye(pc) and not mem(pc)["dead"], mem(pc)
            )
            pc.context.close()
            ph.context.close()

        def naming():
            # a save from another screen arrives while the chick is being named: the field must stay open and the name must be kept
            doc["v"] = None
            ph = dev()
            ph.evaluate(
                "() => { const G = window.__gc, L = G.L, t = Date.now(), f = L.flock(L.fresh(t - L.EGG - 36e5)); f.begun = true; f.cage = L.cage(t); G.start(f); G.save(); }"
            )
            ph.evaluate(RUN, 1.2)
            ph.click("[data-a=hatch]")
            ph.evaluate(RUN, 18)
            ph.wait_for_selector("#bn")
            ph.wait_for_timeout(2300)
            ph.fill("#bn", "ส้มโอ")
            ph.evaluate(
                "async s => { const f = JSON.parse(s.json); f.trail = [...(f.trail || []), f.saved]; f.saved += 5000; await window.dset({ saved: f.saved, json: JSON.stringify(f) }); await window.__gc.sync(); }",
                doc["v"],
            )
            ph.evaluate(RUN, 2)
            ph.wait_for_timeout(500)
            still = ph.is_visible("#bn") and ph.input_value("#bn") == "ส้มโอ"
            ph.click("#bk")
            ph.evaluate(RUN, 2.5)
            ph.wait_for_timeout(5000)
            got = json.loads(doc["v"]["json"])["birds"][0]["name"]
            check(
                f"{kind}: the name is kept when another screen saves during naming",
                still and got == "ส้มโอ" and ph.evaluate("window.__gc.S.name") == "ส้มโอ",
                (still, got),
            )
            ph.context.close()

        naming() if kind == "name" else both()
    print("\n".join(logs) or "no errors")
    b.close()
if bad or logs:
    sys.exit(f"{len(bad)} checks failed")
print("all passed")
