"""Hatching at 21:17, after bedtime: the chick must stay awake to be fed and held, then sleep"""

from playwright.sync_api import sync_playwright
from rig import RUN, launch, out, ready, wire

SKEW = "(ms) => { const G = window.__gc; G.skew = G.now() + ms - Date.now(); G.second(); }"
with sync_playwright() as p:
    b = launch(p)
    logs = []
    pg = ready(wire(b.new_page(viewport={"width": 393, "height": 851}, has_touch=True), logs))

    def snap(n):
        pg.wait_for_timeout(420)
        pg.screenshot(path=str(out / f"{n}.jpg"), type="jpeg", quality=88)
        print(n, "|", pg.inner_text("#say"))

    sleep = lambda: pg.evaluate("window.__gc.B.mode.sleep")
    bar = lambda k: pg.evaluate("k => window.__gc.S.bar[k]", k)
    pg.click("[data-a=begin]")
    pg.evaluate(RUN, 1)
    pg.evaluate(
        "() => { const G = window.__gc, d = new Date(); d.setDate(d.getDate() + 4); d.setHours(21, 17, 0, 0); G.skew = d - Date.now(); G.S.born = G.now() - G.L.EGG - 1000; G.S.at = G.now(); G.second(); }"
    )
    pg.evaluate(RUN, 1.5)
    pg.click("[data-a=hatch]")
    pg.evaluate(RUN, 18)
    assert sleep() < 0.1
    snap("n_born")
    pg.evaluate(
        SKEW, 25 * 60000
    )  # 25 minutes to think of a name: the awake time must start again when it goes into the nest
    pg.fill("#bn", "มะม่วง")
    pg.click("#bk")
    pg.evaluate(SKEW, 10 * 60000)
    pg.evaluate(RUN, 6)
    assert sleep() < 0.1
    snap("n_nest")
    f = bar("food")
    pg.click("[data-a=feed]")
    pg.evaluate(RUN, 11)
    assert bar("food") > f + 40
    snap("n_fed")
    pg.click("[data-a=hand]")
    pg.evaluate(RUN, 5)
    assert pg.evaluate("window.__gc.S.log.some(l => l[1] === 'palm')")
    snap("n_palm")
    pg.click("[data-a=hand]")
    pg.evaluate(RUN, 5)
    pg.evaluate(SKEW, 31 * 60000)
    pg.evaluate(RUN, 7)
    assert sleep() > 0.9
    snap("n_sleep")
    assert not logs, logs
    print("hatched at night, fed, held, then asleep: pass")
    b.close()
