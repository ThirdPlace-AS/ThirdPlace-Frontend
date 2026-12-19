"""Draw the MOCK enterprise logos (assets/logos/<id>.png).

2026-12-19, «Give enterprises a logo for their story circle»: an
enterprise's circle showed its first location's photo. Each MOCK
enterprise gets a plain monogram mark instead, drawn here so it can be
redrawn from source: a 256 px square, its content inside the middle
circle (story rings and avatars crop to a circle). Run:
  python scripts/build-enterprise-logos.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf"

# MOCK enterprises: id, monogram, background, mark colour.
LOGOS = [
    ("en1", "LG", (31, 77, 58), (246, 239, 224)),  # Løkka-gruppen AS
]

SIZE = 256
SCALE = 4  # draw large, then shrink for smooth edges


def draw(mono: str, bg: tuple, fg: tuple) -> Image.Image:
    n = SIZE * SCALE
    img = Image.new("RGB", (n, n), bg)
    d = ImageDraw.Draw(img)
    # An arch over the letters (a bridge over the river).
    w = int(n * 0.035)
    box = (n * 0.24, n * 0.27, n * 0.76, n * 0.75)
    d.arc(box, start=205, end=335, fill=fg, width=w)
    font = ImageFont.truetype(str(FONT), int(n * 0.30))
    l, t, r, b = d.textbbox((0, 0), mono, font=font)
    x = (n - (r - l)) / 2 - l
    y = n * 0.60 - (b - t) / 2 - t
    d.text((x, y), mono, font=font, fill=fg)
    return img.resize((SIZE, SIZE), Image.LANCZOS)


for key, mono, bg, fg in LOGOS:
    out = ROOT / "assets/logos" / f"{key}.png"
    draw(mono, bg, fg).save(out, optimize=True)
    print(out.relative_to(ROOT))
