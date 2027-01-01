"""Sheets are easy to read by day and night, and the day of the colour reveal: python test/panels.py [night|day|reveal]   default: all"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

part = sys.argv[1:] or ["night", "day", "reveal"]
MAKE = """([age, h, more]) => { const G = window.__gc, L = G.L, D = L.DAY, t = new Date().setHours(h, 0, 0, 0), f = L.flock(L.fresh(t - 3 * D - age * D)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', seed: 7, skin: 'pineapple', hatched: t - age * D, at: t, last: t, trust: 70, peak: 70 }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 95, mood: 75, fun: 60, clean: 85, health: 95 }); b.up = t + 9e7; b.moult = { n: 1, pins: 0, next: 9e15 }; for (const k of ['eyes', 'color', 'perch', 'c2', 'c3', 'c4']) b.log.push([t, k]);
  if (more) { const w = f.work, T = f.trip, ids = Object.values(Trip.FINDS).flat().map(x => x[0]), P = Object.keys(Trip.PLANTS); b.log.push([t, 'c5'], [t, 'fly']); b.sexed = true; b.trips = { n: 40 }; w.coins = 22; for (let i = 25; i >= 0; i--) w.log.push([t - i * D * .9 - 36e5, ['อ่านบทความ', 'เขียนโค้ด'][i % 2], 1, [30, 60, 90][i % 3]]); for (let i = 0; i < 12; i++) b.wts.push([t - (14 - i) * D, 8 + i * 4.4]);
    T.n = 31; T.who[b.id] = ['มะม่วง', 'pineapple', 7]; ids.forEach((id, i) => { if (i % 3) T.got[id] = [t, 1 + i % 4, b.id]; }); T.show = ids.filter(x => T.got[x]).slice(0, 2); T.seeds = [P[0]]; P.forEach((k, i) => T.plants.push([k, t - i * 2.1 * D])); T.rows.push([t - 36e5, b.id, 'yard', 0, 1, 'peg', 1.3, 0]); w.graves = [{ name: 'ถั่วเขียว', skin: 'turquoise', seed: 12, age: 1.1, hatched: t - 40 * D, came: 0, died: t - 9 * D, trust: 81, cause: 'cold', shown: true }]; }
  G.start(f); G.Mind.M.roam = G.Mind.M.rest = 999; G.Mind.clear(); G.Mind.M.rest = 999; }"""
OPEN = {
    "ร้าน": "Desk.shop('ยาหมดแล้ว')",
    "สมุดบันทึก": "book()",
    "ห้อง": "Air.sheet()",
    "บันทึกงาน": "Desk.record()",
    "ของสะสม": "Album.book(Object.keys(G.F.trip.got)[1])",
    "สวน": "Album.garden('ปลูกแล้ว')",
    "ภาพถ่าย": "Album.photos()",
    "สุขภาพ": "vet()",
    "ตั้งค่า": "settings()",
    "ครอบครัว": "Kin.sheet()",
    "จัดห้อง": "room()",
    "ความทรงจำ": "Desk.memorial()",
    "ลาก่อน": "Desk.farewell(Object.assign(G.S, { dead: G.now(), cause: 'food' }))",
}
# every text in a sheet: contrast against its real background, 3 for large text and 4.5 for normal text
DIM = """() => { const f = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = c => .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]), rgb = s => { const m = s.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; }, over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])), out = [];
  const ground = e => { const l = []; for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c[3]) l.push(c); if (c[3] === 1) break; } return l.reverse().reduce((r, c) => over(c, r), [255, 255, 255]); };
  const w = document.createTreeWalker(document.getElementById('sheet'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.textContent.trim(), e = w.currentNode.parentElement; if (!t || !e.getClientRects().length) continue; const svg = e.closest('svg'), s = getComputedStyle(e), c = rgb(svg ? s.fill : s.color), bg = ground(svg ? svg.parentElement : e.matches('.bars i b') ? e.closest('.bars') : e); let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; const a = lum(over([c[0], c[1], c[2], c[3] * o], bg)), b = lum(bg), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), z = parseFloat(s.fontSize); if (r < (z >= 24 || z >= 18.66 && +s.fontWeight >= 700 ? 3 : 4.5)) out.push([t.slice(0, 20), +r.toFixed(2)]); }
  return [lum(ground(document.getElementById('sheet'))), out]; }"""
with sync_playwright() as p:
    b = launch(p, "--use-angle=d3d11")
    logs = []
    bad = []

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    def page(w, h):
        return ready(wire(b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1.5).new_page(), logs))

    for name, hour in (("night", 22), ("day", 11)):
        if name not in part:
            continue
        pg = page(1280, 610)
        pg.evaluate(MAKE, [45, hour, 1])
        for n, js in OPEN.items():
            pg.evaluate("() => { const G = window.__gc; G.close(); G.hud(); G." + js + "; }")
            pg.wait_for_timeout(450)
            l, low = pg.evaluate(DIM)
            check(f"{n} ({name})", not low and (l < 0.05 if name == "night" else l > 0.9), (round(l, 3), low))
            n in ("ร้าน", "ห้อง", "บันทึกงาน") and pg.screenshot(path=str(out / f"panel-{name}-{list(OPEN).index(n)}.png"))
        pg.close()
    if "reveal" in part:
        ON = "() => [document.body.classList.contains('coat'), !document.getElementById('coat').hidden, window.__gc.S.log.some(l => l[1] === 'c5')]"
        for w, h in ((1280, 610), (1707, 830), (393, 851)):
            pg = page(w, h)
            NAME = pg.evaluate("window.__gc.L.SKIN.pineapple")
            pg.evaluate(MAKE, [6.46, 15, 0])
            pg.evaluate("window.__gc.second()")
            pg.evaluate(RUN, 4)
            pg.wait_for_timeout(700)
            s = (pg.evaluate(ON), NAME in pg.inner_text("body"), pg.is_visible("#top"))
            check(f"{w}x{h} turns around first, without the colour name", s == ([True, False, False], False, False), s)
            pg.evaluate(RUN, 6.5)
            pg.wait_for_timeout(1900)
            t = pg.inner_text("#coat")
            check(
                f"{w}x{h} shows the colour name", pg.evaluate(ON) == [True, True, True] and NAME in t and "มะม่วง" in t
            )
            r = pg.evaluate(
                "() => { const G = window.__gc, y = v => (1 - v.project(G.W.cam).y) / 2 * innerHeight, h = G.B.headWorld(); h.y += .42 * G.B.size; return [y(h), y(G.B.root.position.clone().add(K.V(0, -.3, 0))), document.querySelector('#coat p').getBoundingClientRect().top, document.getElementById('rk').getBoundingClientRect().bottom, innerHeight]; }"
            )
            check(
                f"{w}x{h} head on screen, name below the bird, button on screen",
                r[0] > 4 and r[1] < r[2] and r[3] <= r[4],
                [round(x) for x in r],
            )
            pg.screenshot(path=str(out / f"reveal-{w}.png"))
            if w == 1707:
                pg.keyboard.press("Escape")
            else:
                pg.click("#rk")
            pg.wait_for_timeout(700)
            pg.evaluate(RUN, 1)
            check(
                f"{w}x{h} close and play on",
                pg.evaluate(ON) == [False, False, True] and pg.is_visible("[data-a=hand]") and pg.is_visible("#top"),
            )
            pg.close()
        pg = page(1280, 610)
        pg.evaluate(MAKE, [6.46, 15, 0])
        pg.evaluate("window.__gc.second()")
        pg.evaluate(RUN, 3)
        f = pg.evaluate("JSON.parse(JSON.stringify(window.__gc.F))")
        pg.evaluate("f => window.__gc.start(f)", f)
        check("closed before the name: it can start again", pg.evaluate(ON) == [False, False, False])
        pg.evaluate(RUN, 12)
        check("and then it is shown next time", pg.evaluate(ON)[2])
        pg.close()
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
