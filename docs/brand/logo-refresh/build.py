"""Logo refresh options for the ThirdPlace arch (proposal only, not in the app).

Writes, per option, the mark on white (<key>-symbol.svg) and the app icon
tile (<key>-icon.svg, brand gradient), so they can be compared at real sizes
next to today's mark (option "now", from src/components/logoGeometry.ts).

    python docs/brand/logo-refresh/build.py
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEOM = open(os.path.join(ROOT, "src", "components", "logoGeometry.ts"), encoding="utf8").read()


def ts_str(name):
    return re.search(name + r'\s*=\s*"([^"]+)"', GEOM, re.S).group(1)


INK, EMBER, EMBER_TEXT, WHITE = "#222222", "#FF385C", "#DA1249", "#FFFFFF"
G1, G2, G3 = "#E61E4D", "#E31C5F", "#D70466"

# ---- today's mark (0650) ----
NOW = {
    "arch": ts_str("ARCH_D"),
    "panel": ts_str("PANEL_D"),
    "dot": (55, 56, 12),
    "panel_grad": True,
}

# ---- A: tidy. Same parts, cleaner build ----
# legs 22 -> 24 (holds at 16 px); the inside wall's bottom is flat (was a
# 164 degree slant); the wall is one flat colour (no gradient); the dot is
# concentric with the wall's inner curve with equal 8-unit gaps all round
# (was 7 to the wall and 7 to the leg, and closed up at 24 px).
A = {
    "arch": "M0 108V48A48 48 0 0 1 96 48V108H72V48A24 24 0 0 0 24 48V108Z",
    "panel": "M24 108V48A24 24 0 0 1 72 48V56A19 19 0 0 0 34 56V108Z",
    "dot": (53, 56, 11),
    "panel_grad": False,
}

# ---- B: flat. Arch and a centred dot, nothing else ----
B = {
    "arch": "M0 108V48A48 48 0 0 1 96 48V108H72V48A24 24 0 0 0 24 48V108Z",
    "panel": None,
    "dot": (48, 54, 12),
    "panel_grad": False,
}

# ---- C: lit doorway. The opening glows, the dot is someone in it ----
C = {
    "arch": "M0 108V48A48 48 0 0 1 96 48V108H72V48A24 24 0 0 0 24 48V108Z",
    "fill": "M24 108V48A24 24 0 0 1 72 48V108Z",
    "dot": (48, 54, 11),
}


def mark_on_white(o):
    parts = [f'<path d="{o["arch"]}" fill="{INK}"/>']
    defs = ""
    if o.get("fill"):
        parts.append(f'<path d="{o["fill"]}" fill="{EMBER}"/>')
        cx, cy, r = o["dot"]
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{WHITE}"/>')
        return defs, "".join(parts)
    if o["panel"]:
        if o["panel_grad"]:
            defs = (f'<linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{EMBER_TEXT}"/>'
                    f'<stop offset="1" stop-color="{EMBER}"/></linearGradient>')
            parts.append(f'<path d="{o["panel"]}" fill="url(#p)"/>')
        else:
            parts.append(f'<path d="{o["panel"]}" fill="{EMBER_TEXT}"/>')
    cx, cy, r = o["dot"]
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{EMBER}"/>')
    return defs, "".join(parts)


def mark_on_pink(o):
    parts = [f'<path d="{o["arch"]}" fill="{WHITE}"/>']
    defs = ""
    if o.get("fill"):
        parts.append(f'<path d="{o["fill"]}" fill="{WHITE}" fill-opacity="0.32"/>')
        cx, cy, r = o["dot"]
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{WHITE}"/>')
        return defs, "".join(parts)
    if o["panel"]:
        if o["panel_grad"]:
            defs = ('<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.62"/>'
                    '<stop offset="1" stop-color="#fff" stop-opacity="0.3"/></linearGradient>')
            parts.append(f'<path d="{o["panel"]}" fill="url(#g)"/>')
        else:
            parts.append(f'<path d="{o["panel"]}" fill="{WHITE}" fill-opacity="0.5"/>')
    cx, cy, r = o["dot"]
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{WHITE}"/>')
    return defs, "".join(parts)


def symbol_svg(o):
    defs, body = mark_on_white(o)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 112 124" role="img"><title>ThirdPlace</title>'
            f'<defs>{defs}</defs>{body}</svg>')


def icon_svg(o):
    defs, body = mark_on_pink(o)
    s = 0.52
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" role="img"><title>ThirdPlace</title><defs>'
            f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{G1}"/>'
            f'<stop offset="0.5" stop-color="{G2}"/><stop offset="1" stop-color="{G3}"/></linearGradient>{defs}</defs>'
            f'<rect width="108" height="108" rx="24" fill="url(#bg)"/>'
            f'<g transform="translate({(108 - 96 * s) / 2:g} {(108 - 108 * s) / 2 - 1:g}) scale({s})">{body}</g></svg>')


def main():
    for key, o in (("now", NOW), ("a", A), ("b", B), ("c", C)):
        for kind, fn in (("symbol", symbol_svg), ("icon", icon_svg)):
            with open(os.path.join(HERE, f"{key}-{kind}.svg"), "w", encoding="utf8") as f:
                f.write(fn(o))
    print("ok")


if __name__ == "__main__":
    main()
