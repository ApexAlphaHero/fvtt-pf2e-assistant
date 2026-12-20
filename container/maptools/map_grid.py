#!/usr/bin/env python3
"""Turn a gridded battle map (PDF page or image) into a square-by-square plan
that Dungeon Draw can rebuild.

Subcommands (all print one JSON object on stdout):

  analyze  --input FILE [--page N] --work DIR
      Extract the map image, detect the printed grid, classify every square as
      floor, solid, or half-and-half along a diagonal, and write a labelled
      overlay. Returns the text plan plus the squares it is unsure about.

  view     --work DIR [--cells A1:H8] [--plan FILE]
      Render a labelled close-up (or the whole map) for checking doors and
      unsure squares. With --plan, draws that plan's walls and doors on top.

  build    --work DIR --plan FILE [--cell 150]
      Convert a plan (text rows + door edges) into Dungeon Draw geometry:
      floor WKT and door segments, in pixels from the map's top-left corner,
      plus a preview image of the result.

Plan format (JSON):
  {"rows": ["#####", "#..◣#", ...],
   "doors": ["L12:E", ...], "secretDoors": [...], "walls": [...],
   "stairs": [{"area": "G13:H13", "run": "E"}, ...]}
Square symbols: "." floor, "#" solid; a triangle marks the SOLID half of a
square cut along a diagonal: ◤ solid top-left, ◥ top-right, ◣ bottom-left,
◢ bottom-right. Edges are "<square>:<N|E|S|W>", e.g. "L12:E" is the east edge
of square L12. Columns are lettered A..Z, AA..AZ, ...; rows are numbered from 1.
Stairs cover a block of squares; "run" is the direction you walk along them
(N, S, E or W), so the step lines are drawn across that direction.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

Image.MAX_IMAGE_PIXELS = 400_000_000

FLOOR, SOLID = ".", "#"
DIAG = {"◤": "NW", "◥": "NE", "◣": "SW", "◢": "SE"}  # value = solid corner
SYMBOLS = {FLOOR, SOLID, *DIAG}


# ---------------------------------------------------------------- helpers

def col_label(c):
    s = ""
    c += 1
    while c:
        c, r = divmod(c - 1, 26)
        s = chr(65 + r) + s
    return s


def parse_cell(ref):
    m = re.fullmatch(r"([A-Za-z]+)(\d+)", ref.strip())
    if not m:
        raise ValueError(f"bad square reference {ref!r}")
    c = 0
    for ch in m.group(1).upper():
        c = c * 26 + (ord(ch) - 64)
    return int(m.group(2)) - 1, c - 1  # row, col


def cell_ref(r, c):
    return f"{col_label(c)}{r + 1}"


def fail(msg):
    print(json.dumps({"ok": False, "error": msg}))
    sys.exit(1)


def font(size):
    try:
        return ImageFont.load_default(size)
    except TypeError:  # Pillow < 10.1
        for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
        return ImageFont.load_default()


# ---------------------------------------------------------------- extraction

def map_dpi(input_path, page):
    """Resolution of the largest image on a PDF page, as placed on the page.

    Rendering the page at that resolution keeps the map's full detail and the
    orientation the reader sees (an image may be stored rotated)."""
    txt = subprocess.run(["pdfimages", "-list", "-f", str(page), "-l", str(page), input_path],
                         capture_output=True, text=True).stdout
    best = None
    for line in txt.splitlines()[2:]:
        f = line.split()
        try:
            w, h, xppi, yppi = int(f[3]), int(f[4]), float(f[12]), float(f[13])
        except (IndexError, ValueError):
            continue
        if f[2] == "image" and w >= 1000 and h >= 1000 and (best is None or w * h > best[0]):
            best = (w * h, max(xppi, yppi))
    return best[1] if best else None


def extract(input_path, page, work, rotate=0):
    os.makedirs(work, exist_ok=True)
    out = os.path.join(work, "map.png")
    ext = os.path.splitext(input_path)[1].lower()
    info = {"source": input_path}
    if ext == ".pdf":
        pages = 1
        try:
            txt = subprocess.run(["pdfinfo", input_path], capture_output=True, text=True, check=True).stdout
            pages = int(re.search(r"Pages:\s+(\d+)", txt).group(1))
        except Exception:
            pass
        if page < 1 or page > pages:
            fail(f"page {page} is out of range (the PDF has {pages} pages)")
        info.update(pages=pages, page=page)
        dpi = map_dpi(input_path, page)
        dpi = int(round(min(max(dpi or 150, 72), 400)))
        base = os.path.join(work, "render")
        for f in glob.glob(base + "*"):
            os.remove(f)
        subprocess.run(["pdftoppm", "-r", str(dpi), "-f", str(page), "-l", str(page), "-png",
                        input_path, base], capture_output=True, check=True)
        rendered = sorted(glob.glob(base + "*.png"))
        if not rendered:
            fail("could not render the PDF page")
        img = Image.open(rendered[0]).convert("RGB")
        info["method"] = f"page rendered at {dpi} dpi (the map image's own resolution)"
        for f in rendered:
            os.remove(f)
    else:
        img = Image.open(input_path).convert("RGB")
        info["method"] = "image file"
    if rotate:
        if rotate not in (90, 180, 270):
            fail("rotate must be 90, 180 or 270 (degrees clockwise)")
        img = img.rotate(-rotate, expand=True)
        info["rotated"] = rotate
    img.save(out)
    return out, info


# ---------------------------------------------------------------- grid

def line_profile(gray, axis):
    """Mean strength of thin dark lines along x (axis=1) or y (axis=0)."""
    near = (np.roll(gray, 4, axis) + np.roll(gray, -4, axis)) / 2 - gray
    p = np.clip(near, 0, None).mean(0 if axis == 1 else 1)
    return p - p.mean()


def find_period(p, lo, hi):
    best = (-1e9, None, None)
    n = len(p)
    for per in np.arange(lo, hi, 0.1):
        k = int((n - 1) // per)
        if k < 3:
            continue
        for off in range(0, int(per)):
            idx = (off + np.arange(k) * per).astype(int)
            s = p[idx].mean()
            if s > best[0]:
                best = (s, float(per), off)
    return best


def detect_grid(gray, hint=None):
    lo, hi = (hint * 0.97, hint * 1.03) if hint else (40, 400)
    if not hint:
        # coarse search on a downscaled profile first, then refine
        sx = line_profile(gray, 1)
        coarse = find_period(sx[::2], lo / 2, hi / 2)
        per = coarse[1] * 2
        # A multiple of the true square size scores just as well (every 2nd or
        # 3rd line lines up too); prefer the smallest divisor that still scores.
        for div in (3, 2):
            sub = find_period(sx[::2], coarse[1] / div * 0.98, coarse[1] / div * 1.02)
            if sub[1] and per / div >= 40 and sub[0] >= coarse[0] * 0.6:
                per = sub[1] * 2
                break
        lo, hi = per * 0.98, per * 1.02
    bx = find_period(line_profile(gray, 1), lo, hi)
    by = find_period(line_profile(gray, 0), lo, hi)
    return {"periodX": round(bx[1], 2), "periodY": round(by[1], 2),
            "offsetX": int(bx[2]), "offsetY": int(by[2]), "scoreX": round(float(bx[0]), 2), "scoreY": round(float(by[0]), 2)}


# ---------------------------------------------------------------- classify

def otsu(values):
    v = np.sort(np.asarray(values, dtype=np.float64))
    best, t_best = -1, v.mean()
    for t in np.linspace(v.min(), v.max(), 256)[1:-1]:
        a, b = v[v <= t], v[v > t]
        if len(a) == 0 or len(b) == 0:
            continue
        s = len(a) * len(b) * (a.mean() - b.mean()) ** 2
        if s > best:
            best, t_best = s, t
    return float(t_best)


def split_levels(values):
    """Threshold between the dark (solid) and light (floor) groups.

    Otsu finds the two groups; the cut goes at the emptiest point of the
    histogram between their peaks, and only that valley counts as unsure."""
    v = np.asarray(values, dtype=np.float64)
    t0 = otsu(v)
    hist, edges = np.histogram(v, bins=64, range=(v.min(), v.max() + 1e-6))
    hist = np.convolve(hist, np.ones(3) / 3, mode="same")
    centers = (edges[:-1] + edges[1:]) / 2
    lo_peak = centers[np.argmax(np.where(centers <= t0, hist, -1))]
    hi_peak = centers[np.argmax(np.where(centers > t0, hist, -1))]
    between = (centers > lo_peak) & (centers < hi_peak)
    if not between.any():
        return t0, (t0 - 5, t0 + 5)
    t = float(centers[between][np.argmin(hist[between])])
    width = max(4.0, (hi_peak - lo_peak) * 0.06)
    return t, (t - width, t + width)


def triangle_masks(size):
    yy, xx = np.mgrid[0:size, 0:size]
    u, v = xx - (size - 1) / 2, yy - (size - 1) / 2
    inset = (np.abs(u) < size * 0.42) & (np.abs(v) < size * 0.42)  # skip grid lines
    return {"N": (v < -np.abs(u)) & inset, "E": (u > np.abs(v)) & inset,
            "S": (v > np.abs(u)) & inset, "W": (u < -np.abs(v)) & inset}


def classify(img_path, grid):
    rgb = Image.open(img_path).convert("RGB")
    gray = np.asarray(rgb.convert("L").filter(ImageFilter.GaussianBlur(4)), dtype=np.float32)
    H, W = gray.shape
    px, py, ox, oy = grid["periodX"], grid["periodY"], grid["offsetX"], grid["offsetY"]
    cols = int(round((W - ox) / px - 0.25))
    rows = int(round((H - oy) / py - 0.25))
    size = int(min(px, py))
    masks = triangle_masks(size)
    tri = np.zeros((rows, cols, 4))
    for r in range(rows):
        for c in range(cols):
            x0, y0 = int(round(ox + c * px)), int(round(oy + r * py))
            blk = gray[y0:y0 + size, x0:x0 + size]
            if blk.shape != (size, size):
                blk = np.pad(blk, ((0, size - blk.shape[0]), (0, size - blk.shape[1])), mode="edge")
            for i, k in enumerate("NESW"):
                tri[r, c, i] = np.median(blk[masks[k]])
    t, band = split_levels(tri.reshape(-1))
    flat = tri.reshape(-1)
    lo_med = float(np.median(flat[flat <= t])) if (flat <= t).any() else t / 2
    plan, unsure = [], []
    for r in range(rows):
        line = ""
        for c in range(cols):
            vals = tri[r, c]
            fl = vals > t
            n = int(fl.sum())
            N, E, S, Wd = fl
            if n == 4:
                sym = FLOOR
            elif n == 0:
                sym = SOLID
            elif n == 2 and N and E:
                sym = "◣"
            elif n == 2 and N and Wd:
                sym = "◢"
            elif n == 2 and S and E:
                sym = "◤"
            elif n == 2 and S and Wd:
                sym = "◥"
            else:
                sym = FLOOR if vals.mean() > t else SOLID
            reasons = []
            if n in (1, 3) or (n == 2 and sym in (FLOOR, SOLID)):
                reasons.append("mixed")
            if np.any((vals > band[0]) & (vals < band[1])):
                reasons.append("borderline brightness")
            if reasons:
                unsure.append({"square": cell_ref(r, c), "guess": sym, "why": " and ".join(reasons),
                               "brightness": {k: int(v) for k, v in zip("NESW", vals)}})
            line += sym
        plan.append(line)
    drop_unsupported_diagonals(plan, unsure)
    sharp = np.asarray(rgb.convert("L").filter(ImageFilter.GaussianBlur(2)), dtype=np.float32)
    ink = max(6.0, float(lo_med) * 0.45)
    rgb_a = np.asarray(rgb, dtype=np.float32)
    level = {}
    for r in range(rows):
        for c in range(cols):
            x0, y0 = int(round(ox + c * px)), int(round(oy + r * py))
            m = int(size * 0.2)
            blk = rgb_a[y0 + m:y0 + size - m, x0 + m:x0 + size - m].reshape(-1, 3)
            med = np.median(blk, axis=0) if len(blk) else np.zeros(3)
            level[(r, c)] = (float(np.median(tri[r, c])), med / max(1.0, float(med.sum())))
    walls, edge_notes = find_thin_walls(sharp, plan, px, py, ox, oy, ink, level)
    return {"cols": cols, "rows": rows, "threshold": round(float(t), 1), "walls": walls, "edgeNotes": edge_notes,
            "unsureBand": [round(float(band[0]), 1), round(float(band[1]), 1)], "plan": plan, "unsure": unsure}


# A diagonal is a real wall corner only if the two squares beside its solid
# half are not floor (◣: solid bottom-left, so the squares W and S of it).
# Pit and shadow corners inside open floor fail this and become floor.
SUPPORT = {"◤": ((0, -1), (-1, 0)), "◥": ((0, 1), (-1, 0)), "◣": ((0, -1), (1, 0)), "◢": ((0, 1), (1, 0))}


def find_thin_walls(sharp, plan, px, py, ox, oy, ink, level):
    """Thin walls drawn on the line between two floor squares.

    A drawn wall is an ink-dark line (much darker than the map's rock) right
    on the edge, so look for that core within a few pixels of the edge along
    each shared edge. Shadows beside pillars are dark but never ink-dark.
    Mostly inked = wall; inked at both ends with a gap = door or opening."""
    rows, cols = len(plan), len(plan[0]) if plan else 0
    band = max(8, int(min(px, py) * 0.11))
    walls, notes = [], []

    def judge(core, ref, a, b):
        dark = core < ink
        n = len(dark)
        if n == 0:
            return
        frac = dark.mean()
        q = max(1, n // 5)
        ends = dark[:q].mean() > 0.6 and dark[-q:].mean() > 0.6
        if ends and 0.25 <= frac < 0.75:
            notes.append(f"{ref}: wall with a gap - door or opening?")
            return
        if frac < 0.75:
            return
        # Same colour but much darker on one side = the same floor dropping
        # away (pit, ledge); its shaded rim is not a wall. Different colours
        # = two different rooms, so the ink line is a real wall.
        (la, ca), (lb, cb) = level[a], level[b]
        lo, hi = sorted((la, lb))
        if hi > 0 and lo / hi < 0.7 and np.abs(ca - cb).sum() * 100 < 6:
            notes.append(f"{ref}: level change (pit or ledge rim), not a wall")
        else:
            walls.append(ref)

    for r in range(rows):
        for c in range(cols):
            if plan[r][c] != FLOOR:
                continue
            y0, y1 = int(oy + r * py), int(oy + (r + 1) * py)
            x0, x1 = int(ox + c * px), int(ox + (c + 1) * px)
            if c + 1 < cols and plan[r][c + 1] == FLOOR:  # east edge
                strip = sharp[y0:y1, max(0, x1 - band):x1 + band]
                judge(strip.min(axis=1), f"{cell_ref(r, c)}:E", (r, c), (r, c + 1))
            if r + 1 < rows and plan[r + 1][c] == FLOOR:  # south edge
                strip = sharp[max(0, y1 - band):y1 + band, x0:x1]
                judge(strip.min(axis=0), f"{cell_ref(r, c)}:S", (r, c), (r + 1, c))
    return walls, notes


def drop_unsupported_diagonals(plan, unsure):
    rows, cols = len(plan), len(plan[0]) if plan else 0
    grid = [list(r) for r in plan]
    flagged = {u["square"]: u for u in unsure}
    for r in range(rows):
        for c in range(cols):
            sym = grid[r][c]
            if sym not in SUPPORT:
                continue
            ok = True
            for dr, dc in SUPPORT[sym]:
                rr, cc = r + dr, c + dc
                if 0 <= rr < rows and 0 <= cc < cols and plan[rr][cc] == FLOOR:
                    ok = False
            # ...and the open side (the opposite two neighbours) must reach floor
            open_side = [(-dr, -dc) for dr, dc in SUPPORT[sym]]
            if not any(0 <= r + dr < rows and 0 <= c + dc < cols and plan[r + dr][c + dc] != SOLID
                       for dr, dc in open_side):
                ok = False
            if not ok:
                grid[r][c] = FLOOR
                ref = cell_ref(r, c)
                entry = flagged.get(ref)
                note = f"diagonal {sym} is not a wall corner (floor behind it or no floor in front); set to floor"
                if entry:
                    entry["guess"], entry["why"] = FLOOR, f"{entry['why']} and {note}"
                else:
                    unsure.append({"square": ref, "guess": FLOOR, "why": note})
    plan[:] = ["".join(r) for r in grid]


def group_areas(cells, rows, cols, pad=1, max_side=8):
    """Group (r, c) cells into a few square ranges ("K10:P16") for close-ups."""
    cells = set(cells)
    areas = []
    while cells:
        stack = [cells.pop()]
        comp = []
        while stack:
            r, c = stack.pop()
            comp.append((r, c))
            for dr in (-2, -1, 0, 1, 2):
                for dc in (-2, -1, 0, 1, 2):
                    n = (r + dr, c + dc)
                    if n in cells:
                        cells.remove(n)
                        stack.append(n)
        r0 = max(0, min(r for r, _ in comp) - pad)
        r1 = min(rows - 1, max(r for r, _ in comp) + pad)
        c0 = max(0, min(c for _, c in comp) - pad)
        c1 = min(cols - 1, max(c for _, c in comp) + pad)
        # split big groups into close-up sized tiles
        for tr in range(r0, r1 + 1, max_side):
            for tc in range(c0, c1 + 1, max_side):
                inside = [x for x in comp if tr <= x[0] < tr + max_side and tc <= x[1] < tc + max_side]
                if inside:
                    areas.append((f"{cell_ref(tr, tc)}:{cell_ref(min(r1, tr + max_side - 1), min(c1, tc + max_side - 1))}",
                                  len(inside)))
    areas.sort(key=lambda a: -a[1])
    return areas


def summarize(res):
    """Ready-to-build plan plus a short review list (written for a small model)."""
    rows, cols = res["rows"], res["cols"]
    doors = [n.split(": ")[0] for n in res["edgeNotes"] if "door" in n]
    pit_cells = []
    for n in res["edgeNotes"]:
        if "level change" in n:
            sq = n.split(":")[0]
            pit_cells.append(parse_cell(sq))
    unsure_cells = [parse_cell(u["square"]) for u in res["unsure"]]
    review = [{"area": a, "unsureSquares": k} for a, k in group_areas(unsure_cells, rows, cols)]
    pits = [a for a, _ in group_areas(pit_cells, rows, cols, pad=1, max_side=12)]
    return {
        "proposedPlan": {"rows": res["plan"], "walls": res["walls"], "doors": doors, "secretDoors": [], "stairs": []},
        "review": review,
        "doorsToCheck": doors,
        "pitsOrLedges": pits,
    }


# ---------------------------------------------------------------- drawing

def label_grid(d, cols, rows, s, x0=0, y0=0, c0=0, r0=0, fsize=14):
    f = font(fsize)
    for c in range(cols):
        d.text((x0 + c * s + s / 2 - fsize * 0.35 * len(col_label(c0 + c)), y0 + 2),
               col_label(c0 + c), fill=(0, 255, 255, 255), font=f, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    for r in range(rows):
        d.text((x0 + 3, y0 + r * s + s / 2 - fsize / 2), str(r0 + r + 1), fill=(0, 255, 255, 255),
               font=f, stroke_width=2, stroke_fill=(0, 0, 0, 255))


def solid_polys(sym, x, y, s):
    if sym == SOLID:
        return [[(x, y), (x + s, y), (x + s, y + s), (x, y + s)]]
    corner = DIAG.get(sym)
    if not corner:
        return []
    pts = {"NW": (x, y), "NE": (x + s, y), "SE": (x + s, y + s), "SW": (x, y + s)}
    order = ["NW", "NE", "SE", "SW"]
    i = order.index(corner)
    return [[pts[order[i - 1]], pts[corner], pts[order[(i + 1) % 4]]]]


def edge_segment(ref, cell=1.0):
    sq, _, side = ref.partition(":")
    side = side.strip().upper()
    if side not in ("N", "E", "S", "W"):
        raise ValueError(f"bad edge {ref!r}: use <square>:<N|E|S|W>, e.g. L12:E")
    r, c = parse_cell(sq)
    x, y = c * cell, r * cell
    return {"N": (x, y, x + cell, y), "S": (x, y + cell, x + cell, y + cell),
            "W": (x, y, x, y + cell), "E": (x + cell, y, x + cell, y + cell)}[side], (r, c)


def stair_box(st, cell=1.0):
    """Stairs entry -> Dungeon Draw corners: first step (x1,y1)-(x2,y2), last step (x3,y3)-(x4,y4)."""
    if not isinstance(st, dict) or "area" not in st:
        raise ValueError('each stairs entry needs "area", e.g. {"area": "G13:H13", "run": "E"}')
    run = str(st.get("run", "")).upper()
    if run not in ("N", "S", "E", "W"):
        raise ValueError(f"stairs {st.get('area')}: run must be N, S, E or W")
    a, _, b = str(st["area"]).partition(":")
    ra, ca = parse_cell(a)
    rb, cb = parse_cell(b or a)
    r0, r1 = sorted((ra, rb))
    c0, c1 = sorted((ca, cb))
    X0, Y0, X1, Y1 = c0 * cell, r0 * cell, (c1 + 1) * cell, (r1 + 1) * cell
    if run in ("E", "W"):   # step lines run north-south
        first, last = ((X0, Y0, X0, Y1), (X1, Y0, X1, Y1))
    else:                   # step lines run east-west
        first, last = ((X0, Y0, X1, Y0), (X0, Y1, X1, Y1))
    if run in ("W", "N"):
        first, last = last, first
    return {"x1": first[0], "y1": first[1], "x2": first[2], "y2": first[3],
            "x3": last[0], "y3": last[1], "x4": last[2], "y4": last[3]}, (r0, c0, r1, c1)


def render(work, plan=None, cells=None, unsure=None, out_name="view.jpg", max_w=1500):
    meta = json.load(open(os.path.join(work, "grid.json")))
    g = meta["grid"]
    img = Image.open(os.path.join(work, "map.png")).convert("RGB")
    px, py, ox, oy = g["periodX"], g["periodY"], g["offsetX"], g["offsetY"]
    cols, rows = meta["cols"], meta["rows"]
    r0, c0, r1, c1 = 0, 0, rows - 1, cols - 1
    if cells:
        a, _, b = cells.partition(":")
        ra, ca = parse_cell(a)
        rb, cb = parse_cell(b or a)
        r0, r1 = sorted((max(0, ra), min(rows - 1, rb)))
        c0, c1 = sorted((max(0, ca), min(cols - 1, cb)))
    box = (int(ox + c0 * px), int(oy + r0 * py), int(ox + (c1 + 1) * px), int(oy + (r1 + 1) * py))
    crop = img.crop(box)
    scale = min(1.0, max_w / crop.width, max_w / crop.height)
    crop = crop.resize((max(1, int(crop.width * scale)), max(1, int(crop.height * scale))))
    s = px * scale
    ov = Image.new("RGBA", crop.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    nr, nc = r1 - r0 + 1, c1 - c0 + 1
    rows_plan = (plan or {}).get("rows") or meta["plan"]
    for r in range(nr):
        for c in range(nc):
            x, y = c * s, r * s
            row = rows_plan[r0 + r] if r0 + r < len(rows_plan) else ""
            sym = row[c0 + c] if c0 + c < len(row) else SOLID
            for poly in solid_polys(sym, x, y, s):
                d.polygon(poly, fill=(255, 0, 0, 95))
            d.rectangle([x, y, x + s, y + s], outline=(0, 255, 255, 80))
    for u in unsure or []:
        r, c = parse_cell(u["square"])
        if r0 <= r <= r1 and c0 <= c <= c1:
            x, y = (c - c0) * s, (r - r0) * s
            d.rectangle([x + 2, y + 2, x + s - 2, y + s - 2], outline=(255, 170, 0, 255), width=3)
    colors = {"doors": (0, 140, 255, 255), "secretDoors": (255, 0, 255, 255), "walls": (255, 255, 0, 255)}
    for key, col in colors.items():
        for ref in (plan or {}).get(key, []):
            (x0, y0, x1, y1), _ = edge_segment(ref, 1.0)
            d.line([((x0 - c0) * s, (y0 - r0) * s), ((x1 - c0) * s, (y1 - r0) * s)], fill=col,
                   width=max(3, int(s / 10)))
    for st in (plan or {}).get("stairs", []):
        q, _ = stair_box(st, 1.0)
        n = max(2, int(round(max(abs(q["x3"] - q["x1"]), abs(q["y3"] - q["y1"])) * 3)) + 1)
        for i in range(n):
            t = i / (n - 1)
            ax, ay = q["x1"] + (q["x3"] - q["x1"]) * t, q["y1"] + (q["y3"] - q["y1"]) * t
            bx, by = q["x2"] + (q["x4"] - q["x2"]) * t, q["y2"] + (q["y4"] - q["y2"]) * t
            d.line([((ax - c0) * s, (ay - r0) * s), ((bx - c0) * s, (by - r0) * s)], fill=(0, 220, 0, 255),
                   width=max(2, int(s / 20)))
    label_grid(d, nc, nr, s, c0=c0, r0=r0, fsize=max(12, min(22, int(s / 3))))
    out = os.path.join(work, out_name)
    Image.alpha_composite(crop.convert("RGBA"), ov).convert("RGB").save(out, quality=85)
    return out, {"from": cell_ref(r0, c0), "to": cell_ref(r1, c1), "pixelsPerSquare": round(s, 1)}


# ---------------------------------------------------------------- build

def validate_plan(plan, cols, rows):
    lines = plan.get("rows")
    if not isinstance(lines, list) or not lines:
        fail("plan.rows must be a non-empty list of strings")
    problems = []
    if len(lines) != rows:
        problems.append(f"plan has {len(lines)} rows, the map has {rows}")
    for i, line in enumerate(lines):
        if len(line) != cols:
            problems.append(f"row {i + 1} has {len(line)} squares, the map has {cols}")
        bad = set(line) - SYMBOLS
        if bad:
            problems.append(f"row {i + 1} has unknown symbols {''.join(sorted(bad))}")
    if problems:
        fail("; ".join(problems[:10]))
    for key in ("doors", "secretDoors", "walls"):
        for ref in plan.get(key, []):
            try:
                _, (r, c) = edge_segment(ref)
            except ValueError as e:
                fail(str(e))
            if not (0 <= r < rows and 0 <= c < cols):
                fail(f"{key}: {ref} is outside the map")
    for st in plan.get("stairs", []):
        try:
            _, (r0, c0, r1, c1) = stair_box(st)
        except ValueError as e:
            fail(str(e))
        if not (0 <= r0 and r1 < rows and 0 <= c0 and c1 < cols):
            fail(f"stairs {st['area']} is outside the map")


def build(work, plan, cell):
    from shapely.geometry import Polygon
    from shapely.ops import unary_union

    meta = json.load(open(os.path.join(work, "grid.json")))
    cols, rows = meta["cols"], meta["rows"]
    validate_plan(plan, cols, rows)
    polys = []
    for r, line in enumerate(plan["rows"]):
        for c, sym in enumerate(line):
            x, y = c * cell, r * cell
            if sym == FLOOR:
                polys.append(Polygon([(x, y), (x + cell, y), (x + cell, y + cell), (x, y + cell)]))
            elif sym in DIAG:
                # floor half = the three corners other than the solid one
                pts = {"NW": (x, y), "NE": (x + cell, y), "SE": (x + cell, y + cell), "SW": (x, y + cell)}
                polys.append(Polygon([pts[k] for k in ("NW", "NE", "SE", "SW") if k != DIAG[sym]]))
    floor = unary_union(polys).simplify(0)
    segs = {}
    for key in ("doors", "secretDoors", "walls"):
        segs[key] = [list(map(int, edge_segment(ref, cell)[0])) for ref in plan.get(key, [])]
    preview, view = render(work, plan=plan, out_name="preview.jpg")
    return {
        "ok": True,
        "cols": cols, "rows": rows, "cellSize": cell,
        "width": cols * cell, "height": rows * cell,
        "wkt": floor.wkt if not floor.is_empty else None,
        "floorArea": round(floor.area / (cell * cell), 1),
        "doors": segs["doors"], "secretDoors": segs["secretDoors"], "interiorWalls": segs["walls"],
        "stairs": [{k: int(v) for k, v in stair_box(st, cell)[0].items()} for st in plan.get("stairs", [])],
        "preview": preview,
    }


# ---------------------------------------------------------------- generate

GEN_PX = 50  # pixels per square in a generated map's background


def generate(work, spec):
    """Lay out rooms and hallways on an empty grid and save it like an analysed map."""
    import random

    rng = random.Random(spec.get("seed"))
    seed = spec.get("seed")
    if seed is None:
        seed = random.randrange(1, 10**6)
        rng = random.Random(seed)
    width = 2 if spec.get("corridorWidth") == 2 else 1
    want_doors = spec.get("doors", True)
    rooms_in = spec.get("rooms", 5)

    rooms = []  # (r0, c0, h, w)
    if isinstance(rooms_in, list):
        for i, rm in enumerate(rooms_in):
            try:
                r0, c0 = parse_cell(rm["at"])
                h, w = int(rm["height"]), int(rm["width"])
            except (KeyError, ValueError, TypeError):
                fail(f"rooms[{i}] needs at (a square like C3), width and height")
            if h < 1 or w < 1:
                fail(f"rooms[{i}] must be at least 1x1")
            rooms.append((r0, c0, h, w))
        cols = int(spec.get("cols") or max(c0 + w for r0, c0, h, w in rooms) + 1)
        rows = int(spec.get("rows") or max(r0 + h for r0, c0, h, w in rooms) + 1)
        for i, (r0, c0, h, w) in enumerate(rooms):
            if r0 < 0 or c0 < 0 or r0 + h > rows or c0 + w > cols:
                fail(f"rooms[{i}] does not fit on a {cols}x{rows} map")
    else:
        n = int(rooms_in)
        if not 1 <= n <= 30:
            fail("rooms must be 1-30, or a list of rooms")
        lo, hi = int(spec.get("minRoom", 4)), int(spec.get("maxRoom", 8))
        lo, hi = max(2, min(lo, hi)), max(2, max(lo, hi))
        total = n * (hi + 3) ** 2 * 1.1
        rows = int(spec.get("rows") or max(12, round((total / 1.3) ** 0.5)))
        cols = int(spec.get("cols") or max(16, round(rows * 1.3)))
        for _ in range(4):
            rooms = []
            for _ in range(n * 200):
                if len(rooms) == n:
                    break
                h, w = rng.randint(lo, hi), rng.randint(lo, hi)
                if h + 2 > rows or w + 2 > cols:
                    continue
                r0, c0 = rng.randint(1, rows - h - 1), rng.randint(1, cols - w - 1)
                if all(r0 + h + 2 <= a or a + ah + 2 <= r0 or c0 + w + 2 <= b or b + bw + 2 <= c0
                       for a, b, ah, bw in rooms):
                    rooms.append((r0, c0, h, w))
            if len(rooms) == n or spec.get("rows") or spec.get("cols"):
                break
            rows, cols = rows + 4, cols + 5
        if len(rooms) < n:
            fail(f"only {len(rooms)} of {n} rooms fit on a {cols}x{rows} map; make it bigger or the rooms smaller")
    if not (4 <= cols <= 200 and 4 <= rows <= 200):
        fail("the map must be 4-200 squares each way")

    room_of = [[0] * cols for _ in range(rows)]  # 0 = not a room, else room number
    for i, (r0, c0, h, w) in enumerate(rooms, 1):
        for r in range(r0, r0 + h):
            for c in range(c0, c0 + w):
                room_of[r][c] = room_of[r][c] or i
    floor = [[room_of[r][c] > 0 for c in range(cols)] for r in range(rows)]
    centre = [(r0 + h // 2, c0 + w // 2) for r0, c0, h, w in rooms]

    # Which rooms to link: the GM's list, else a spanning tree plus a few loops.
    links = []
    if spec.get("connections"):
        for pair in spec["connections"]:
            a, b = int(pair[0]), int(pair[1])
            if not (1 <= a <= len(rooms) and 1 <= b <= len(rooms)) or a == b:
                fail(f"bad connection {pair}: use room numbers 1-{len(rooms)}")
            links.append((a - 1, b - 1))
    elif len(rooms) > 1:
        dist = lambda a, b: abs(centre[a][0] - centre[b][0]) + abs(centre[a][1] - centre[b][1])
        inside, rest = {0}, set(range(1, len(rooms)))
        while rest:
            a, b = min(((a, b) for a in inside for b in rest), key=lambda e: dist(*e))
            links.append((a, b))
            inside.add(b)
            rest.discard(b)
        extra = int(spec.get("loops", 1 if len(rooms) >= 4 else 0))
        spare = sorted(((a, b) for a in range(len(rooms)) for b in range(a + 1, len(rooms))
                        if (a, b) not in links and (b, a) not in links), key=lambda e: dist(*e))
        links += spare[:max(0, extra)]

    openings = set()  # frozenset({(r, c), (r2, c2)}) edges where a hallway meets a room
    corridor = set()
    for a, b in links:
        (ra, ca), (rb, cb) = centre[a], centre[b]
        path = []
        if rng.random() < 0.5:
            path += [(ra, c) for c in range(ca, cb, 1 if cb > ca else -1)]
            path += [(r, cb) for r in range(ra, rb, 1 if rb > ra else -1)]
        else:
            path += [(r, ca) for r in range(ra, rb, 1 if rb > ra else -1)]
            path += [(rb, c) for c in range(ca, cb, 1 if cb > ca else -1)]
        path.append((rb, cb))
        for k, (r, c) in enumerate(path):
            # a 2-wide hallway also takes the square to the right of / below its direction
            nxt = path[k + 1] if k + 1 < len(path) else path[k - 1] if k else (r, c)
            horizontal = nxt[0] == r
            cells = [(r, c)] + ([(r + 1, c) if horizontal else (r, c + 1)] if width == 2 else [])
            for (y, x) in cells:
                if 0 <= y < rows and 0 <= x < cols and not room_of[y][x]:
                    floor[y][x] = True
                    corridor.add((y, x))
        for k in range(len(path) - 1):
            (r1, c1), (r2, c2) = path[k], path[k + 1]
            horizontal = r1 == r2
            for off in range(width):
                p = (r1 + off, c1) if horizontal else (r1, c1 + off)
                q = (r2 + off, c2) if horizontal else (r2, c2 + off)
                if not all(0 <= y < rows and 0 <= x < cols for y, x in (p, q)):
                    continue
                if bool(room_of[p[0]][p[1]]) != bool(room_of[q[0]][q[1]]):
                    openings.add(frozenset((p, q)))

    def edge(p, q):
        (r1, c1), (r2, c2) = sorted((p, q))
        return f"{cell_ref(r1, c1)}:{'E' if r1 == r2 else 'S'}"

    doors = sorted(edge(*tuple(e)) for e in openings) if want_doors else []
    # Thin walls where a hallway runs alongside a room without an opening.
    walls = set()
    for (r, c) in corridor:
        for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            y, x = r + dr, c + dc
            if 0 <= y < rows and 0 <= x < cols and room_of[y][x] and frozenset(((r, c), (y, x))) not in openings:
                walls.add(edge((r, c), (y, x)))

    plan = {"rows": ["".join(FLOOR if floor[r][c] else SOLID for c in range(cols)) for r in range(rows)],
            "doors": doors, "secretDoors": [], "walls": sorted(walls), "stairs": []}

    # Plain grid-paper background, so view and build work as for an imported map.
    img = Image.new("RGB", (cols * GEN_PX, rows * GEN_PX), (238, 234, 222))
    d = ImageDraw.Draw(img)
    for c in range(cols + 1):
        d.line([(c * GEN_PX, 0), (c * GEN_PX, rows * GEN_PX)], fill=(190, 185, 170))
    for r in range(rows + 1):
        d.line([(0, r * GEN_PX), (cols * GEN_PX, r * GEN_PX)], fill=(190, 185, 170))
    img.save(os.path.join(work, "map.png"))
    room_list = [{"room": i, "squares": f"{cell_ref(r0, c0)}:{cell_ref(r0 + h - 1, c0 + w - 1)}",
                  "size": f"{w}x{h}"} for i, (r0, c0, h, w) in enumerate(rooms, 1)]
    meta = {"generated": True, "seed": seed, "cols": cols, "rows": rows,
            "grid": {"periodX": GEN_PX, "periodY": GEN_PX, "offsetX": 0, "offsetY": 0},
            "plan": plan["rows"], "proposedPlan": plan, "unsure": [], "rooms": room_list,
            "links": [[a + 1, b + 1] for a, b in links]}
    json.dump(meta, open(os.path.join(work, "grid.json"), "w"), ensure_ascii=False)
    preview, _ = render(work, plan=plan, out_name="overlay.jpg")
    return {"ok": True, "seed": seed, "cols": cols, "rows": rows, "rooms": room_list,
            "links": meta["links"], "proposedPlan": plan, "overlay": preview}


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("analyze")
    a.add_argument("--input", required=True)
    a.add_argument("--page", type=int, default=1)
    a.add_argument("--work", required=True)
    a.add_argument("--grid", type=float, help="known square size in image pixels")
    a.add_argument("--rotate", type=int, default=0, help="turn the map 90, 180 or 270 degrees clockwise")
    v = sub.add_parser("view")
    v.add_argument("--work", required=True)
    v.add_argument("--cells")
    v.add_argument("--plan")
    b = sub.add_parser("build")
    b.add_argument("--work", required=True)
    b.add_argument("--plan", required=True)
    b.add_argument("--cell", type=int, default=150)
    g = sub.add_parser("generate")
    g.add_argument("--work", required=True)
    g.add_argument("--spec", required=True, help="JSON file: rooms, cols, rows, corridorWidth, doors, loops, connections, seed")
    args = ap.parse_args()

    if args.cmd == "analyze":
        if not os.path.isfile(args.input):
            fail(f"no such file: {args.input}")
        img_path, info = extract(args.input, args.page, args.work, args.rotate)
        gray = np.asarray(Image.open(img_path).convert("L"), dtype=np.float32)
        grid = detect_grid(gray, args.grid)
        res = classify(img_path, grid)
        meta = {**info, "imageSize": [gray.shape[1], gray.shape[0]], "grid": grid, **res, **summarize(res)}
        json.dump(meta, open(os.path.join(args.work, "grid.json"), "w"), ensure_ascii=False)
        overlay, _ = render(args.work, plan=meta["proposedPlan"], unsure=res["unsure"], out_name="overlay.jpg")
        meta["overlay"] = overlay
        meta["ok"] = True
        print(json.dumps(meta, ensure_ascii=False))
    elif args.cmd == "view":
        plan = json.load(open(args.plan)) if args.plan else None
        meta = json.load(open(os.path.join(args.work, "grid.json")))
        name = "view-" + re.sub(r"[^A-Za-z0-9]", "_", args.cells or "all") + ".jpg"
        out, region = render(args.work, plan=plan, cells=args.cells, unsure=meta.get("unsure"), out_name=name)
        print(json.dumps({"ok": True, "image": out, **region}))
    elif args.cmd == "build":
        plan = json.load(open(args.plan))
        print(json.dumps(build(args.work, plan, args.cell), ensure_ascii=False))
    elif args.cmd == "generate":
        print(json.dumps(generate(args.work, json.load(open(args.spec))), ensure_ascii=False))


if __name__ == "__main__":
    main()
