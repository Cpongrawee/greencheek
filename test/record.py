"""Work record: day, week and month tabs, names and colours, recent subjects: python test/record.py [tabs|edit|desk|old] [pc|phone|laptop] [night]"""

import sys
from playwright.sync_api import sync_playwright
from rig import *

part = sys.argv[1] if len(sys.argv) > 1 else "tabs"
which = sys.argv[2] if len(sys.argv) > 2 else "pc"
night = "night" in sys.argv
w, h = {"pc": (1440, 860), "phone": (393, 851), "laptop": (1280, 610)}[which]
# Friday 18 December 2026, with the sample work from the picture the design was chosen from
MAKE = """([h, m, kind]) => { const G = window.__gc, L = G.L, D = L.DAY, t = new Date(2026, 11, 18, h, m).getTime(), f = L.flock(L.fresh(t - 33 * D)), b = f.birds[0]; G.skew = t - Date.now(); Object.assign(b, { name: 'มะม่วง', hatched: t - 30 * D, at: t, last: t, trust: 70, peak: 70, skin: 'normal' }); f.begun = true; f.saved = t; f.cage = L.cage(t); L.upgrade(f, t); Work.setup(f, t); Sky.setup(f, t); Trip.setup(f, t); Object.assign(b.bar, { food: 80, water: 80, energy: 95, mood: 75, fun: 60, clean: 85, health: 95 }); b.moult.next = t + 90 * D; b.up = t + 9e7; for (const k of ['eyes', 'color', 'perch', 'c2', 'c3', 'c4', 'c5', 'fly']) b.log.push([t, k]);
  const N = ['เขียนรายงาน', 'อ่านหนังสือ', 'ภาษาอังกฤษ', 'งานกลุ่ม'], at = (d, h, m, min, n, ok = 1) => f.work.log.push([new Date(2026, 11, d, h, m + min).getTime(), n, ok, min]);
  if (kind === 'full') { for (let d = 1; d < 18; d++) if (d % 7 !== 6) [[9, 5, 60, 0], [10, 20, 90, 0], [13, 10, 60, 1], [14, 20, 45, 3], [19, 40, 50, 1]].slice(0, [4, 3, 5, 2, 5, 1, 0][d % 7]).forEach(x => at(d, x[0], x[1], x[2], N[(x[3] + (d % 5 ? 0 : 2)) % 4])); at(17, 23, 30, 60, N[0]); at(18, 9, 5, 60, N[0]); at(18, 10, 15, 90, N[0]); at(18, 13, 10, 60, N[1]); at(18, 14, 20, 45, N[2]); at(18, 19, 40, 50, N[1], 0); at(18, 20, 36, 3, '', 0); }
  if (kind === 'old') { f.work.coins = 0; for (let i = 0; i < 1100; i++) { const e = t - (1100 - i) * 6 * 36e5; f.work.log.push([e, N[i % 3], 1, 60]); } f.work.log.push([t - 36e5, N[0], 1, 30]); Work.start(f.work, t - 31 * 6e4, N[0], 30); Work.settle(f.work, t); f.work.run = null; f.work.back = []; }
  f.work.label = kind === 'none' ? '' : N[1]; if (G.Desk.on()) G.Desk.leave(); G.start(f); }"""
