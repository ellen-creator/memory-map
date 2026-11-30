"""
Crop each transparent landmark drawing to its ink, and save it as an icon.

Input:  assets/illustrations/small/*.png (transparent drawings)
Output: assets/icons/<shape>.png (cropped to the ink, so the image box is the drawing's box)

Run:  python3 tools/make_icons.py
"""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "assets", "illustrations", "small")
DST = os.path.join(HERE, "..", "assets", "icons")

FILES = {
    "stadium": "stadium.png",
    "runner": "runner.png",
    "cup": "cup.png",
    "fisher": "fisher_APPROVED.png",
    "museum": "museum.png",
    "jazz": "jazz.png",
    "farm": "farm_scene_v2.png",
}


def main():
    os.makedirs(DST, exist_ok=True)
    for name, fname in FILES.items():
        img = Image.open(os.path.join(SRC, fname)).convert("RGBA")
        box = img.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
        icon = img.crop(box)
        out = os.path.join(DST, name + ".png")
        icon.save(out, optimize=True)
        print(name, icon.size, os.path.getsize(out))


if __name__ == "__main__":
    main()
