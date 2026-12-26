"""LinkedIn banner (1128 x 191) and logo (400 x 400) for ThirdPlace.

Draws from the app logo's own geometry (src/components/logoGeometry.ts,
slice 0650) and Inter from node_modules (text as outlines, so the SVGs need
no font). Renders PNGs with Playwright's headless Chromium.

    python docs/brand/linkedin/build.py

Needs Python 3 with fontTools and the repo's node_modules.
"""
import glob
import os
import re
import subprocess

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEOM = open(os.path.join(ROOT, "src", "components", "logoGeometry.ts"), encoding="utf8").read()


def ts_str(name):
    m = re.search(name + r'\s*=\s*"([^"]+)"', GEOM, re.S)
    return m.group(1)


def ts_dot(name):
    m = re.search(name + r"\s*=\s*\{\s*cx:\s*([-\d.]+),\s*cy:\s*([-\d.]+),\s*r:\s*([-\d.]+)", GEOM)
    return tuple(float(v) for v in m.groups())


ARCH, PANEL, WORD = ts_str("ARCH_D"), ts_str("PANEL_D"), ts_str("WORD_D")
MDOT, WDOT = ts_dot("MARK_DOT"), ts_dot("WORD_DOT")
LOCKUP_W, MARK_H, GAP, MARK_W = 536.8, 108, 22, 96

WHITE = "#FFFFFF"
G1, G2, G3 = "#E61E4D", "#E31C5F", "#D70466"

GRAD_DEFS = (
    f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
    f'<stop offset="0" stop-color="{G1}"/><stop offset="0.5" stop-color="{G2}"/>'
    f'<stop offset="1" stop-color="{G3}"/></linearGradient>'
)


def mark(tx, ty, s, fg=WHITE):
    """The arch in one colour: arch and dot in `fg`, the inside wall `fg` at 50 %."""
    cx, cy, r = MDOT
    return (
        f'<g transform="translate({tx:g} {ty:g}) scale({s:g})">'
        f'<path d="{ARCH}" fill="{fg}"/><path d="{PANEL}" fill="{fg}" fill-opacity="0.5"/>'
        f'<circle cx="{cx:g}" cy="{cy:g}" r="{r:g}" fill="{fg}"/></g>'
    )


def lockup(tx, ty, s, fg=WHITE):
    """Mark + wordmark in one colour (white on pink or black, ink on white)."""
    cx, cy, r = WDOT
    word = (
        f'<g transform="translate({MARK_W + GAP} {MARK_H})">'
        f'<path d="{WORD}" fill="{fg}"/>'
        f'<circle cx="{cx:g}" cy="{cy:g}" r="{r:g}" fill="{fg}"/></g>'
    )
    return f'<g transform="translate({tx:g} {ty:g}) scale({s:g})">{mark(0, 0, 1, fg)}{word}</g>'


# ---------------- text as outlines (Inter, with the font's pair kerning) ----
def load_font(weight):
    path = glob.glob(os.path.join(ROOT, "node_modules", "@expo-google-fonts", "inter", f"{weight}*", f"Inter_{weight}*.ttf"))
    path = [p for p in path if "Italic" not in p][0]
    return TTFont(path)


def kern_value(font, a, b):
    if "GPOS" not in font:
        return 0
    for li in font["GPOS"].table.LookupList.Lookup:
        for st in li.SubTable:
            lt = li.LookupType
            if lt == 9:
                lt, st = st.ExtensionLookupType, st.ExtSubTable
            if lt != 2 or a not in st.Coverage.glyphs:
                continue
            if st.Format == 1:
                i = st.Coverage.glyphs.index(a)
                for pvr in st.PairSet[i].PairValueRecord:
                    if pvr.SecondGlyph == b and pvr.Value1 is not None:
                        return getattr(pvr.Value1, "XAdvance", 0) or 0
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs.get(a, 0) if st.ClassDef1 else 0
                c2 = st.ClassDef2.classDefs.get(b, 0) if st.ClassDef2 else 0
                v = st.Class1Record[c1].Class2Record[c2].Value1
                if v is not None and getattr(v, "XAdvance", 0):
                    return v.XAdvance
    return 0


def text_path(font, text, size, track=0.0):
    """(svg path d at baseline y=0, x from 0; advance width) in px."""
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    sc = size / font["head"].unitsPerEm
    names = [cmap[ord(ch)] for ch in text]
    x, ds = 0.0, []
    for i, g in enumerate(names):
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (sc, 0, 0, -sc, x, 0)))
        ds.append(pen.getCommands())
        x += hmtx[g][0] * sc + track * size
        if i + 1 < len(names):
            x += kern_value(font, g, names[i + 1]) * sc
    return " ".join(d for d in ds if d), x - track * size


