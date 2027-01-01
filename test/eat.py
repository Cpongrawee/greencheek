"""Eating: the syringe tip stays at the chick's beak, the milk runs out, wings never open far enough to show the colour, a grown bird takes food from the real cup and dish, and drinks at the water surface: python test/eat.py"""

import re
from playwright.sync_api import sync_playwright
from rig import *

MAKE = (
    re.search(r'MAKE = """(.*?)"""', (root / "test/pace.py").read_text(encoding="utf-8"), re.S)
    .group(1)
    .replace("food: 80, water: 80", "food: 30, water: 30")
)
BABY = """() => { const G = window.__gc, B = G.B, V = THREE.Vector3; let worst = 0, wing = 0, n = 0, bob = [9, -9], on = 0; const was = G.S.bar.food; G.feed('formula'); while (G.seq && n++ < 1500) { G.step(1 / 30); wing = Math.max(wing, B.x.wingL, B.x.wingR); if (B.act && B.act.n === 'gulp') { on++; const d = G.W.syringe.position.distanceTo(B.gape(new V())); worst = Math.max(worst, d); const y = B.mouth().y; bob = [Math.min(bob[0], y), Math.max(bob[1], y)]; } }
  return { ended: !G.seq, secs: +(n / 30).toFixed(1), worst: +worst.toFixed(3), wing: +wing.toFixed(3), bob: +(bob[1] - bob[0]).toFixed(3), fed: G.S.bar.food - was, hidden: !G.W.syringe.visible, on }; }"""
CUP = """k => { const G = window.__gc, B = G.B, M = G.Mind; if (k === 'food') { G.F.cage.food = { id: 'plate', left: 100, at: G.now() }; G.S.bar.water = 95; } else { G.F.cage.water.left = 100; G.S.bar.food = 95; G.S.bar.water = 25; } B.act = null; M.clear(); M.filled(k); const job = k === 'food' ? 'eat' : 'drink'; let n = 0; while (M.M.job !== job && n++ < 3000) G.step(1 / 30); const was = G.S.bar[k]; let near = [], foot = 0, seen = 0, best = 9, hand = [], bite = [], cur = 9, k0 = ''; n = 0;
  while (M.M.job === job && n++ < 1800) { G.step(1 / 30); const a = B.act; if (a && a.n === 'dine') { if (a.q && a.q.k === 'grab' && a.q.t > .13) near.push(B.mouth().distanceTo(a.q.goal)); const k = a.q ? a.q.k : '', dg = B.mouth().distanceTo(B.gripAt()); if (k0 === 'pass' && k !== 'pass') hand.push(cur); if (k === 'pass') cur = dg; if (k === 'nib') cur = k0 === 'nib' ? Math.min(cur, dg) : dg; if (k0 === 'nib' && k !== 'nib') bite.push(cur); k0 = k; if (B.bit.visible) seen++; if (B.bit.visible && B.bit.parent === B.legs[1]) foot++; } if (a && a.n === 'sip') best = Math.min(best, B.mouth().distanceTo(a.at())); }
  return { secs: +(n / 30).toFixed(1), miss: near.length ? +Math.max(...near).toFixed(3) : null, bites: near.length, seen, foot, best: +best.toFixed(3), pass: hand.map(x => +x.toFixed(3)), nib: bite.map(x => +x.toFixed(3)), gain: Math.round(G.S.bar[k] - was), left: B.bit.visible }; }"""
HAND = """() => { const G = window.__gc, B = G.B; G.F.work.stock.seed = 3; const was = G.S.bar.food; G.feed('seed'); let n = 0, bites = 0, k0 = ''; while (G.seq && n++ < 1500) { G.step(1 / 30); const k = B.act && B.act.n === 'dine' && B.act.q ? B.act.q.k : ''; if (k === 'grab' && k0 !== 'grab') bites++; k0 = k; } return { ended: !G.seq, secs: +(n / 30).toFixed(1), bites, gain: G.S.bar.food - was, hidden: !G.W.dish.visible }; }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    bad = []

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    def bird(age):
        pg = ready(wire(b.new_context(viewport={"width": 700, "height": 500}).new_page(), logs))
        pg.evaluate(MAKE, age)
        pg.evaluate("() => { const w = window.__gc.F.work; w.stock.formula = 5; }")
        pg.evaluate(RUN, 1)
        return pg

    for age in (0.1, 2.2, 5):
        pg = bird(age)
        r = pg.evaluate(BABY)
        check(
            f"feeding a chick on day {age}",
            r["ended"]
            and r["hidden"]
            and r["on"] > 60
            and r["worst"] < 0.08
            and r["bob"] > 0.05
            and r["fed"] > 30
            and 6 < r["secs"] < 14
            and r["wing"] < 0.05,
            r,
        )
        pg.close()
    pg = bird(30)
    r = pg.evaluate(CUP, "food")
    check(
        "eating from the cup",
        r["bites"] >= 2
        and r["miss"] < 0.10
        and r["seen"] > 20
        and r["gain"] > 15
        and not r["left"]
        and max(r["pass"] + r["nib"] + [0]) < 0.09,
        r,
    )
    r = pg.evaluate(CUP, "water")
    check("drinking", r["best"] < 0.10 and r["gain"] > 10, r)
    r = pg.evaluate(HAND)
    check(
        "taking a treat from the hand",
        r["ended"] and r["bites"] >= 2 and r["gain"] > 0 and r["hidden"] and r["secs"] < 25,
        r,
    )
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
