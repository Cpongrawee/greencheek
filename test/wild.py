"""More behaviour: climbing the rope, bathing in wet leaves, bringing up food, guarding the cup: python test/wild.py climb|leaf|crop|guard|edge  (independent parts, can run at the same time)"""

import re, sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = re.search(r'MAKE = """(.*?)"""', (root / "test/pace.py").read_text(encoding="utf-8"), re.S).group(1)
GO = "n => { const G = window.__gc; for (let i = 0; i < n * 30; i++) G.step(1 / 30); }"
UNTIL = "([js, max]) => { const G = window.__gc, B = G.B, M = G.Mind.M, S = G.S, f = new Function('G', 'B', 'M', 'S', 'return ' + js); let n = 0; while (!f(G, B, M, S) && n < max * 30) { G.step(1 / 30); n++; } return n < max * 30 ? +(n / 30).toFixed(1) : -1; }"
part = (sys.argv[1:] or ["all"])[0]
on = lambda n: part in ("all", n)
with sync_playwright() as p:
    b = launch(p)
    logs = []
    bad = []

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    def bird(age=60, js=""):
        pg = ready(wire(b.new_context(viewport={"width": 1000, "height": 560}).new_page(), logs))
        pg.evaluate(MAKE, age)
        run(
            pg,
            "S.moult.pins = 0; S.moult.next = 9e15; S.log.push([1, 'c5'], [1, 'b35'], [1, 'b55'], [1, 'b75'], [1, 'b92']);"
            + js,
        )
        pg.evaluate(GO, 1)
        return pg

    def run(pg, js):
        return pg.evaluate(
            "() => { const G = window.__gc, B = G.B, W = G.W, S = G.S, M = G.Mind.M, L = G.L; " + js + " }"
        )

    until = lambda pg, js, n=30: pg.evaluate(UNTIL, [js, n])
    said = lambda pg: pg.inner_text("#say")
    noted = lambda pg, k: run(pg, f"return S.log.some(l => l[1] === '{k}');")
    TOY = "S.decor.toy = 1; G.F.decor.toy = 1; G.place(true);"
    if on("climb"):
        for toy in (1, 2, 3):
            pg = bird(60, TOY.replace("1;", f"{toy};"))
            run(pg, "G.Mind.clear(); M.seek = 1e9; G.Mind.G.climb();")
            s = until(pg, "M.vine && M.vine.p === 'climb'", 12)
            r = run(
                pg,
                """let beak = 0, bn = 0, feet = 0, up = -9, low = 9, jump = 0, was = null, slip = 0; const D = (a, c) => a.distanceTo(c); for (let i = 0; i < 1500 && M.vine; i++) { const f0 = M.vine ? [...M.vine.f] : null, p0 = M.vine && M.vine.p; G.step(1 / 60); if (!M.vine) break; const c = B.vine, y = B.root.position.y; up = Math.max(up, y); low = Math.min(low, y);
              if (was) jump = Math.max(jump, B.root.position.distanceTo(was)); was = B.root.position.clone(); if (M.vine.p === 'climb' && M.vine.t > .62 && M.vine.t < 1.2) { bn++; beak += D(B.mouth(), c.at); } B.root.updateWorldMatrix(true, true);
              B.legs.forEach((l, k) => { const q = l.localToWorld(new THREE.Vector3(0, -B.FR, 0)); if (M.vine.p !== 'leap') feet = Math.max(feet, D(q, c.feet[k])); }); if (p0 === 'rest' && M.vine.p === 'rest') slip = Math.max(slip, Math.abs(M.vine.f[0] - f0[0])); } return { beak: beak / bn, feet, rise: up - low, jump, slip, lift: W.lift };""",
            )
            check(
                f"toy {toy}: beak and feet on the rope, body moves up without jumps",
                s > 0
                and r["beak"] < 0.15
                and r["feet"] < 0.06
                and r["rise"] > 0.5
                and r["jump"] < 0.12
                and r["slip"] < 1e-6,
                r,
            )
            s = until(pg, "!M.job && !M.drop", 8)
            q = run(
                pg,
                "return [B.root.position.y, W.lift, !!B.vine, B.act && B.act.n, B.legs.every(l => l.geometry === B.open)];",
            )
            check(
                "back on the perch, with the camera where it was",
                s >= 0 and abs(q[0]) < 0.01 and q[1] == 0 and not q[2] and q[3] != "cling" and q[4],
                q,
            )
            if toy == 1:
                check("explained the first time and noted", noted(pg, "climb"))
                pg.evaluate("document.getElementById('say').textContent = ''")
                run(pg, "G.Mind.clear(); G.Mind.G.climb();")
                pg.evaluate(GO, 3)
                check("silent the next time", "ปีนเชือก" not in said(pg))
            pg.close()
    if on("leaf"):
        pg = bird(60, "S.bar.clean = 50;")
        run(pg, "M.seek = 1e9; G.Mind.go('tree');")
        until(pg, "M.at === 'tree' && !G.Mind.air()", 20)
        pg.evaluate(GO, 1.5)
        run(pg, "M.rest = 1e9;")
        c0 = run(pg, "return [S.bar.clean, G.F.work.coins];")
        q = run(
            pg,
            "G.W.cam.updateMatrixWorld(); const v = W.leafy().project(W.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];",
        )
        pg.mouse.click(*q)
        check("tapping the leaves makes them wet", run(pg, "return W.dew;") > 0.7)
        s = until(pg, "B.act && B.act.n === 'leafbath'", 12)
        r = run(pg, "return [M.x, S.log.some(l => l[1] === 'leafbath')];")
        check("walks to the leaves and rubs against them", s >= 0 and r[0] < -1.5 and r[1], [s, r])
        pg.evaluate(GO, 4)
        w = run(pg, "return [B.wet, S.bar.clean, W.dew];")
        run(
            pg,
            "document.querySelectorAll('#dock button').forEach(e => { if (e.textContent.includes('พ่นใบไม้')) e.click(); });",
        )
        check("the bird gets wet and the mist button works again", w[0] > 0.2 and run(pg, "return W.dew;") > w[2], w)
        s = until(pg, "!M.job", 40)
        c1 = run(pg, "return [S.bar.clean, G.F.work.coins, M.x, W.lookX, S.day.t.care || 0, S.day.care.clean || 0];")
        check(
            "cleaner, no coins spent, back in its place",
            s > 0
            and c1[0] > c0[0] + 20
            and c1[1] == c0[1]
            and abs(c1[2]) < 0.01
            and c1[3] == 0
            and c1[4] > 0
            and c1[5] > 0,
            c1,
        )
        run(pg, "W.dew = .9; M.rest = 1e9; G.Mind.home();")
        s = until(pg, "M.at === 'home' && !G.Mind.air() && !M.job", 30)
        check("returns to the perch as usual", s > 0 and run(pg, "return Math.abs(B.root.position.y);") < 0.01, s)
    if on("crop"):
        pg = bird(60, "S.trust = S.peak = 95;")
        HOLD = "S.crop = 0; M.seek = 1e9; G.offer();"
        run(pg, HOLD)
        until(pg, "G.hand.st === 'hold'", 10)
        s = until(pg, "B.act && B.act.n === 'regurge'", 120)
        check(
            "a very close adult brings up food on the hand", s > 0 and noted(pg, "regurge") and "ไม่ได้ป่วย" in said(pg), s
        )
        c0 = run(pg, "return [G.F.work.coins, S.bar.health, S.bar.food];")
        r = run(
            pg,
            "let lid = 0, slick = 0, bit = 0, hy = [9, -9]; for (let i = 0; i < 400 && B.act && B.act.n === 'regurge'; i++) { G.step(1 / 60); const t = B.act ? B.act.t : 9; if (t > .8 && t < 3) { hy = [Math.min(hy[0], B.x.hy + B.o.hy), Math.max(hy[1], B.x.hy + B.o.hy)]; slick = Math.max(slick, B.x.slick); lid += B.x.lid > .35 ? 1 : 0; } if (t > 4 && t < 6 && B.bit.visible) bit++; } return { lid, slick, bit, bob: hy[1] - hy[0] };",
        )
        check(
            "bright eyes, slim body, pumping head, then offers the food: it does not look ill",
            r["lid"] < 20 and r["slick"] > 0.5 and r["bob"] > 0.12 and r["bit"] > 80,
            r,
        )
        pg.evaluate(GO, 90)
        check(
            "not again within three days, and nothing is lost",
            run(pg, "return S.crop > 0 && !L.courts(S, G.now()) && !B.bit.visible;")
            and run(pg, "return G.F.work.coins;") == c0[0],
            c0,
        )
    if on("guard"):
        CUP = "M.wary = 1e9; M.seek = 1e9; G.F.cage.food = { id: 'plate', left: 30, at: G.now() }; G.F.work.stock.plate = 9; S.bar.food = 80; G.Mind.clear();"
        pg = bird(53.5, CUP)
        t0 = run(pg, "return [S.trust, G.F.work.coins, S.bar.health];")
        run(pg, "G.serve('plate');")
        s = until(pg, "B.mode.warn > .9 && B.x.fan > 1", 8)
        check(
            "guards the cup before it is filled, tail spread, explained the first time",
            0 < s < 4 and noted(pg, "guard") and "ไม่ได้ป่วย" in said(pg),
            s,
        )
        left = run(pg, "return G.F.cage.food.left;")
        s = until(pg, "G.F.cage.food.left > 95", 12)
        t1 = run(pg, "return [S.trust, G.F.work.coins, S.bar.health];")
        check(
            "after waiting the cup fills: no bite, no coins or health lost",
            left < 40 and s > 0 and t1[0] > t0[0] and t1[1] == t0[1] and t1[2] >= t0[2] - 0.01,
            [s, t0, t1],
        )
        pg.evaluate(GO, 4)
        run(pg, CUP + "G.serve('plate');")
        s = until(pg, "G.F.cage.food.left > 95", 5)
        check("filled again within ten minutes: no guarding", 0 < s < 4, s)
        pg.evaluate(GO, 4)
        run(pg, CUP + "G.Mind.G.guard();")
        until(pg, "B.mode.warn > .9", 6)
        a = run(pg, "return S.trust;")
        run(pg, "G.serve('plate');")
        c = run(pg, "return S.trust;")
        s = until(pg, "G.F.cage.food.left > 95", 6)
        check("ignored the warning: bites, but the cup is still filled", c < a - 1 and s > 0, [a, c, s])
        TOL = "S.bar.mood = 70; S.trust = 60; const v = B.headWorld().project(W.cam); W.gl.domElement.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: (v.x + 1) / 2 * innerWidth, clientY: (1 - v.y) / 2 * innerHeight, bubbles: true })); let n = 0; while (!G.sc.warn && n++ < 1500) { G.step(1 / 30); G.sc.idle = 0; } const w = n / 30; let k = 0; while (G.sc.on && k++ < 200) G.step(1 / 30); return [w, k / 30];"
        pg.evaluate(GO, 6)
        run(pg, "G.Mind.clear(); M.rest = 1e9;")
        m = run(pg, TOL)
        q = bird(60)
        run(q, "G.Mind.clear(); M.rest = 1e9;")
        n = run(q, TOL)
        check(
            "accepts shorter scratches, but warns just as long before a bite",
            2 < m[0] < n[0] * 0.7 and m[1] >= 2.7 and abs(m[1] - n[1]) < 0.2,
            [m, n],
        )
        run(q, "G.F.cage.food.left = 30; G.F.work.stock.plate = 9; S.bar.food = 80; G.serve('plate');")
        s = until(q, "G.F.cage.food.left > 95", 6)
        check("outside the moody period the cup fills at once", 0 < s < 4 and not noted(q, "guard"), s)
    if on("edge"):  # interrupted halfway
        AT = "M.vine && M.vine.p === 'climb' && M.vine.t > .8"
        for name, js in (
            ("เรียกขึ้นมือ", "G.offer();"),
            ("เติมอาหาร", "G.F.cage.food.left = 20; G.F.work.stock.plate = 9; G.serve('plate');"),
            ("ตกใจ", "G.Mind.scare();"),
            ("เปลี่ยนกระดาษ", "G.F.cage.poop = 9; G.paper();"),
            ("เปิดเซฟใหม่", "G.start(JSON.parse(JSON.stringify(G.F))); G.close();"),
            ("ออกไปบิน", "G.Mind.enter();"),
        ):
            pg = bird(60, TOY)
            run(pg, "G.Mind.clear(); G.Mind.G.climb();")
            a = until(pg, AT, 14)
            run(pg, js)
            pg.evaluate(GO, 1.2)
            r = run(
                pg,
                "return [!!M.vine, !!B.vine, !!M.drop, W.lift, B.legs.every(l => l.geometry === B.open), !!(B.act && B.act.n === 'cling')];",
            )
            check(f"climbing, then {name}", a > 0 and r == [False, False, False, 0, True, False], r)
            pg.close()
        pg = bird(5, TOY)
        n = run(
            pg,
            "let n = 0; for (let i = 0; i < 60; i++) { G.Mind.clear(); G.Mind.G.toy(); if (M.job === 'climb') n++; } G.Mind.clear(); return n;",
        )
        check("cannot fly yet: does not climb", n == 0, n)
        pg.close()
        pg = bird(
            60, TOY + "const a = L.inborn(S); S.persona = { from: 0, bold: -a.bold, busy: -a.busy, cling: -a.cling };"
        )
        n = run(
            pg,
            "let n = 0; for (let i = 0; i < 200; i++) { G.Mind.clear(); G.Mind.G.toy(); if (M.job === 'climb') n++; } G.Mind.clear(); return n;",
        )
        check("climbs only sometimes when playing", 25 < n < 110, n)
        run(pg, "G.Mind.go('tree');")
        until(pg, "M.at === 'tree' && !G.Mind.air()", 20)
        run(pg, "W.dew = 1; G.Mind.clear(); G.Mind.G.leaves();")
        until(pg, "B.act && B.act.n === 'leafbath'", 10)
        run(pg, "G.Mind.recall();")
        s = until(pg, "G.hand.st === 'hold' || !G.Mind.busy()", 15)
        check("called while bathing in the leaves: the game goes on", s >= 0 and run(pg, "return W.lookX;") == 0, s)
        pg.close()
        pg = bird(60, TOY)
        run(pg, "G.book();")
        t = pg.inner_text("#sheet")
        check("the journal opens without things that have not happened", "หวงของ" not in t and "ปีนเชือก" not in t)
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
