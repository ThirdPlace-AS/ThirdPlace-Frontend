"""Logo refresh, round 2 (proposal only, not in the app).

1. One-colour cut: a gap between the inside wall and the arch, so the
   doorway still reads when everything is one colour.
2. Wordmark: the h's shoulder redrawn as the mark's own arch (a true
   semicircle on straight legs), letter spacing tightened -0.02 -> -0.035 em.
3. Lockup: the arch 1.5x the cap height (was 1.83x), gap one leg of the
   smaller arch.

Needs the tracked wordmark from build-logo.py:
    python scripts/logo/build-logo.py <tmp> 800 -0.035
    python docs/brand/logo-refresh/round2.py <tmp>/tp-wordmark.svg
"""
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEOM = open(os.path.join(ROOT, "src", "components", "logoGeometry.ts"), encoding="utf8").read()


def ts_str(name):
    return re.search(name + r'\s*=\s*"([^"]+)"', GEOM, re.S).group(1)


def ts_dot(name):
    m = re.search(name + r"\s*=\s*\{\s*cx:\s*([-\d.]+),\s*cy:\s*([-\d.]+),\s*r:\s*([-\d.]+)", GEOM)
    return tuple(float(v) for v in m.groups())


INK, EMBER, EMBER_TEXT, WHITE = "#222222", "#FF385C", "#DA1249", "#FFFFFF"
G1, G2, G3 = "#E61E4D", "#E31C5F", "#D70466"

ARCH, PANEL = ts_str("ARCH_D"), ts_str("PANEL_D")
DOT = ts_dot("MARK_DOT")  # (53, 56, 11)
WORD_NOW, WDOT_NOW = ts_str("WORD_D"), ts_dot("WORD_DOT")

# ---- 1. one-colour cut ----
# The wall's outer edge moves 3 units in from the arch: straight part at
# x = 27, curve r 21 about the arch's centre (48,48). It still ends on the
# opening's circle (centre (53,56), r 19), where the two circles cross.
GAP = 3


def circle_cross(c1, r1, c2, r2):
    (x1, y1), (x2, y2) = c1, c2
    d = math.hypot(x2 - x1, y2 - y1)
    a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
    h = math.sqrt(r1 * r1 - a * a)
    xm, ym = x1 + a * (x2 - x1) / d, y1 + a * (y2 - y1) / d
    return [(xm + h * (y2 - y1) / d, ym - h * (x2 - x1) / d), (xm - h * (y2 - y1) / d, ym + h * (x2 - x1) / d)]


R_OUT = 24 - GAP
px, py = max(circle_cross((48, 48), R_OUT, (53, 56), 19), key=lambda p: p[0])
PANEL_CUT = (
    f"M{24 + GAP} 108V48A{R_OUT} {R_OUT} 0 0 1 {px:.2f} {py:.2f}"
    f"A19 19 0 0 0 34 56V108Z"
)

# ---- 2. wordmark ----
wm = open(sys.argv[1], encoding="utf8").read()
word_d = re.search(r'<path d="([^"]+)"', wm).group(1)
word_w = float(re.search(r'viewBox="0 0 ([\d.]+)', wm).group(1))
wdot = tuple(float(v) for v in re.search(r'cx="([-\d.]+)" cy="([-\d.]+)" r="([-\d.]+)"', wm).groups())
subs = ["M" + s for s in word_d.split("M") if s]
h_left = float(re.match(r"M([-\d.]+)", subs[1]).group(1)) - (71.6331 - 57.8137)  # stem's left edge
STEM = 13.82  # Inter ExtraBold's h stem at this size
H_W = 42.41  # h's width, stem edge to leg edge
TOP = -44.82  # x-height with overshoot
R = H_W / 2
r = R - STEM
cx, cy = h_left + R, TOP + R
yj = cy - math.sqrt(R * R - (R - STEM) ** 2)  # where the stem meets the shoulder
H_ARCH = (
    f"M{h_left:.2f} 0V-59H{h_left + STEM:.2f}V{yj:.2f}"
    f"A{R:.2f} {R:.2f} 0 0 1 {h_left + H_W:.2f} {cy:.2f}V0H{h_left + H_W - STEM:.2f}V{cy:.2f}"
    f"A{r:.2f} {r:.2f} 0 0 0 {h_left + STEM:.2f} {cy:.2f}V0Z"
)
subs[1] = H_ARCH
WORD_NEW = "".join(subs)

