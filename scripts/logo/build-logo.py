"""ThirdPlace logo, round 11: the arch mark from the user's sheet, in our
palette (Airbnb: ember #FF385C, emberStrong #E31C5F, emberText #DA1249,
ink #222222, brand gradient #E61E4D -> #E31C5F -> #D70466).

One geometry, every variant. Symbol grid 96 x 108:
  arch: outer radius 48 centred (48,48), legs 24 thick down to y=108
  opening: radius 19 centred (53,56), right edge on the inner right edge (72)
  panel: the doorway's inside wall, inner arch minus the opening, one flat
    colour, flat bottom (x 24 -> 34 at y=108)
  dot: concentric with the opening, radius 11: an even 8-unit gap to the wall
    and to the right leg (flat: radius 12 centred in the arch)
Refresh «Ryddet» (user 2026-12-14): legs 22 -> 24, the slanted wall bottom
and the wall's gradient gone, the dot's gaps opened (7 -> 8) so they hold at
small sizes.
Wordmark: Inter Bold outlines, dotless i + a round dot, cap height 59 so the
symbol is 1.83x the cap height (as on the sheet), baseline on the symbol's
feet, gap 22 (one leg).

The app reads the same geometry from src/components/logoGeometry.ts, which
this script writes with --ts (the PNG assets come from it in turn:
scripts/build-logo-assets.js). Needs Python 3 with fontTools and the repo's
node_modules (Inter from @expo-google-fonts/inter).

usage: python scripts/logo/build-logo.py <svg-outdir> 800 -0.02 [sheet.html]
         [--ts src/components/logoGeometry.ts]
"""
import json
import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ARGS = list(sys.argv[1:])
TS_OUT = None
if "--ts" in ARGS:
    i = ARGS.index("--ts")
    TS_OUT = ARGS[i + 1]
    del ARGS[i : i + 2]
OUT = ARGS[0]
WEIGHT = ARGS[1] if len(ARGS) > 1 else "700"
TRACK = float(ARGS[2]) if len(ARGS) > 2 else -0.02
SHEET = ARGS[3] if len(ARGS) > 3 else None

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INTER = os.path.join(ROOT, "node_modules", "@expo-google-fonts", "inter")
FONT = {
    "700": os.path.join(INTER, "700Bold", "Inter_700Bold.ttf"),
    "800": os.path.join(INTER, "800ExtraBold", "Inter_800ExtraBold.ttf"),
}[WEIGHT]

INK, WHITE = "#222222", "#FFFFFF"
EMBER, STRONG, TEXTP = "#FF385C", "#E31C5F", "#DA1249"
G1, G2, G3 = "#E61E4D", "#E31C5F", "#D70466"
DARK_BG = "#121212"

# ---------------- symbol geometry ----------------
W, H = 96, 108
ARCH = "M0 108V48A48 48 0 0 1 96 48V108H72V48A24 24 0 0 0 24 48V108Z"
PANEL = "M24 108V48A24 24 0 0 1 72 48V56A19 19 0 0 0 34 56V108Z"
DOT = (53, 56, 11)
FLAT_DOT = (48, 56, 12)


def grad(gid, stops, x1=0, y1=0, x2=0, y2=1):
    s = "".join(
        f'<stop offset="{o}" stop-color="{c}"{"" if a is None else f" stop-opacity={chr(34)}{a}{chr(34)}"}/>'
        for o, c, a in stops
    )
    return (
        f'<linearGradient id="{gid}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'
    )


# panel looks: the inside wall of the doorway, one flat colour (and opacity)
PANEL_LOOKS = {
    # on white / on dark: emberText, a shade under the ember dot
    "ember": (TEXTP, None),
    # secondary (ember arch): the gradient's magenta end
    "deep": (G3, None),
    # on ember: white glass
    "glass": (WHITE, 0.5),
}


def symbol(arch, panel, dot, gid, flat=False, tx=0, ty=0, s=1.0):
    """Symbol markup in a <g>; `arch`/`dot` are colours (or currentColor)."""
    parts = []
    defs = ""
    parts.append(f'<path d="{ARCH}" fill="{arch}"/>')
    if not flat:
        col, op = PANEL_LOOKS[panel]
        alpha = "" if op is None else f' fill-opacity="{op}"'
        parts.append(f'<path d="{PANEL}" fill="{col}"{alpha}/>')
    cx, cy, r = FLAT_DOT if flat else DOT
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{dot}"/>')
    tr = "" if (tx, ty, s) == (0, 0, 1.0) else f' transform="translate({tx:g} {ty:g}) scale({s:g})"'
    return defs, f"<g{tr}>{''.join(parts)}</g>"


