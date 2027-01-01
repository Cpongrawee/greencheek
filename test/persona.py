"""Personality and behaviour: warning before a bite, coming by itself, bringing presents, preferred foot, explained only once: python test/persona.py warn|come|foot|soul|edge  (independent parts, can run at the same time)"""

import re, sys
from playwright.sync_api import sync_playwright
from rig import *

MAKE = re.search(r'MAKE = """(.*?)"""', (root / "test/pace.py").read_text(encoding="utf-8"), re.S).group(1)
GO = "n => { const G = window.__gc; for (let i = 0; i < n * 30; i++) G.step(1 / 30); }"
UNTIL = "([js, max]) => { const G = window.__gc, B = G.B, M = G.Mind.M, S = G.S, f = new Function('G', 'B', 'M', 'S', 'return ' + js); let n = 0; while (!f(G, B, M, S) && n < max * 30) { G.step(1 / 30); n++; } return n < max * 30 ? +(n / 30).toFixed(1) : -1; }"
SEEK = "k => { const G = window.__gc; G.S.seek = k; G.Mind.clear(); G.Mind.M.seek = 0; G.Mind.M.rest = 0; }"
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
        pg = ready(wire(b.new_context(viewport={"width": 700, "height": 500}).new_page(), logs))
        pg.evaluate(MAKE, age)
        pg.evaluate(
            "() => { const S = window.__gc.S; S.moult.pins = 0; S.moult.next = 9e15; S.log.push([1, 'c5'], [1, 'b35'], [1, 'b55']); }"
        )
        pg.evaluate("() => {" + js + "}")
        pg.evaluate(GO, 1)
        return pg

    log = "id => window.__gc.S.log.some(l => l[1] === id)"
    if on("warn"):
        pg = bird()
        HOLD = "() => { const G = window.__gc, v = G.B.headWorld(), q = v.project(G.W.cam), e = { pointerId: 1, button: 0, clientX: (q.x + 1) / 2 * innerWidth, clientY: (1 - q.y) / 2 * innerHeight, bubbles: true }; G.W.gl.domElement.dispatchEvent(new PointerEvent('pointerdown', e)); G.sc.t = 99; }"
        LIFT = "() => window.__gc.W.gl.domElement.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }))"
        pg.evaluate(HOLD)
        pg.evaluate(UNTIL, ["G.sc.warn", 2])
        r = pg.evaluate(
            "() => { const G = window.__gc; let lo = 9, hi = 0; for (let i = 0; i < 60; i++) { G.step(1 / 30); if (i > 15) { const v = G.B.E.uPupil.value; lo = Math.min(lo, v); hi = Math.max(hi, v); } } return { fan: G.B.x.fan, lo, hi, slick: G.B.x.slick, still: G.sc.on }; }"
        )
        say1 = pg.inner_text("#say")
        check(
            "tail spread, pupils pulsing and slim body before a bite",
            r["fan"] > 1 and r["hi"] - r["lo"] > 0.2 and r["slick"] > 0.7 and r["still"],
            r,
        )
        check("the first time it is explained and noted", "กางหาง" in say1 and pg.evaluate(log, "flare"), say1)
        t0 = pg.evaluate("window.__gc.S.trust")
        pg.evaluate(LIFT)
        pg.evaluate(GO, 2)
        check(
            "finger lifted in time: trust grows and no bite",
            pg.evaluate("window.__gc.S.trust") > t0,
            pg.inner_text("#say"),
        )
        pg.evaluate(GO, 12)
        pg.evaluate("document.getElementById('say').textContent = ''")
        pg.evaluate(HOLD)
        pg.evaluate(UNTIL, ["G.sc.warn", 2])
        pg.evaluate(GO, 0.5)
        check("no message the next time", "กางหาง" not in pg.inner_text("#say"), repr(pg.inner_text("#say")))
        t0 = pg.evaluate("window.__gc.S.trust")
        s = pg.evaluate(UNTIL, ["!G.sc.on", 5])
        check(
            "finger not lifted: bites after at least 2 seconds of warning",
            s >= 1.9 and pg.evaluate("window.__gc.S.trust") < t0,
            s,
        )
    if on("come"):
        pg = bird()
        pg.evaluate(SEEK, "self")
        s = pg.evaluate(UNTIL, ["B.act && B.act.n === 'seek'", 20])
        check("walks over by itself", s >= 0 and pg.evaluate(log, "seek") and "ยกเท้ารอ" in pg.inner_text("#say"), s)
        r = pg.evaluate(
            "() => { const G = window.__gc, B = G.B; let up = 0, lean = 0; for (let i = 0; i < 100; i++) { G.step(1 / 30); up = Math.max(up, B.legs[0].position.y, B.legs[1].position.y); lean = Math.max(lean, B.x.lean); } return { up, lean }; }"
        )
        check("leans over and raises a foot", r["up"] > 0.25 and r["lean"] > 0.25, r)
        t0 = pg.evaluate("[window.__gc.S.trust, window.__gc.F.work.coins]")
        s = pg.evaluate(UNTIL, ["M.job !== 'come'", 20])
        check(
            "nobody takes it: it goes back and nothing is lost",
            4 < s < 12 and pg.evaluate("[window.__gc.S.trust, window.__gc.F.work.coins]") == t0,
            s,
        )
        check("does not come twice in one visit", pg.evaluate("window.__gc.Mind.M.seek") > 2000)
        for k in ("leaf", "toy"):
            pg.evaluate("() => { const G = window.__gc; G.S.decor.toy = 1; G.place(true); }")
            pg.evaluate(SEEK, k)
            a = pg.evaluate(UNTIL, ["B.held", 40])
            c = pg.evaluate(UNTIL, ["B.act && B.act.n === 'seek'", 30])
            check(
                f"brings {k}",
                a >= 0 and c >= 0 and pg.evaluate("!!window.__gc.B.held") and pg.evaluate(log, "present"),
                [a, c],
            )
            t0 = pg.evaluate("[window.__gc.S.trust, window.__gc.S.day.t.listen || 0]")
            pg.evaluate("window.__gc.offer()")
            s = pg.evaluate(UNTIL, ["G.hand.st === 'hold'", 6])
            held = pg.evaluate("!!window.__gc.B.held")
            d = pg.evaluate(UNTIL, ["!B.held", 6])
            t1 = pg.evaluate("[window.__gc.S.trust, window.__gc.S.day.t.listen]")
            check(
                "takes the offered hand with the present, then bends to put it down",
                s >= 0 and held and 0.8 < d < 4,
                [s, d],
            )
            check("trust grows within the usual limit", t1[1] >= t0[1] and t1[1] <= 1.4 and t1[0] >= t0[0], [t0, t1])
            check(
                "not kept in the collection and no coins",
                pg.evaluate("Object.keys(window.__gc.F.trip.got).length + window.__gc.F.work.coins") == 0,
            )
            pg.evaluate("window.__gc.offer()")
            pg.evaluate(UNTIL, ["!G.hand.on", 8])
        pg.evaluate(GO, 6)
        check("what it dropped disappears", pg.evaluate("['leaf', 'toy1'].every(k => !window.__gc.W.token(k).visible)"))
        pg.evaluate("document.getElementById('say').textContent = ''")
        pg.evaluate(SEEK, "self")
        pg.evaluate(UNTIL, ["B.act && B.act.n === 'seek'", 20])
        pg.evaluate(GO, 0.3)
        check(
            "comes without a message the next time",
            "มาหาเราเอง" not in pg.inner_text("#say"),
            repr(pg.inner_text("#say")),
        )
        pg.evaluate("window.__gc.book()")
        s = pg.evaluate(UNTIL, ["!B.act || B.act.n !== 'seek'", 3])
        check("stops waiting when a sheet opens", 0 <= s < 1, s)
        pg.wait_for_timeout(450)  # the sheet is hidden until its opening animation starts
        t = pg.inner_text("#shb") if pg.locator("#shb").count() else pg.inner_text("#sheet")
        check(
            "everything is in the journal, without naming a personality",
            "เดินมาหาเราเอง" in t and "คาบของมาให้เรา" in t and not re.search("ถนัด|นิสัย|ขี้อาย|ติดคน|ซน", t),
        )
    if on("foot"):
        for k, leg in (("L", 0), ("R", 1)):
            pg = bird(
                60,
                f"const G = window.__gc; while (G.L.inborn(G.S).foot !== '{k}') G.S.seed++; G.S.bar.food = 20; G.F.cage.food = {{ id: 'plate', left: 100, at: G.now() }};",
            )
            r = pg.evaluate(
                """() => { const G = window.__gc, B = G.B, n = [0, 0]; let miss = 0, was = '', up = [0, 0], cur = 9, two = 0; for (let r = 0; r < 14; r++) { G.S.bar.food = 20; G.F.cage.food.left = 100; G.Mind.clear(); G.Mind.M.x = -.36; G.Mind.G.eat(); let i = 0; while (G.Mind.M.job === 'eat' && i++ < 900) { G.step(1 / 30); const k = B.act && B.act.q ? B.act.q.k : ''; if (k === 'pass') cur = B.mouth().distanceTo(B.gripAt()); if (was === 'pass' && k !== 'pass') { n[B.leg]++; miss = Math.max(miss, cur); } was = k; const [a, b] = B.legs.map(l => l.position.y); if (a > .3 && b > .3) two++; } } return { n, miss: +miss.toFixed(3), two }; }"""
            )
            check(
                f"preferred foot {k}",
                r["n"][leg] > 3 * r["n"][1 - leg] and sum(r["n"]) > 8 and r["miss"] < 0.09 and r["two"] == 0,
                r,
            )
            check("explained the first time and noted", pg.evaluate(log, "foot"))
            pg.close()
    if on("soul"):  # opposite personalities really act differently
        COUNT = """v => { const G = window.__gc, L = G.L, S = G.S, a = L.inborn(S), M = G.Mind, n = {}, keep = { ...S.bar }; S.persona = { from: 0, bold: v - a.bold, busy: v - a.busy, cling: v - a.cling }; const G0 = { ...M.G }; let last = ''; for (const k in M.G) M.G[k] = () => { n[k] = (n[k] || 0) + 1; }; const run = M.run; for (let i = 0; i < 4000; i++) { Object.assign(S.bar, { food: 95, water: 95, energy: 80, mood: 60, fun: 55, clean: 90 }); M.M.roam = 0; M.M.seek = 99; M.M.q = null; M.M.dry = 0; M.M.at = 'home'; M.M.air = null; M.decide(); } M.M.seek = 99; Object.assign(M.G, G0); M.clear(); return n; }"""
        pg = bird(60, "const G = window.__gc; G.S.decor.toy = 1; G.F.decor.toy = 1; G.place(true);")
        A = pg.evaluate(COUNT, 1)
        B0 = pg.evaluate(COUNT, -1)
        check(
            "playful and attached: plays, flies and asks for scratches more. Calm: preens more",
            A["toy"] > B0.get("toy", 0) * 1.3
            and A["away"] > B0["away"] * 1.4
            and A["bow"] > B0["bow"] * 1.6
            and B0["groom"] > A["groom"] * 1.4,
            [A, B0],
        )
        check("every personality can still do everything", set(A) == set(B0), sorted(A))
    if on("edge"):
        pg = bird(5, "window.__gc.S.trust = 60;")
        pg.evaluate(SEEK, "self")
        s = pg.evaluate(UNTIL, ["B.act && B.act.n === 'seek'", 20])
        check("a bird that cannot fly yet can also walk over", s >= 0, s)
        pg.evaluate(
            "() => { const G = window.__gc; G.S.seek = null; G.S.trust = 20; G.Mind.clear(); G.Mind.M.seek = 0; for (let i = 0; i < 30 * 60; i++) { G.step(1 / 30); if (G.Mind.M.job === 'come') throw Error('ยังไม่ไว้ใจแต่มาหา'); } }"
        )
        check("no trust yet: does not come", True)
        pg.close()
        pg = bird()
        pg.evaluate(SEEK, "leaf")
        pg.evaluate(UNTIL, ["B.held", 40])
        pg.evaluate(UNTIL, ["!G.Mind.air() && M.at === 'tree'", 5])
        pg.evaluate("window.__gc.Mind.scare()")
        pg.evaluate(GO, 1)
        check("startled: drops the leaf and the game goes on", not pg.evaluate("!!window.__gc.B.held"))
        n = 0
        for _ in range(4):
            pg.evaluate("() => { const G = window.__gc; if (G.hand.on) G.offer(); }")
            pg.evaluate(UNTIL, ["!G.hand.on && !G.Mind.air()", 10])
            pg.evaluate(SEEK, "leaf")
            pg.evaluate(UNTIL, ["B.held && M.at === 'tree' && !G.Mind.air()", 40])
            pg.evaluate("window.__gc.Mind.recall()")
            pg.evaluate(UNTIL, ["G.hand.st === 'hold'", 12])
            n += pg.evaluate("window.__gc.hand.st === 'hold' && !!window.__gc.B.held")
            pg.evaluate(UNTIL, ["!B.held", 5])
        check(
            "called while carrying a leaf: always comes with it, and it is noted",
            n == 4 and pg.evaluate(log, "present"),
            n,
        )
        pg.evaluate("window.__gc.offer()")
        pg.evaluate(UNTIL, ["!G.hand.on", 8])
        pg.evaluate(GO, 2)
        pg.evaluate("window.__gc.Mind.home()")
        pg.evaluate(UNTIL, ["M.at === 'home' && !M.job", 20])
        pg.evaluate(SEEK, "leaf")
        pg.evaluate(UNTIL, ["B.held", 40])
        pg.evaluate("() => { const G = window.__gc; G.start(JSON.parse(JSON.stringify(G.F))); G.close(); }")
        pg.evaluate(GO, 2)
        check(
            "another save opened while carrying: nothing is left over",
            pg.evaluate("!window.__gc.B.held && !window.__gc.W.token('leaf').visible"),
        )
        pg.close()
        pg = bird()
        r = pg.evaluate(
            """() => { const G = window.__gc, L = G.L, S = G.S; S.sexed = true; G.F.work.coins = 500; const row = () => { G.Kin.sheet(); return [document.getElementById('sheet').textContent.includes('รับคู่ให้'), document.getElementById('sheet').textContent.includes('อายุครบ 52 วัน')]; }; const a = row(); S.hatched = G.now() - 51 * L.DAY; const b = row(); G.close(); return { a, b }; }"""
        )
        check("can have a partner from day 52", r["a"][0] and not r["b"][0] and r["b"][1], r)
        r = pg.evaluate(
            """() => { const G = window.__gc, L = G.L; G.S.hatched = G.now() - 60 * L.DAY; const m = L.welcome(G.F, G.S, L.founder(Math.random, { want: 'pineapple', sex: G.S.genes.sex === 'M' ? 'F' : 'M' }), 'ฟ้าใส', G.now()); G.F.pair.bond = 80; G.place(true); return G.Mind.M.x; }"""
        )
        pg.evaluate(GO, 3)
        pg.evaluate(SEEK, "self")
        s = pg.evaluate(UNTIL, ["B.act && B.act.n === 'seek'", 25])
        x = pg.evaluate("window.__gc.Mind.M.x")
        check("comes over with a partner beside it, without bumping into it", s >= 0 and x < -0.36, [s, x])
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
