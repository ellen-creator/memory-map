"""
Cut each landmark drawing out of the map itself.

The "art" maps have the landmark drawings. The "background" maps are the same maps without them.
So the pixels that differ between the two are the landmark drawings.

For each place:
1. Take the difference mask inside a window around the landmark's center.
2. Keep the connected blob that starts nearest the center (the drawing).
3. Crop to that blob and save it as a transparent PNG (assets/icons/<shape>.png).
4. Record its position and size on the 1400 x 900 map in icons.js.

Run:  python3 tools/make_landmark_icons.py
"""
import json
import os
from collections import deque

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MAPS = os.path.join(HERE, "..", "assets", "maps")
ICONS = os.path.join(HERE, "..", "assets", "icons")

CITY_FILES = {
    "Ann Arbor": ("ann-arbor-art.png", "ann-arbor-background.png"),
    "Detroit": ("detroit-art.png", "detroit-background.png"),
    "Dexter": ("dexter-art.png", "dexter-background.png"),
}

# Same centers as script.js (landmark art centers from labels-and-positions.md), and a search radius.
PLACES = [
    ("runner", "Ann Arbor", 551, 344, 95),
    ("stadium", "Ann Arbor", 566, 526, 95),
    ("cup", "Ann Arbor", 628, 584, 55),
    ("fisher", "Detroit", 953, 265, 90),
    ("museum", "Detroit", 1009, 392, 95),
    ("jazz", "Detroit", 1104, 591, 115),
    ("farm", "Dexter", 817, 439, 125),
]

DIFF_THRESHOLD = 12   # how different a pixel must be to count as drawing

# Places whose drawing is made of separate pieces: take every drawing pixel in the window.
# Use this only when no other landmark is inside the window.
WHOLE_WINDOW = {"farm"}

# Stray marks to cut from a drawing's top-left corner: {shape: (width, height)} in pixels.
# "cup" has a small marker and stick (from the map) attached to the cafe's roof.
CUT_STRAY = {"cup": (24, 12)}


def blob_from(mask, seed):
    """Flood fill (8 neighbours) from the seed pixel, returns a boolean mask of the blob."""
    h, w = mask.shape
    out = np.zeros_like(mask, dtype=bool)
    q = deque([seed])
    out[seed] = True
    while q:
        y, x = q.popleft()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not out[ny, nx]:
                    out[ny, nx] = True
                    q.append((ny, nx))
    return out


def main():
    os.makedirs(ICONS, exist_ok=True)
    result = {}
    cache = {}
    for shape, city, cx, cy, r in PLACES:
        art_f, bg_f = CITY_FILES[city]
        if city not in cache:
            art = np.array(Image.open(os.path.join(MAPS, art_f)).convert("RGB")).astype(int)
            bg = np.array(Image.open(os.path.join(MAPS, bg_f)).convert("RGB")).astype(int)
            diff = np.abs(art - bg).max(axis=2) > DIFF_THRESHOLD
            cache[city] = (art, diff)
        art, diff = cache[city]

        # Window around the landmark.
        pad = int(r * 1.4)
        x0, x1 = max(cx - pad, 0), min(cx + pad, art.shape[1])
        y0, y1 = max(cy - pad, 0), min(cy + pad, art.shape[0])
        window = diff[y0:y1, x0:x1]
        if not window.any():
            print("no drawing found for", shape)
            continue

        # Seed = the drawing pixel closest to the center.
        ys, xs = np.nonzero(window)
        d2 = (xs + x0 - cx) ** 2 + (ys + y0 - cy) ** 2
        i = int(np.argmin(d2))
        if shape in WHOLE_WINDOW:
            blob = window.copy()
        else:
            blob = blob_from(window, (int(ys[i]), int(xs[i])))

        by, bx = np.nonzero(blob)
        top, bottom, left, right = by.min(), by.max(), bx.min(), bx.max()
        crop_rgb = art[y0:y1, x0:x1][top:bottom + 1, left:right + 1].astype(np.uint8)
        crop_a = (blob[top:bottom + 1, left:right + 1] * 255).astype(np.uint8)

        if shape in CUT_STRAY:
            # Cut the stray marker and stick at the drawing's top-left (they belong to the map, not the cafe).
            # Then re-measure the box, and move the top-left corner to match.
            cut_w, cut_h = CUT_STRAY[shape]
            crop_a[:cut_h, :cut_w] = 0
            ky, kx = np.nonzero(crop_a > 40)
            ct, cl, cb, cr = ky.min(), kx.min(), ky.max(), kx.max()
            crop_a = crop_a[ct:cb + 1, cl:cr + 1]
            crop_rgb = crop_rgb[ct:cb + 1, cl:cr + 1]
            top, left = top + ct, left + cl
            bottom, right = top + (cb - ct), left + (cr - cl)
        icon = np.dstack([crop_rgb, crop_a])
        Image.fromarray(icon, "RGBA").save(os.path.join(ICONS, shape + ".png"), optimize=True)

        w, h = int(right - left + 1), int(bottom - top + 1)
        # Map position of the icon's center.
        mx = x0 + left + w / 2
        my = y0 + top + h / 2
        result[shape] = {"cx": round(float(mx), 1), "cy": round(float(my), 1), "w": w, "h": h}
        print(shape, city, "size", w, "x", h, "center", round(mx), round(my))

    js = os.path.join(HERE, "..", "icons.js")
    with open(js, "w") as f:
        f.write("// Made by tools/make_landmark_icons.py. Do not edit by hand.\n")
        f.write("// Each icon's center and size on the 1400 x 900 city map.\n")
        f.write("const ICONS = " + json.dumps(result, indent=1) + ";\n")
    print("wrote", js)


if __name__ == "__main__":
    main()