# ---------------- wordmark ----------------
font = TTFont(FONT)
gs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font["head"].unitsPerEm
cap = font["OS/2"].sCapHeight
hmtx = font["hmtx"]
CH = 59.0  # cap height in symbol units
SC = CH / cap
GAP = 22
BASE = 108

text = "ThirdPlace"
glyphs = [cmap[0x131] if ch == "i" else cmap[ord(ch)] for ch in text]

# kerning from the font's kern pairs, if any (GPOS pair pos, format 1 + 2)
def kern_pairs():
    pairs = {}
    if "GPOS" not in font:
        return pairs
    gpos = font["GPOS"].table
    for li in gpos.LookupList.Lookup:
        for st in li.SubTable:
            lt = li.LookupType
            if lt == 9:
                lt = st.ExtensionLookupType
                st = st.ExtSubTable
            if lt != 2:
                continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for i, g1 in enumerate(cov):
                    for pvr in st.PairSet[i].PairValueRecord:
                        v = pvr.Value1
                        if v is not None and getattr(v, "XAdvance", 0):
                            pairs.setdefault((g1, pvr.SecondGlyph), v.XAdvance)
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs if st.ClassDef1 else {}
                c2 = st.ClassDef2.classDefs if st.ClassDef2 else {}
                for a in set(glyphs):
                    if a not in cov:
                        continue
                    for b in set(glyphs):
                        rec = st.Class1Record[c1.get(a, 0)].Class2Record[c2.get(b, 0)]
                        v = rec.Value1
                        if v is not None and getattr(v, "XAdvance", 0):
                            pairs.setdefault((a, b), v.XAdvance)
    return pairs


KERN = kern_pairs()
track = TRACK * upm

pen = SVGPathPen(gs)
x = 0.0
dot_c = None
positions = []
for i, g in enumerate(glyphs):
    if i:
        x += KERN.get((glyphs[i - 1], g), 0) + track
    positions.append(x)
    tp = TransformPen(pen, (SC, 0, 0, -SC, 0, 0))
    # place each glyph: translate in font units first
    tp2 = TransformPen(tp, (1, 0, 0, 1, x, 0))
    gs[g].draw(tp2)
    if text[i] == "i":
        # the dot: the i's highest contour
        rec = DecomposingRecordingPen(gs)
        gs[cmap[ord("i")]].draw(rec)
        contours, cur = [], []
        for op, args in rec.value:
            cur.append((op, args))
            if op in ("closePath", "endPath"):
                contours.append(cur)
                cur = []
        best = None
        for c in contours:
            bp = BoundsPen(gs)
            r2 = RecordingPen()
            r2.value = c
            r2.replay(bp)
            b = bp.bounds
            if best is None or b[1] > best[1]:
                best = b
        dot_c = (x + (best[0] + best[2]) / 2, (best[1] + best[3]) / 2, best[2] - best[0])
    x += hmtx[g][0]
word_w = (x) * SC
word_d = pen.getCommands()
dcx, dcy, dw = dot_c
# round dot, a touch larger than Inter's and a touch higher (the sheet's)
WDOT = (dcx * SC, -dcy * SC - 0.06 * dw * SC, 0.62 * dw * SC)

# ascender for the box
asc_b = BoundsPen(gs)
for g in ("h", "d", "l"):
    gs[cmap[ord(g)]].draw(asc_b)
asc = asc_b.bounds[3] * SC
WTOP = max(asc, -(WDOT[1] - WDOT[2]))  # the raised dot is the wordmark's top


def wordmark(ink, dot, tx, ty):
    cx, cy, r = WDOT
    return (
        f'<g transform="translate({tx:g} {ty:g})"><path d="{word_d}" fill="{ink}"/>'
        f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{dot}"/></g>'
    )


def svg(inner, w, h, defs="", label=None, extra=""):
    lab = f' role="img" aria-label="{label}"' if label else ' aria-hidden="true"'
    d = f"<defs>{defs}</defs>" if defs else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}"{lab}{extra}>{d}{inner}</svg>'
    )


TOP = BASE - max(H, asc)  # 0 when the symbol is the tallest
LW = W + GAP + word_w


