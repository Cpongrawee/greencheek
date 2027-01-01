"""What the game says must be true: python test/truth.py [secret|night|cups|photo]   default: all
secret: the colour name never leaks before the coat is complete  night: a hungry chick can be fed at night and cups filled for the morning  cups: the level in the cups is visible and treats come with a warning  photo: trip photos match the sky and the hour"""

import sys, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
from rig import *

parts = sys.argv[1:] or ["secret", "night", "cups", "photo"]
MAKE = """([age, o]) => { const G = window.__gc, L = G.L, t = new Date().setHours(o.h || 10, o.m || 0, 0, 0), f = L.flock(L.fresh(t - 3 * L.DAY - age * L.DAY)), b = f.birds[0], cin = { sex: 'F', cin: [1], ys: [0], tq: [0, 0] }; G.skew = t - Date.now(); if (G.Desk.on()) G.Desk.leave(); G.close();
  Object.assign(b, { name: 'มะม่วง', hatched: t - age * L.DAY, at: t, last: t, trust: 70, peak: 70, genes: cin, skin: 'cinnamon', sexed: !!o.sexed }); f.begun = true; f.saved = t; f.cage = L.cage(t); f.cage.food.left = f.cage.water.left = 80; L.upgrade(f, t); Work.setup(f, t); f.work.coins = 60; f.work.stock.formula = 5; f.work.stock.plate = 2; f.work.stock.seed = 5; Sky.setup(f, t); if (o.sky) { f.room.since = t - 30 * L.DAY; f.room.pin = {}; for (let d = -1; d < 3; d++) f.room.pin[Sky.day(t) + d] = o.sky; } Trip.setup(f, t);
  Object.assign(b.bar, { food: 80, water: 80, energy: 90, mood: 75, fun: 60, clean: 80, health: 95 }, o.bar || {}); if (o.seeds) b.seeds = Array.from({ length: o.seeds }, (_, i) => t - (i + 1) * 11 * L.H); if (o.n) b.trips.n = o.n; ['eyes', 'color', 'perch', 'c2', 'c3', 'c4'].forEach((k, i) => { if (age > [1.4, 3, 3.9, 4.7, 5.2, 5.9][i]) b.log.push([t, k]); }); if (age > 6.5) b.log.push([t, 'c5'], [t, 'fly']); G.start(f); }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    pg = ready(wire(b.new_context(viewport={"width": 1440, "height": 860}).new_page(), logs))
    ev = pg.evaluate
    step = lambda n=1: ev(RUN, n)
    S = lambda k: ev("k => window.__gc.S[k]", k)
    bar = lambda k: ev("k => window.__gc.S.bar[k]", k)
    shot = lambda n: pg.screenshot(path=str(out / f"truth-{n}.png"))
    ev("() => { window.__said = []; const s = UI.say; UI.say = (t, n) => { if (t) __said.push(t); return s(t, n); }; }")
    said = lambda: " | ".join(ev("window.__said.splice(0)"))
    txt = lambda q: " ".join(pg.text_content(q).split())
    dock = lambda: ev(
        "Object.fromEntries([...document.querySelectorAll('#dock [data-a]')].map(e => [e.dataset.a, !(e.disabled || e.classList.contains('off') || e.getAttribute('aria-disabled') === 'true')]))"
    )

    def go(age, wait=4, **o):
        said()
        ev(MAKE, [age, o])
        step(wait)

    if "secret" in parts:
        for age, sexed in ((4.5, 0), (6.3, 0), (4.5, 1)):
            go(age, sexed=sexed)
            ev("window.__gc.vet()")
            assert not pg.query_selector("#dna"), age
            ev("window.__gc.close(); window.__gc.Kin.sheet()")
            t = txt("#body")
            assert "ซินนามอน" not in t and "แฝง" not in t, t
            ev("window.__gc.close()")
        assert "ตัวเมีย" in t and "รอดูตอนขนขึ้นครบ" in t, t
        go(12)
        ev("window.__gc.vet()")
        ev("document.querySelector('#dna').click()")
        step(1)
        ev("window.__gc.Kin.sheet()")
        assert "ซินนามอน" in txt("#body")
        ev("window.__gc.close()")
        print("the colour name is secret until the coat is complete: pass")
    if "night" in parts:
        go(1.02, h=22, bar={"food": 5})
        d = dock()
        m = said()
        print("opened at 22:00:", m)
        assert d["feed"] and not d["wash"] and not d["hand"] and "แตะป้อนได้เลย" in m, (d, m)
        shot("night")
        t0 = S("trust")
        ev("document.querySelector('#dock [data-a=feed]').click()")
        step(9)
        m = said()
        print("tap to feed:", m)
        assert bar("food") > 50 and S("trust") >= t0 and "อ้าปาก" not in m.split("|")[0]
        step(3)
        ev("window.__gc.skew = window.__gc.now() - Date.now() + 14 * 6e4")
        step(5)
        assert ev("window.__gc.B.mode.sleep") > 0.5 and bar("food") > 45
        print("eats, then sleeps on: pass")
        go(1.02, h=22, bar={"food": 85})
        assert not dock()["feed"]
        go(1.02, h=22, bar={"food": 10})

        def hold():
            x, y = ev(
                "() => { const g = window.__gc, v = g.B.root.position.clone(); v.y += .25; v.project(g.W.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }"
            )
            t = S("trust")
            pg.mouse.move(x, y)
            pg.mouse.down()
            step(1.6)
            pg.mouse.up()
            return S("trust") - t

        assert hold() >= 0
        go(1.02, h=22, bar={"food": 85})
        assert hold() < -0.5
        print("press and hold to wake: no sulking when hungry, sulks when not: pass")
        go(20, h=22)
        d = dock()
        assert d["feed"] and d["wash"] and not d["hand"] and not d["play"], d
        said()
        ev("window.__gc.wash()")
        m = said()
        assert "กดค้างที่ตัว" in m, m
        ev("window.__gc.F.cage.food.left = 5; window.__gc.F.cage.poop = 12; window.__gc.serve('plate')")
        step(5)
        ev("window.__gc.paper()")
        step(5)
        c = ev("window.__gc.F.cage")
        assert c["food"]["left"] > 90 and c["poop"] < 1, c
        step(4)
        assert ev("window.__gc.B.mode.sleep") > 0.5
        print("grown bird asleep: cups can be filled and the paper changed: pass")
    if "cups" in parts:
        go(40)
        ev(
            "() => { const G = window.__gc; G.W.still = true; G.place(true); for (let i = 0; i < 20; i++) G.step(1 / 60); G.B.root.visible = false; }"
        )
        im = {}
        LV = (100, 75, 50, 30, 12, 0)
        for n in LV:
            ev(
                "n => { const G = window.__gc; G.W.stock(G.L.MENU.plate.cols, n / 100); G.W.level(n / 100, 0); G.W.render(); }",
                n,
            )
            im[n] = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
        strip = Image.new("RGB", (160 * 6, 220))
        for r, k in enumerate(("food", "water")):
            x, y = ev(
                "k => { const G = window.__gc, v = G.W.cups[k].getWorldPosition(new THREE.Vector3()).project(G.W.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }",
                k,
            )
            c = [im[n].crop((int(x - 80), int(y - 60), int(x + 80), int(y + 50))) for n in LV]
            [strip.paste(q, (i * 160, r * 110)) for i, q in enumerate(c)]
            d = [
                sum(max(v) > 14 for v in zip(*(q.tobytes() for q in ImageChops.difference(c[i], c[-1]).split())))
                for i in range(5)
            ]
            print(k, dict(zip(LV, d)))
            strip.save(out / "truth-cups.png")
            assert d[0] > d[1] > d[2] > d[3] > 60, d
        go(20, seeds=7)
        n = len(S("seeds"))
        ev("window.__gc.open('food')")
        assert "พอก่อน" in txt("#dock")
        ev("window.__gc.feed('seed')")
        step(4)
        m = said()
        assert len(S("seeds")) == n and "จะเริ่มป่วย" in m, m
        ev("window.__gc.feed('seed')")
        step(6)
        assert len(S("seeds")) == n + 1
        go(20, seeds=2)
        ev("window.__gc.feed('seed')")
        step(6)
        assert len(S("seeds")) == 3
        print("level in the cups and treat warning: pass")
    if "photo" in parts:
        for name, o in (
            ("snow", {"sky": "snow", "h": 10}),
            ("storm", {"sky": "storm", "h": 10}),
            ("cold", {"sky": "cold", "h": 10}),
            ("dusk", {"h": 19, "m": 20}),
            ("day", {"h": 10}),
        ):
            go(20, wait=0.3, **o)
            ev(
                "() => { const G = window.__gc, r = Work.start(G.F.work, G.now(), '', 30); G.S.bar.energy = 95; Trip.leave(G.F, G.S, r, t => Sky.room(G.F.room, t).kind); G.skew = r.end + 1000 - Date.now(); G.Desk.tick(); }"
            )
            rows = ev("window.__gc.F.trip.rows")
            ev("window.__gc.Album.photos()")
            pg.wait_for_timeout(1500)
            lines = [" ".join(x.text_content().split()) for x in pg.query_selector_all("#body figcaption")]
            print(name, [(r[2], r[4], r[7]) for r in rows], lines)
            assert rows and all(r[7] == {"snow": 2, "cold": 3, "storm": 1}.get(name, 0) for r in rows)
            assert name == "day" or not any(w in " ".join(lines) for w in ("แดด", "ผีเสื้อ", "ผึ้ง"))
            (out / f"truth-{name}.png").write_bytes(
                __import__("base64").b64decode(
                    ev("document.querySelector('#body canvas').toDataURL('image/png').split(',')[1]")
                )
            )
    print("\n".join(logs) or "no errors")
    b.close()
    assert not logs
