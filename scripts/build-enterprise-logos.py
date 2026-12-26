"""Draw the MOCK account logos (assets/logos/<id>.png): enterprises, then
communities (2026-12-19, «Businesses, organization and community's should
also have their profiles»).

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

# MOCK accounts: id, monogram, background, mark colour, mark over the letters.
LOGOS = [
    ("en1", "LG", (31, 77, 58), (246, 239, 224), "arch"),  # Løkka-gruppen AS
    ("cm1", "GN", (118, 52, 38), (250, 236, 214), "roofs"),  # Grünerløkka Nabolag
    ("cm2", "NO", (35, 58, 104), (232, 240, 250), "dots"),  # Nye i Oslo
]

SIZE = 256
SCALE = 4  # draw large, then shrink for smooth edges


def draw(mono: str, bg: tuple, fg: tuple, mark: str) -> Image.Image:
    n = SIZE * SCALE
    img = Image.new("RGB", (n, n), bg)
    d = ImageDraw.Draw(img)
    w = int(n * 0.035)
    if mark == "arch":
        # An arch over the letters (a bridge over the river).
        box = (n * 0.24, n * 0.27, n * 0.76, n * 0.75)
        d.arc(box, start=205, end=335, fill=fg, width=w)
    elif mark == "roofs":
        # Three roofs over the letters (a neighbourhood).
        for i in range(3):
            x0 = n * (0.32 + i * 0.12)
            d.line(
                [(x0, n * 0.42), (x0 + n * 0.06, n * 0.34), (x0 + n * 0.12, n * 0.42)],
                fill=fg,
                width=w,
                joint="curve",
            )
    elif mark == "dots":
        # Three people as dots over the letters (getting to know folk).
        r = n * 0.035
        for i in range(3):
            cx = n * (0.38 + i * 0.12)
            cy = n * 0.36
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fg)
    font = ImageFont.truetype(str(FONT), int(n * 0.30))
    l, t, r, b = d.textbbox((0, 0), mono, font=font)
    x = (n - (r - l)) / 2 - l
    y = n * 0.60 - (b - t) / 2 - t
    d.text((x, y), mono, font=font, fill=fg)
    return img.resize((SIZE, SIZE), Image.LANCZOS)


for key, mono, bg, fg, mark in LOGOS:
    out = ROOT / "assets/logos" / f"{key}.png"
    draw(mono, bg, fg, mark).save(out, optimize=True)
    print(out.relative_to(ROOT))