def lockup(arch, panel, dot, ink, wdot, gid, bg=None, flat=False):
    defs, sym = symbol(arch, panel, dot, gid, flat)
    inner = sym + wordmark(ink, wdot, W + GAP, BASE)
    if bg:
        inner = f'<rect x="-1000" y="-1000" width="3000" height="3000" fill="{bg}"/>' + inner
    return svg(inner, LW, H, defs, "ThirdPlace")


def icon(size_bg, flat=False, gid="tpIcon"):
    # 108 x 108 canvas, rounded square (rx 24, like the app tile), symbol
    # 52% of the height, centred optically (a hair high)
    s = 0.52 * 108 / H
    tx = (108 - W * s) / 2
    ty = (108 - H * s) / 2 - 1
    defs = ""
    if size_bg == "gradient":
        defs += grad(gid + "Bg", [(0, G1, None), (0.5, G2, None), (1, G3, None)], 0, 0, 1, 1)
        bg = f'<rect width="108" height="108" rx="24" fill="url(#{gid}Bg)"/>'
    else:
        bg = f'<rect width="108" height="108" rx="24" fill="{size_bg}"/>'
    d2, sym = symbol(WHITE, "glass", WHITE, gid + "P", flat, tx, ty, s)
    return svg(bg + sym, 108, 108, defs + d2, "ThirdPlace")


files = {
    "tp-lockup.svg": lockup(INK, "ember", EMBER, INK, EMBER, "tpA"),
    "tp-lockup-dark.svg": lockup(WHITE, "ember", EMBER, WHITE, EMBER, "tpB"),
    "tp-lockup-ember.svg": lockup(WHITE, "glass", WHITE, WHITE, WHITE, "tpC"),
    "tp-lockup-secondary.svg": lockup(EMBER, "deep", EMBER, INK, EMBER, "tpD"),
    "tp-symbol.svg": svg(symbol(INK, "ember", EMBER, "tpE")[1], W, H, symbol(INK, "ember", EMBER, "tpE")[0], "ThirdPlace"),
    "tp-symbol-flat.svg": svg(symbol(INK, None, EMBER, "tpF", True)[1], W, H, "", "ThirdPlace"),
    "tp-symbol-dark.svg": svg(symbol(WHITE, "ember", EMBER, "tpG")[1], W, H, symbol(WHITE, "ember", EMBER, "tpG")[0], "ThirdPlace"),
    "tp-symbol-ember.svg": svg(symbol(WHITE, "glass", WHITE, "tpH")[1], W, H, symbol(WHITE, "glass", WHITE, "tpH")[0], "ThirdPlace"),
    "tp-icon.svg": icon("gradient"),
    "tp-icon-flat.svg": icon(STRONG, True, "tpI"),
    "tp-wordmark.svg": svg(wordmark(INK, EMBER, 0, WTOP), word_w, WTOP, "", "ThirdPlace"),
}
os.makedirs(OUT, exist_ok=True)
for n, s in files.items():
    with open(os.path.join(OUT, n), "w", encoding="utf-8", newline="\n") as f:
        f.write(s + "\n")

# inline pieces for the prototype (currentColor arch + wordmark)
inline = {
    "W": W, "H": H, "LW": round(LW, 2), "GAP": GAP, "wordW": round(word_w, 2),
    "arch": ARCH, "panel": PANEL, "dot": DOT, "flatDot": FLAT_DOT,
    "word": word_d, "wdot": [round(v, 2) for v in WDOT], "asc": round(asc, 2), "wtop": round(WTOP, 2),
    "kern": {f"{a}/{b}": v for (a, b), v in KERN.items() if a in glyphs and b in glyphs},
}
with open(os.path.join(OUT, "_inline.json"), "w", encoding="utf-8") as f:
    json.dump(inline, f)