# ---------------- banner ----------------
BW, BH = 1128, 191


def skyline(x0, x1, seed, fg=WHITE, alpha=0.09):
    """Faint arches standing on the bottom edge, decoration only (may crop)."""
    out, x, k = [], x0, seed
    heights = [118, 84, 150, 100, 132, 72, 110]
    while x < x1:
        h = heights[k % len(heights)]
        s = h / MARK_H
        w = MARK_W * s
        out.append(
            f'<g transform="translate({x:.1f} {BH - h + 6:.1f}) scale({s:.3f})" opacity="{alpha}">'
            f'<path d="{ARCH}" fill="{fg}"/></g>'
        )
        x += w + 14
        k += 1
    return "".join(out)


# Banner looks: background, foreground, opacity of the edge arches.
INK = "#222222"
THEMES = {
    "black": ("#000000", WHITE, 0.14),
    "white": (WHITE, INK, 0.07),
}


def banner(tagline, theme="black"):
    bg, fg, alpha = THEMES[theme]
    font = load_font("600")
    size = 21
    d, tw = text_path(font, tagline, size, track=-0.005)
    s = 0.5  # lockup height 54 px, width 268 px
    lw, lh = LOCKUP_W * s, MARK_H * s
    gap = 16
    block = lh + gap + size * 0.73  # cap height of the tagline
    top = (BH - block) / 2 - 2
    cx = BW / 2
    body = (
        f'<rect width="{BW}" height="{BH}" fill="{bg}"/>'
        + skyline(-30, 250, 0, fg, alpha)
        + skyline(880, BW + 40, 3, fg, alpha)
        + lockup(cx - lw / 2, top, s, fg)
        + f'<path transform="translate({cx - tw / 2:.2f} {top + lh + gap + size * 0.73:.2f})" d="{d}" fill="{fg}"/>'
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{BW}" height="{BH}" viewBox="0 0 {BW} {BH}" '
        f'role="img" aria-label="ThirdPlace. {tagline}"><defs>{GRAD_DEFS}</defs>{body}</svg>'
    )


# ---------------- logo ----------------
def logo():
    S = 400
    h = 196  # mark height: inside LinkedIn's circle crop with room to spare
    s = h / MARK_H
    w = MARK_W * s
    body = f'<rect width="{S}" height="{S}" fill="url(#bg)"/>' + mark((S - w) / 2, (S - h) / 2 + 2, s)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}" '
        f'role="img" aria-label="ThirdPlace"><defs>{GRAD_DEFS}</defs>{body}</svg>'
    )


# The cover's line (user 2026-12-14; English on purpose, for LinkedIn).
TAGLINE = "Find your place"


def chromium():
    base = os.path.join(os.environ["LOCALAPPDATA"], "ms-playwright")
    for pat in ("chromium_headless_shell-*/chrome-*/chrome-headless-shell.exe", "chromium-*/chrome-win*/chrome.exe"):
        hits = sorted(glob.glob(os.path.join(base, pat)))
        if hits:
            return hits[-1]
    raise SystemExit("no Playwright Chromium found")


def render(svg_path, png_path, w, h):
    html = svg_path[:-4] + ".render.html"
    with open(html, "w", encoding="utf8") as f:
        f.write(
            "<!doctype html><html><body style='margin:0;overflow:hidden'>"
            f"<img src='{os.path.basename(svg_path)}' width='{w}' height='{h}' style='display:block'></body></html>"
        )
    subprocess.run(
        [chromium(), "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
         f"--window-size={w},{h}", f"--screenshot={png_path}", "file:///" + html.replace("\\", "/")],
        check=True, capture_output=True,
    )
    os.remove(html)


def main():
    # Black and white (user 2026-12-14): black is the cover, white the spare.
    out = [
        ("thirdplace-linkedin-banner", banner(TAGLINE, "black"), BW, BH),
        ("thirdplace-linkedin-banner-white", banner(TAGLINE, "white"), BW, BH),
    ]
    out.append(("thirdplace-linkedin-logo", logo(), 400, 400))
    for name, svg, w, h in out:
        sp = os.path.join(HERE, name + ".svg")
        with open(sp, "w", encoding="utf8") as f:
            f.write(svg)
        render(sp, os.path.join(HERE, name + ".png"), w, h)
        print("wrote", name)


if __name__ == "__main__":
    main()
