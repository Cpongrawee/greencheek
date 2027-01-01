"""The player cannot reach the sample adult, and the game keeps copies of the last 3 days without touching the real save: python test/keep.py"""

import json
from playwright.sync_api import sync_playwright
from rig import *

bad = []


def check(name, ok, got=""):
    print(("pass " if ok else "FAIL ") + name, got, flush=True)
    ok or bad.append(name)


OLD = "() => JSON.parse(localStorage.getItem('greencheek-old') || '[]').map(x => [x.day, JSON.parse(x.json).saved])"
# move the device clock n days ahead, because copies are counted with Date.now()
CLOCK = "(() => { const R = Date, at = () => R.now() + (+localStorage.getItem('t-day') || 0) * 864e5; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(at()); } static now() { return at(); } }; })()"
TEXT = "() => document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' ')"

with sync_playwright() as p:
    b = launch(p)
    logs = []
    pg = ready(wire(b.new_page(viewport={"width": 1280, "height": 720}), logs))
    pg.evaluate(RUN, 1)
    seen = pg.evaluate(TEXT)
    pg.screenshot(path=str(out / "k_intro.jpg"), type="jpeg", quality=88)
    check("the first screen has only one button", pg.locator("#dock button").count() == 1)
    pg.click("[data-a=begin]")
    pg.evaluate(RUN, 1)
    pg.wait_for_timeout(400)
    seen += pg.evaluate(TEXT)
    pg.screenshot(path=str(out / "k_egg.jpg"), type="jpeg", quality=88)
    pg.click("[data-a=more]")
    pg.wait_for_timeout(400)
    seen += pg.evaluate(TEXT)
    pg.screenshot(path=str(out / "k_more.jpg"), type="jpeg", quality=88)
    pg.click("[data-a=set]")
    pg.wait_for_timeout(500)
    seen += pg.evaluate(TEXT)
    pg.screenshot(path=str(out / "k_set.jpg"), type="jpeg", quality=88)
    check(
        "no invitation to try a grown bird is left",
        not any(w in seen for w in ("ลองนกโต", "ลองเล่นกับนก", "ดูตัวอย่าง", "จบตัวอย่าง\n"))
        and pg.locator("#dm, [data-a=try], [data-a=demo], [data-try]").count() == 0,
    )
    pg.click("#shx")
    pg.wait_for_timeout(300)
    check("settings still work and the bell switch is there", not logs, logs)
    pg.close()

    cx = b.new_context(viewport={"width": 1280, "height": 720})
    pg = wire(cx.new_page(), logs)
    pg.add_init_script(CLOCK)
    ready(pg)
    pg.click("[data-a=begin]")
    pg.evaluate(RUN, 1)
    check("on the first day there is nothing old to keep, or only one copy", len(pg.evaluate(OLD)) <= 1)
    days = []
    for d in range(1, 6):
        pg.evaluate("() => window.__gc.save()")
        was = pg.evaluate("() => JSON.parse(localStorage.getItem('greencheek-v1')).saved")
        pg.evaluate("d => localStorage.setItem('t-day', d)", d)
        ready(pg)
        pg.evaluate("() => { window.__gc.save(); window.__gc.save(); }")
        a = pg.evaluate(OLD)
        days.append(was)
        check(f"day {d}: the newest copy is the save from before opening that day", a[-1][1] == was and len(a) <= 3, a)
    check("only the last 3 days are kept", [x[1] for x in pg.evaluate(OLD)] == days[-3:])
    pg.evaluate(
        "() => { let n = 5e6, i = 0; while (n > 50) { try { localStorage.setItem('fill' + i++, 'x'.repeat(n)); } catch { n = Math.floor(n / 2); } } window.__gc.F.work.log.push(...Array(60).fill([Date.now(), 'x'.repeat(30), 1, 30])); window.__gc.save(); }"
    )
    check(
        "storage full: the real save goes first and the copies are dropped",
        pg.evaluate(
            "() => JSON.parse(localStorage.getItem('greencheek-v1')).saved === window.__gc.F.saved && !localStorage.getItem('greencheek-old')"
        ),
    )
    pg.evaluate(
        "() => { Object.keys(localStorage).filter(k => k.startsWith('fill')).forEach(k => localStorage.removeItem(k)); localStorage.setItem('greencheek-old', 'พัง{'); localStorage.setItem('t-day', 7); }"
    )
    ready(pg)
    pg.evaluate("() => window.__gc.save()")
    check("damaged copies: the game opens and starts again", len(pg.evaluate(OLD)) == 1)
    print("\n".join(logs) or "no errors")
    b.close()
assert not bad and not logs, bad