if TS_OUT:
    import re

    NUM = r"-?\d+\.\d+"

    def circ(c):
        return "{ cx: %s, cy: %s, r: %s }" % tuple(f"{round(v, 2):g}" for v in c)

    ts = [
        "// Generated by scripts/logo/build-logo.py (fontTools, Inter ExtraBold).",
        "// Do not edit by hand: change the generator and run it again.",
        "//",
        "// The ThirdPlace logo (round 11, user 2026-12-03): the arch mark in a",
        "// 96 x 108 grid (the doorway's inside wall is PANEL_D, the dot sits in",
        "// its opening) and the wordmark as outlines with a dotless i, baseline",
        "// at y = 0. The i's dot is its own circle (WORD_DOT) so src/components/",
        "// Logo.tsx can colour it apart from the letters: it never takes the",
        "// colour of the surface the logo sits on (user 2026-12-03).",
        f"export const MARK_W = {W};",
        f"export const MARK_H = {H};",
        f'export const ARCH_D =\n  "{ARCH}";',
        f'export const PANEL_D = "{PANEL}";',
        f"export const MARK_DOT = {circ(DOT)};",
        "/** The dot when the mark is drawn flat (no inside wall): centred. */",
        f"export const FLAT_DOT = {circ(FLAT_DOT)};",
        "/** Wordmark width and its height above the baseline (the i-dot's top). */",
        f"export const WORD_W = {round(word_w, 2):g};",
        f"export const WORD_TOP = {round(WTOP, 2):g};",
        f"export const WORD_DOT = {circ(WDOT)};",
        "/** Gap between the mark and the wordmark in the lockup (one leg). */",
        f"export const LOCKUP_GAP = {GAP};",
        f"export const LOCKUP_W = {round(LW, 2):g};",
        # 0.01 of a unit is far below a pixel at any size the app draws
        f'export const WORD_D =\n  "{re.sub(NUM, lambda m: f"{float(m.group()):.2f}".rstrip("0").rstrip("."), word_d)}";',
    ]
    with open(TS_OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(ts) + "\n")

if SHEET:
    def tile(title, name, bg, w=440, h=150, pad=36):
        return (
            f'<div class="t" style="background:{bg}"><div class="l" style="color:{"#fff" if bg not in ("#FFFFFF", "#fff") else "#6A6A6A"}">{title}</div>'
            f'<img src="{name}" style="height:{h - 2 * pad - 20}px"></div>'
        )
    icons = "".join(
        f'<img src="tp-icon.svg" style="width:{s}px;height:{s}px">' for s in (120, 64, 40)
    ) + "".join(f'<img src="tp-icon-flat.svg" style="width:{s}px;height:{s}px">' for s in (64, 40, 28, 20, 16))
    html = f"""<!doctype html><meta charset="utf-8"><style>
body{{margin:0;padding:24px;background:#F7F7F7;font:600 13px Inter,system-ui,sans-serif}}
.g{{display:grid;grid-template-columns:1fr 1fr;gap:16px;width:1000px}}
.t{{border-radius:20px;border:1px solid #EBEBEB;padding:18px 24px 28px;display:flex;flex-direction:column;gap:18px;min-height:150px}}
.t img{{align-self:center}} .w{{grid-column:1/3}} .l{{font-size:13px}}
.i{{display:flex;align-items:flex-end;gap:18px}}
</style><div class="g">
<div class="t w" style="background:#FFFFFF"><div class="l" style="color:#6A6A6A">Primary</div><img src="tp-lockup.svg" style="height:120px"></div>
<div class="t" style="background:#222222"><div class="l" style="color:#fff">On ink #222222</div><img src="tp-lockup-dark.svg" style="height:64px"></div>
<div class="t" style="background:{DARK_BG}"><div class="l" style="color:#fff">On dark theme #121212</div><img src="tp-lockup-dark.svg" style="height:64px"></div>
<div class="t" style="background:{EMBER}"><div class="l" style="color:#fff">On ember #FF385C</div><img src="tp-lockup-ember.svg" style="height:64px"></div>
<div class="t" style="background:{STRONG}"><div class="l" style="color:#fff">On emberStrong #E31C5F (splash)</div><img src="tp-lockup-ember.svg" style="height:64px"></div>
<div class="t" style="background:#FFFFFF"><div class="l" style="color:#6A6A6A">Secondary</div><img src="tp-lockup-secondary.svg" style="height:64px"></div>
<div class="t" style="background:#FFFFFF"><div class="l" style="color:#6A6A6A">Symbol: full and flat</div><div class="i" style="justify-content:center"><img src="tp-symbol.svg" style="height:96px"><img src="tp-symbol-flat.svg" style="height:96px"><img src="tp-symbol-dark.svg" style="height:96px;background:#222;border-radius:8px;padding:6px"></div></div>
<div class="t w" style="background:#FFFFFF"><div class="l" style="color:#6A6A6A">App icon (brand gradient) · small sizes flat (emberStrong)</div><div class="i">{icons}</div></div>
</div>"""
    with open(SHEET, "w", encoding="utf-8") as f:
        f.write(html)

print("upm", upm, "cap", cap, "word_w", round(word_w, 1), "LW", round(LW, 1), "asc", round(asc, 1), "kern pairs", len(inline["kern"]), inline["kern"])