with sync_playwright() as p:
    b = launch(p)
    logs = []
    bad = []
    pg = ready(
        wire(
            b.new_context(
                viewport={"width": w, "height": h}, device_scale_factor=1.5 if which == "laptop" else 1
            ).new_page(),
            logs,
        )
    )
    ev = pg.evaluate
    pg.set_default_timeout(8000)
    tag = f"{which}-{'night' if night else 'day'}"

    def check(n, ok, got=""):
        print(("pass " if ok else "FAIL ") + n, got, flush=True)
        ok or bad.append(n)

    txt = lambda s: " ".join(pg.inner_text(s).split())
    W = lambda: ev("window.__gc.F.work")
    hour = [21, 30] if night else [20, 45]

    def shot(n):
        ev(RUN, 0.1)
        pg.wait_for_timeout(120)
        pg.screenshot(path=str(out / f"record/{tag}-{n}.png"))

    def whole(n):  # the sheet at full length
        ev("() => { const s = document.getElementById('sheet'); s.style.cssText = 'max-height:none;transition:none'; }")
        pg.set_viewport_size({"width": w, "height": 1400})
        shot(n)
        pg.set_viewport_size({"width": w, "height": h})
        ev("() => { document.getElementById('sheet').style.cssText = ''; }")

    fits = lambda: ev(
        "() => { const s = document.getElementById('body'); return s.scrollWidth <= s.clientWidth && [...s.querySelectorAll('button, .sum, .sub, .seg, .share')].every(e => { const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); return !r.width || r.left >= q.left && r.right <= q.right + .5; }); }"
    )

    def opened(kind="full"):
        ev(MAKE, hour + [kind])
        ev(RUN, 0.5)
        ev("window.__gc.Desk.record()")
        pg.wait_for_timeout(450)

    if part == "tabs":
        opened()
        s = txt("#rec")
        check(
            "day: real time, from midnight, including stopped sessions",
            "5.6 ชม." in s and "0:00 ถึง 20:39 น." in s and "ศุกร์ที่ 18 ธันวาคม" in s and "ไม่ได้ใส่ชื่อ" in s,
            s,
        )
        check("day: fits the sheet", fits())
        check("a 3-minute session is visible", pg.locator(".ten .hx").count() == 1)
        check(
            "long empty hours become one row",
            "1–8" in txt(".ten") and pg.locator(".ten span").count() == 14,
            txt(".ten"),
        )
        check("opens on today, tomorrow is not available", pg.is_disabled("[data-go='1']"))
        whole("1-day")
        pg.click("[data-go='-1']")
        s = txt("#rec")
        check("yesterday ends at 24:00", "17 ธันวาคม" in s and "24:00 น." in s, s[:90])
        check("the button keeps focus", ev("document.activeElement.dataset.f") == "prev")
        pg.click("[data-go='1']")
        tall = ev("document.getElementById('sheet').offsetHeight")
        pg.click("[data-t='1']")
        s = txt("#rec")
        check(
            "the week starts on Sunday and compares the same period",
            "13 ธ.ค. ถึง 19 ธ.ค." in s and "ช่วงเดียวกันของสัปดาห์ก่อน" in s and s.index("อา") < s.index("พฤ"),
            s,
        )
        check(
            "week: fits, and the sheet keeps its height",
            fits() and ev("document.getElementById('sheet').offsetHeight") == tall,
        )
        whole("2-week")
        v = ev(
            "() => { const w = window.__gc.F.work, a = Work.week0(window.__gc.now()); return [Work.tally(w, a, Work.day0(a, 7)).min, [...document.querySelectorAll('.wk b')].reduce((s, e) => { const [h, m] = e.textContent.split(':').map(Number); return s + h * 60 + m; }, 0)]; }"
        )
        check("the bars add up to the total", v[0] == v[1] > 0, v)
        pg.click("[data-t='2']")
        s = txt("#rec")
        check(
            "month: calendar, average, usual hours",
            "เฉลี่ยวันละ" in s and "ทำงานมากที่สุดช่วง" in s and pg.locator(".cal button").count() == 18,
            s[:60] + s[-60:],
        )
        check("month: fits the sheet", fits())
        check(
            "every number is centred in its square",
            ev(
                "() => [...document.querySelectorAll('.cal button')].every(e => { const t = document.createRange(); t.selectNodeContents(e); const a = t.getBoundingClientRect(), b = e.getBoundingClientRect(); return Math.abs(a.left + a.right - b.left - b.right) < 3; })"
            ),
        )
        check(
            "1 December is under Tuesday",
            ev("() => [...document.querySelector('.cal').children].findIndex(e => e.textContent === '1') % 7") == 2,
        )
        whole("3-month")
        check("first month: cannot go back", pg.is_disabled("[data-go='-1']"))
        pg.click(".cal [data-day] >> nth=8")
        s = txt("#rec")
        check(
            "tapping a date opens that day",
            "9 ธันวาคม" in s and pg.get_attribute("[data-t='0']", "aria-pressed") == "true",
            s[:60],
        )
        pg.click("[data-t='1']")
        check(
            "the week of the day being viewed",
            "6 ธ.ค. ถึง 12 ธ.ค." in txt("#rec") and "สัปดาห์ก่อนหน้า" in txt("#rec"),
            txt("#rec")[:110],
        )
        pg.click(".wk button >> nth=1")
        check("tapping a bar opens that day", "7 ธันวาคม" in txt("#rec"))
        pg.click("#shx")
        pg.wait_for_timeout(400)
        opened("none")
        s = txt("#rec")
        check("empty: day", "0 นาที" in s and "ยังไม่มีบันทึก" in s, s)
        pg.click("[data-t='1']")
        pg.click("[data-t='2']")
        check("empty: month", "ยังไม่มีบันทึก" in txt("#rec") and not pg.locator(".hr").count())
        shot("4-empty")
    if part == "edit":
        opened()
        c = W()["coins"]
        n0 = len(W()["log"])
        pg.click(".subs button >> nth=0")
        check("opens the edit page", pg.input_value("#rcn") == "เขียนรายงาน")
        shot("5-edit")
        pg.fill("#rcn", "ธีสิส")
        pg.click("[data-c='4']")
        pg.click("[data-ok]")
        k = W()
        check(
            "name and colour change everywhere",
            "ธีสิส" in txt("#rec")
            and "เขียนรายงาน" not in txt("#rec")
            and ["ธีสิส", 4] in k["subs"]
            and not any(l[1] == "เขียนรายงาน" for l in k["log"]),
            k["subs"],
        )
        m = ev("Work.today(window.__gc.F.work, window.__gc.now())")
        pg.click(".subs button >> nth=1")
        pg.fill("#rcn", "ธีสิส")
        check(
            "warns before merging",
            "แยกกลับไม่ได้" in txt("#rcm") and txt("[data-ok]") == "รวมเป็นงานเดียว" and pg.is_hidden("#rcc"),
        )
        pg.click("[data-ok]")
        check(
            "merged with the same total time",
            ev("Work.today(window.__gc.F.work, window.__gc.now())") == m
            and "อ่านหนังสือ" not in txt("#rec")
            and W()["label"] == "ธีสิส",
            txt(".subs"),
        )
        pg.click(".subs button >> nth=0")
        pg.fill("#rcn", "  ")
        check("an empty name cannot be saved", pg.is_disabled("[data-ok]"))
        pg.click("[data-x]")
        check("back without changes", "ธีสิส" in txt("#rec"))
        pg.click(".ten .hx")
        check(
            "edit one session: shows its time",
            "20:36 ถึง 20:39 น." in txt("#rec") and "3 นาที" in txt("#rec"),
            txt("#rec"),
        )
        shot("6-fix")
        pg.click("#rec .chips button >> nth=0")
        pg.click("[data-ok]")
        last = W()["log"][-1]
        check(
            "one session changes, its time does not",
            last[1] and last[3] == 3 and not pg.locator(".ten .hx").count(),
            last,
        )
        check("coins and session count are unchanged", W()["coins"] == c and len(W()["log"]) == n0)
        pg.click(".ten button >> nth=0")
        pg.fill("#rcn", "<b>x&\"'")
        pg.keyboard.press("Enter")
        check(
            "special characters do not become code",
            "<b>x&\"'" in txt("#rec") and not pg.locator("#rec .subs b b").count(),
        )
        pg.click(".subs button:has-text('<b>x')")
        check("can be edited again", pg.input_value("#rcn") == "<b>x&\"'")
        pg.click("#shx")
        pg.wait_for_timeout(300)
        s = ev("JSON.parse(localStorage.getItem('greencheek-v1')).work")
        check("it is in the save", s["subs"] == W()["subs"] and s["log"] == W()["log"])
    if part == "desk":
        ev(MAKE, hour + ["full"])
        ev(RUN, 0.5)
        pg.click("#work")
        pg.wait_for_selector("#lab")
        q = pg.locator(".recent button")
        check(
            "four recent subjects, with the typed one selected",
            q.count() == 4 and pg.locator(".recent [aria-pressed=true]").inner_text() == "อ่านหนังสือ",
            q.all_inner_texts(),
        )
        check(
            "one row, no overflow",
            ev(
                "() => { const b = [...document.querySelectorAll('.recent button')].map(e => e.getBoundingClientRect()); return b.every(r => r.top === b[0].top && r.left >= 0 && r.right <= innerWidth); }"
            ),
        )
        check(
            "short names are not cut",
            ev(
                "() => [...document.querySelectorAll('.recent button')].filter(e => e.textContent === 'งานกลุ่ม').every(e => e.scrollWidth <= e.clientWidth)"
            ),
        )
        check("today's time matches the record", "5 ชั่วโมง 38 นาที" in txt(".tally"), txt(".tally"))
        shot("7-start")
        q.nth(1).click()
        v = pg.input_value("#lab")
        check(
            "a tap fills in the name",
            v == q.nth(1).inner_text() and q.nth(1).get_attribute("aria-pressed") == "true",
            v,
        )
        q.nth(1).click()
        check("a second tap removes it", pg.input_value("#lab") == "")
        pg.fill("#lab", "งานกลุ่ม")
        check(
            "typing the same name selects the button",
            pg.locator(".recent [aria-pressed=true]").inner_text() == "งานกลุ่ม",
        )
        pg.click("[data-k=go]")
        pg.wait_for_timeout(300)
        check("starts with that name", W()["run"]["label"] == "งานกลุ่ม")
        ev(MAKE, hour + ["none"])
        ev(RUN, 0.5)
        pg.click("#work")
        pg.wait_for_selector("#lab")
        check("never worked: no empty row", not pg.locator(".recent").count())
    if part == "old":
        opened("old")
        k = W()
        check(
            "keeps 1000 sessions, the rest become totals per day",
            k["past"]["names"] and sum(len(v) for v in k["past"]["d"].values()) > 0 and len(k["log"]) in (1000, 1001),
            (len(k["log"]), len(k["past"]["d"])),
        )
        pg.click("[data-t='2']")
        for _ in range(8):
            pg.click("[data-go='-1']")
        s = txt("#rec")
        check("old months still have colour", pg.locator(".cal .l4").count() > 9 and "เมษายน" in s, s[:60])
        shot("8-old")
        pg.click(".cal .l4 >> nth=0")
        s = txt("#rec")
        check(
            "old days only have a total",
            "วันเก่าเหลือเฉพาะยอดรวม" in s and not pg.locator(".ten").count() and "แยกตามงาน" in s,
            s,
        )
        ev(
            "() => { const f = JSON.parse(JSON.stringify(window.__gc.F)); delete f.work.subs; delete f.work.past; window.__gc.close(); window.__gc.start(f); window.__gc.Desk.record(); }"
        )
        pg.wait_for_timeout(300)
        check("an old save without the new fields opens", "ชม." in txt("#rec") and len(W()["subs"]) == 3, W()["subs"])
    print("\n".join(logs) or "no errors")
    b.close()
    assert not bad and not logs, bad
