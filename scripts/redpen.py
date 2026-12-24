#!/usr/bin/env -S uv run -q --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.56.0"]
# ///
"""redpen.py look  PAGE FOLDER [before|after]   screenshot the page and measure it (PAGE: a link or an .html file)
redpen.py draw  FOLDER [before|after]        draw the kept marks on the screenshot
redpen.py video FOLDER                       before, marks, after: video.mp4 (1080x1350, silent) and sheet.jpg
"""
import json, math, os, re, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

ENGINE = pathlib.Path(__file__).resolve().parent.parent / "engine"
WIDTH, TALLEST, FPS = 1280, 9000, 30
NOTES = {  # kind: (what the pen writes, how to fix it)
    "claim": ("says who?", "Use a number, name or review the owner can prove. If there is none, delete the block."),
    "overlap": ("these collide", "Give each its own space. Check it at phone width too."),
    "side-stripe": ("stripe for no reason", "Remove it. If the row has a state, say the state in words."),
    "gradient-text": ("gradient text", "One solid colour. Let size or weight carry the emphasis."),
    "purple-gradient": ("the default purple", "One flat colour that belongs to this product."),
    "glow": ("why does it glow?", "Drop the coloured shadow. Use a border or nothing."),
    "pulse-dot": ("live? says who?", "Remove it unless it shows real, changing data."),
    "box-in-box": ("box in a box in a box", "Keep one box. Separate the rest with space or a line."),
    "emoji-icon": ("emoji as icon", "Remove it, or use one real icon set where an icon helps."),
    "eyebrow": ("says nothing new", "Delete the small label. The heading already says it."),
    "pill": ("looks like a button", "Plain text, or delete it."),
    "tiny-text": ("can't read this", "At least 12px, 14px or more for sentences."),
    "low-contrast": ("too faint", "Darken the text until it reaches the needed contrast."),
    "stock-phrase": ("every site says this", "Say what it does, with a noun from the product."),
    "fake-number": ("not a real order", "Remove the number unless the steps must happen in order."),
    "same-cards": ("same card, again", "Show the product once, large, or use a plain list."),
}


def browser(p):
    try: return p.chromium.launch(channel="chrome")
    except Exception:
        try: return p.chromium.launch()
        except Exception: sys.exit("No Chrome found. Install Google Chrome, or run: uv run --with playwright==1.56.0 playwright install chromium")


def look(target, folder, name):
    folder.mkdir(parents=True, exist_ok=True)
    url = target if "://" in target else pathlib.Path(target).resolve().as_uri()
    with sync_playwright() as p:
        b = browser(p); page = b.new_page(viewport={"width": WIDTH, "height": 900}, device_scale_factor=2, reduced_motion="reduce")
        r = page.goto(url, wait_until="load", timeout=45000)
        if r and r.status >= 400: sys.exit(f"The site answered {r.status}. Stopping: do not work around a refusal.")
        page.wait_for_timeout(1200)
        height = min(page.evaluate("document.documentElement.scrollHeight"), TALLEST)
        for y in range(0, height, 700): page.evaluate("y => scrollTo(0, y)", y); page.wait_for_timeout(120)
        page.evaluate("scrollTo(0, 0)"); page.wait_for_timeout(500)
        # reduced motion is on for the picture, so read "does it pulse" with motion allowed
        page.emulate_media(reduced_motion="no-preference"); found = page.evaluate((ENGINE / "measure.js").read_text())
        page.emulate_media(reduced_motion="reduce"); page.wait_for_timeout(200)
        height = min(found["page"]["height"], TALLEST)
        page.screenshot(path=folder / f"{name}.png", full_page=True, clip={"x": 0, "y": 0, "width": WIDTH, "height": height}); b.close()
    # one note per kind of fault; tiny or faint text is not marked twice when the same words already have a mark
    groups, near = {}, lambda p, q: abs(p[0] - q[0]) < 24 and abs(p[1] - q[1]) < 24
    faults = [m for m in found["marks"] if m["box"][1] < height]
    first = [m["box"] for m in faults if m["kind"] not in ("tiny-text", "low-contrast")]
    for m in sorted(faults, key=lambda m: m["kind"] == "tiny-text"):
        if m["kind"] in ("tiny-text", "low-contrast"):
            if any(near(m["box"], q) for q in first): continue
            first.append(m["box"])
        groups.setdefault(m["kind"], []).append(m)
    marks, worst = [], lambda m: float(re.search(r"[\d.]+", m["measured"])[0])
    for kind, ms in sorted(groups.items(), key=lambda g: (g[1][0]["box"][1], g[1][0]["box"][0])):
        note, fix = NOTES[kind]; top = min(ms, key=worst) if kind in ("tiny-text", "low-contrast") else ms[0]
        marks.append({"id": len(marks) + 1, "keep": True, "kind": kind, "note": note, "measured": top["measured"], "fix": fix, "count": len(ms), "style": ms[0]["style"],
                      "where": [{"keep": True, "el": m["el"], "text": m["text"], "measured": m["measured"], "box": m["box"]} for m in ms]})
    found["page"].update(height=height, url=target)
    (folder / f"{name}.json").write_text(json.dumps({"page": found["page"], "marks": marks}, indent=1, ensure_ascii=False))
    for m in marks:
        print(f'{m["id"]}. {m["kind"]} x{m["count"]}: {m["note"]}')
        for w in m["where"][:12]: print(f'     {w["measured"]:<34} {w["el"][:34]:<34} "{w["text"][:48]}"')
    print("page:", json.dumps(found["page"]))