# ---- 3. lockup ----
CAP = 59.0


def mark_shapes(colors, cut=False, flat_one=False):
    arch, wall, wall_op, dot = colors
    p = PANEL_CUT if cut else PANEL
    op = "" if wall_op == 1 else f' fill-opacity="{wall_op}"'
    cx_, cy_, r_ = DOT
    return (f'<path d="{ARCH}" fill="{arch}"/><path d="{p}" fill="{wall}"{op}/>'
            f'<circle cx="{cx_:g}" cy="{cy_:g}" r="{r_:g}" fill="{dot}"/>')


COLOUR = (INK, EMBER_TEXT, 1, EMBER)
ONE_INK = (INK, INK, 1, INK)
ONE_WHITE = (WHITE, WHITE, 1, WHITE)


def symbol(colors, cut, bg=None):
    back = f'<rect x="-8" y="-8" width="112" height="124" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 112 124"><title>ThirdPlace</title>'
            f'{back}{mark_shapes(colors, cut)}</svg>')


def icon(colors, cut):
    s = 0.52
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><title>ThirdPlace</title><defs>'
            f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{G1}"/>'
            f'<stop offset="0.5" stop-color="{G2}"/><stop offset="1" stop-color="{G3}"/></linearGradient></defs>'
            f'<rect width="108" height="108" rx="24" fill="url(#bg)"/>'
            f'<g transform="translate({(108 - 96 * s) / 2:g} {(108 - 108 * s) / 2 - 1:g}) scale({s})">'
            f'{mark_shapes(colors, cut)}</g></svg>')


def lockup(word, wdot_, ww, ratio, colors, cut, gap_legs=1.0):
    mh = CAP * ratio
    s = mh / 108
    gap = 24 * s * gap_legs
    arch, _, _, dot = colors
    x_word = 96 * s + gap
    total = x_word + ww
    cx_, cy_, r_ = wdot_
    pad = 12
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {total + 2 * pad:.2f} {mh + 2 * pad:.2f}">'
            f'<title>ThirdPlace</title>'
            f'<g transform="scale({s:.4f})">{mark_shapes(colors, cut)}</g>'
            f'<g transform="translate({x_word:.2f} {mh:.2f})"><path d="{word}" fill="{arch}"/>'
            f'<circle cx="{cx_}" cy="{cy_}" r="{r_}" fill="{dot}"/></g></svg>')


def write(name, svg):
    with open(os.path.join(HERE, name), "w", encoding="utf8") as f:
        f.write(svg)


write("r2-now-symbol.svg", symbol(COLOUR, False))
write("r2-now-lockup.svg", lockup(WORD_NOW, WDOT_NOW, 418.8, 108 / CAP, COLOUR, False, 22 / 24))
write("r2-now-one.svg", symbol(ONE_INK, False))
write("r2-cut-symbol.svg", symbol(COLOUR, True))
write("r2-cut-one.svg", symbol(ONE_INK, True))
write("r2-cut-icon-one.svg", icon(ONE_WHITE, True))
write("r2-new-lockup.svg", lockup(WORD_NEW, wdot, word_w, 1.5, COLOUR, True))
write("r2-new-lockup-one.svg", lockup(WORD_NEW, wdot, word_w, 1.5, ONE_INK, True))
print("panel cut:", PANEL_CUT)
print("h:", H_ARCH)
