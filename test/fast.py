"""Runs a test on the real graphics card instead of drawing on the processor. Much faster, same checks: python test/fast.py test/focus.py pc
Many tests at once: python test/fast.py all 4 list.txt (one test per line). Results go to shots/reg/. Never use it for test/pace.py, which must run alone"""

import pathlib, runpy, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

root = pathlib.Path(__file__).parent.parent
if sys.argv[1] == "all":
    out = root / "shots" / "reg"
    out.mkdir(parents=True, exist_ok=True)
    bad = []

    def one(line):
        t = time.time()
        f = out / (line.replace("/", "_").replace(" ", "_") + ".txt")
        with open(f, "w", encoding="utf-8") as h:
            try:
                code = subprocess.run(
                    [sys.executable, "-X", "utf8", __file__, *line.split()],
                    cwd=root,
                    stdout=h,
                    stderr=subprocess.STDOUT,
                    timeout=300,
                ).returncode
            except subprocess.TimeoutExpired:
                code = "timeout"
        print("pass" if code == 0 else "FAIL", f"{time.time() - t:4.0f} s", line, "" if code == 0 else code, flush=True)
        code == 0 or bad.append(line)

    with ThreadPoolExecutor(int(sys.argv[2])) as ex:
        list(ex.map(one, [l.strip() for l in open(sys.argv[3], encoding="utf-8") if l.strip()]))
    print("failed:", bad or "none")
    sys.exit(bool(bad))
from playwright.sync_api import BrowserType

real = BrowserType.launch


def launch(self, **k):
    k["args"] = [a.replace("swiftshader", "d3d11") for a in k.get("args", []) if a != "--enable-unsafe-swiftshader"]
    return real(self, **k)


BrowserType.launch = launch
sys.argv = [str(pathlib.Path(sys.argv[1]).resolve()), *sys.argv[2:]]
sys.path.insert(0, str(pathlib.Path(sys.argv[0]).parent))
sys.path.insert(0, str(root / "test"))
runpy.run_path(sys.argv[0], run_name="__main__")
