"""The colour surprise: hatching, colour appearing part by part, and the reveal"""

import pathlib, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).parent.parent
(root / "shots").mkdir(exist_ok=True)
out = root / "shots"
three = (root / "node_modules/three/build/three.min.js").read_text(encoding="utf-8")
want = set(sys.argv[1:])
RUN = "(n) => { const g = window.__gc; for (let i = 0; i < n * 30; i++) g.step(1 / 30); g.W.render(); }"
SKIP = "(h) => { const G = window.__gc; G.skew = G.now() - Date.now() + h * 36e5; G.second(); }"

with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        args=[
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
            "--allow-file-access-from-files",
        ],
    )
    logs = []

    def page(w=393, h=851):
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        pg.on(
            "console",
            lambda m: (
                logs.append(f"{m.type}: {m.text}"[:700]) if m.type == "error" and "ERR_FAILED" not in m.text else None
            ),
        )
        pg.on("pageerror", lambda e: logs.append(f"pageerror: {e} {e.stack}"[:1500]))
        pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(body=three, content_type="text/javascript"))
        pg.route("https://fonts.googleapis.com/**", lambda r: r.abort())
        pg.add_init_script("window.__test = true; try { localStorage.setItem('greencheek-lang', 'th'); } catch {}")
        pg.goto((root / "index.html").as_uri())
        pg.wait_for_function("window.__gc && window.__gc.S", timeout=60000)
        return pg

    def snap(pg, name):
        pg.wait_for_timeout(420)
        pg.screenshot(path=str(out / f"{name}.jpg"), type="jpeg", quality=88)
        print(name, "|", pg.inner_text("#say"), "|", " ".join(pg.inner_text("#dock").split()))

    def bird(pg, g, hour=10, trust=70, skin="normal", **more):
        """เซฟรูปแบบเฟส 1 เพื่อทดสอบการอัปเกรดไปในตัว"""
        pg.evaluate(
            """([g, h, trust, skin, more]) => { const G = window.__gc, L = G.L, d = new Date(); d.setHours(h, 0, 0, 0); G.skew = d.getTime() - Date.now(); let s; do s = L.fresh(G.now(), Math.random); while (s.skin !== skin); s = JSON.parse(JSON.stringify(s)); for (const k of ['id','kin','sexed','tricks','moult']) delete s[k];
          Object.assign(s, { begun: true, name: 'มะม่วง', seed: 7, trust, peak: trust, hatched: G.now() - (g <= 1 ? g : 1 + (g - 1) / .3 * 3) * L.GROW, last: G.now() - 6e5, at: G.now(), visits: 3, good: 5 }); s.fav.spot = 'cheek'; Object.assign(s.bar, { food: 80, energy: 85, mood: 75, clean: 85, health: 95 }); G.start(s); if (G.F.work) { G.F.work.coins = 3000; Object.assign(G.F.work.stock, { formula: 40, plate: 40, seed: 40, med: 9 }); for (const k in G.F.work.fresh) G.F.work.fresh[k] = Array(20).fill(G.now()); } Object.assign(G.S, more); G.S.moult.next = G.now() + 9e9; }""",
            [g, hour, trust, skin, more],
        )

    pg = page()
    bird(pg, 0.02, 10, 20, "pineapple")
    NAME = pg.evaluate("window.__gc.L.SKIN.pineapple")
    hidden = lambda: NAME not in pg.inner_text("body")
    GO = "g => { const G = window.__gc; G.S.hatched = G.now() - g * G.L.GROW; Object.assign(G.S.bar, { food: 80, energy: 85, mood: 75, clean: 85, health: 95 }); G.S.sick = null; G.second(); }"
    for g in (0.3, 0.44, 0.6, 0.68, 0.76, 0.85):
        pg.evaluate(GO, g)
        pg.evaluate(RUN, 2.5)
        snap(pg, f"g_{int(g * 100)}")
        assert hidden()
        assert not pg.evaluate("document.getElementById('sheet').classList.contains('on')")
        if g in (0.44, 0.76):
            pg.click("[data-a=more]")
            pg.click("[data-a=book]")
            pg.wait_for_timeout(500)
            assert hidden()
            pg.evaluate(
                "[...document.querySelectorAll('#body h3')].find(e => e.textContent === 'สีขน').nextElementSibling.scrollIntoView({block:'center'})"
            )
            snap(pg, f"g_book{int(g * 100)}")
            pg.click("#shx")
            pg.wait_for_timeout(300)
            if g < 0.5:
                continue
            pg.click("[data-a=more]")
            pg.click("[data-a=kin]")
            pg.wait_for_timeout(300)
            assert hidden(), "kin"
            assert pg.is_disabled("#dna")
            pg.click("#shx")
            pg.wait_for_timeout(300)
    pg.evaluate(GO, 0.93)
    pg.evaluate(RUN, 3)
    snap(pg, "g_turn")
    assert hidden(), "the colour name must wait until the bird has turned around"
    pg.evaluate(RUN, 6)
    snap(pg, "g_reveal")
    assert not hidden()
    pg.click("#rk")
    pg.evaluate(RUN, 3)
    assert not pg.evaluate("document.getElementById('sheet').classList.contains('on')")
    snap(pg, "g_after")
    assert pg.evaluate("window.__gc.S.log.filter(l => l[1] === 'c5').length") == 1
    print("logs", logs)
    b.close()
    assert not logs
    print("pass")