def load(folder, name):
    d = json.loads((folder / f"{name}.json").read_text()); 
    for m in d["marks"]: m["boxes"] = [w["box"] for w in m["where"] if w["keep"]]; m["count"] = len(m["boxes"])
    d["marks"] = [m for m in d["marks"] if m["keep"] and m["count"]]
    d["total"] = sum(m["count"] for m in d["marks"]); return d


def html(folder, mode, data):
    js = (ENGINE / "pen.js").read_text() + (ENGINE / f"{mode}.js").read_text()
    f = folder / "work" / f"{mode}.html"; f.parent.mkdir(exist_ok=True)
    f.write_text(f"""<!doctype html><meta charset=utf-8><style>@font-face{{font-family:Hand;src:url({(ENGINE / 'fonts' / 'Caveat.ttf').as_uri()})}}
*{{margin:0;box-sizing:border-box}}body{{overflow:hidden}}</style><body><script>window.DATA={json.dumps(data).replace('</', '<' + chr(92) + '/')};{js}</script>""")
    return f.as_uri()


def draw(folder, name):
    d = load(folder, name); d["img"] = (folder / f"{name}.png").resolve().as_uri()
    with sync_playwright() as p:
        b = browser(p); page = b.new_page(viewport={"width": WIDTH + 300, "height": d["page"]["height"]}, device_scale_factor=1.5)
        page.goto(html(folder, "draw", d)); page.evaluate("ready"); page.screenshot(path=folder / f"{name}-marked.png"); b.close()
    print(folder / f"{name}-marked.png", d["total"], "marks")


def video(folder):
    d = {n: load(folder, n) for n in ("before", "after")}
    for n in d: d[n]["img"] = (folder / f"{n}.png").resolve().as_uri()
    v = folder / "video.json"; d["opt"] = json.loads(v.read_text()) if v.exists() else {}
    url = html(folder, "film", d); frames = folder / "work" / "frames"; frames.mkdir(exist_ok=True)
    for f in frames.glob("*.jpg"): f.unlink()
    jobs = min(5, max(2, (os.cpu_count() or 4) // 3))

    def run(k):
        with sync_playwright() as p:
            b = browser(p); page = b.new_page(viewport={"width": 1080, "height": 1350}); page.goto(url); length = page.evaluate("ready")
            for i in range(k, math.ceil(length * FPS), jobs): page.evaluate("t => show(t)", i / FPS); page.screenshot(path=frames / f"{i:05d}.jpg", type="jpeg", quality=95)
            b.close(); return length
    with ThreadPoolExecutor(jobs) as pool: length = list(pool.map(run, range(jobs)))[0]
    ff = ["ffmpeg", "-v", "error", "-y"]
    subprocess.run(ff + ["-framerate", str(FPS), "-i", frames / "%05d.jpg", "-c:v", "libx264", "-crf", "17", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", folder / "video.mp4"], check=True)
    subprocess.run(ff + ["-i", folder / "video.mp4", "-vf", f"fps={12 / length},scale=300:-1,tile=6x2", "-frames:v", "1", folder / "sheet.jpg"], check=True)
    print(folder / "video.mp4", f"{length:.1f}s")


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == "look": look(a[1], pathlib.Path(a[2]).resolve(), a[3] if len(a) > 3 else "before")
    elif len(a) >= 2 and a[0] == "draw": draw(pathlib.Path(a[1]).resolve(), a[2] if len(a) > 2 else "before")
    elif len(a) == 2 and a[0] == "video": video(pathlib.Path(a[1]).resolve())
    else: sys.exit(__doc__)
