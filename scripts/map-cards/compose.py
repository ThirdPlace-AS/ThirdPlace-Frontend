"""Draws the map's experience cards (scripts/build-map-cards.js runs this).

Each card is the experience's cover photo as a small rounded card with a white
border and a soft shadow, with two of its photos fanned behind it (user
2026-12-24, after a picture of an events map; no count). One more image, the
selection frame, turns the front card's white border ember (user 2026-12-25). Sizes come from the job file
(pinStyle.ts EXP_CARD, in dp) and are drawn at `scale` px per dp, four times
larger first so the turned edges come out smooth.

    python compose.py job.json
"""

import json
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageOps

SS = 4  # supersampling


def rounded_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    return m


def card(photo_path, size, border, radius, dim=1.0, mirror=False):
    """A square card: the photo, centre-cropped, inside a white border."""
    photo = Image.open(photo_path).convert("RGB")
    if mirror:
        photo = ImageOps.mirror(photo)
    inner = size - 2 * border
    photo = ImageOps.fit(photo, (inner, inner), Image.LANCZOS)
    if dim < 1:
        photo = Image.eval(photo, lambda v: int(v * dim))
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    white = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    out.paste(white, (0, 0), rounded_mask(size, size, radius))
    out.paste(photo, (border, border), rounded_mask(inner, inner, max(1, radius - border)))
    return out


def shadow_of(img, blur, opacity):
    a = img.getchannel("A").point(lambda v: int(v * opacity))
    s = Image.new("RGBA", img.size, (0, 0, 0, 0))
    s.putalpha(a)
    return s.filter(ImageFilter.GaussianBlur(blur))


def place(canvas, img, cx, cy, shadow):
    """Pastes `img` centred on (cx, cy), with its shadow a little lower."""
    x = int(round(cx - img.width / 2))
    y = int(round(cy - img.height / 2))
    sh = shadow_of(img, shadow["blur"], shadow["opacity"])
    canvas.alpha_composite(sh, (x, y + shadow["dy"]))
    canvas.alpha_composite(img, (x, y))


def compose(item, c, k):
    W, H = int(c["width"] * k), int(c["height"] * k)
    size, border, radius = int(c["card"] * k), int(c["border"] * k), int(c["radius"] * k)
    pad = size  # room for a turned card and its shadow
    canvas = Image.new("RGBA", (W + 2 * pad, H + 2 * pad), (0, 0, 0, 0))
    cx = pad + W / 2
    front_cy = pad + (c["top"] + c["card"] / 2) * k
    shadow = {"blur": 1.6 * k, "opacity": 0.28, "dy": int(1 * k)}
    photos = item["photos"]
    back = photos[1] if len(photos) > 1 else photos[0]
    for side, path, mirror in ((-1, back, False), (1, photos[0], True)):
        b = card(path, size, border, radius, dim=0.82, mirror=mirror)
        b = b.rotate(-side * c["tilt"], resample=Image.BICUBIC, expand=True)
        place(canvas, b, cx + side * c["spread"] * k, front_cy - c["lift"] * k, shadow)
    place(canvas, card(photos[0], size, border, radius), cx, front_cy, shadow)
    return canvas.crop((pad, pad, pad + W, pad + H))


def ring(c, k, color):
    """An ember frame laid over the front card's white border, reaching a
    little past it. Where it reaches below the card image, its own image is
    taller by the same amount at both ends and stays centred on the same
    point."""
    stroke = c["ringWidth"] * k
    out = stroke - c["border"] * k
    extra = max(0, (c["top"] + c["card"]) * k + out + k - c["height"] * k)
    extra = int(-(-extra // SS) * SS)  # whole px after the downscale
    W, H = int(c["width"] * k), int(c["height"] * k + 2 * extra)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x0 = W / 2 - c["card"] * k / 2 - out
    y0 = extra + c["top"] * k - out
    x1 = W / 2 + c["card"] * k / 2 + out
    y1 = extra + (c["top"] + c["card"]) * k + out
    ImageDraw.Draw(img).rounded_rectangle(
        (x0, y0, x1, y1), c["radius"] * k + out, outline=color, width=int(round(stroke))
    )
    return img


def save(img, path, scale):
    W, H = img.width // SS, img.height // SS
    img.resize((W, H), Image.LANCZOS).save(path, "WEBP", quality=82, method=6)


def main():
    job = json.load(open(sys.argv[1], encoding="utf8"))
    c, scale = job["card"], job["scale"]
    k = scale * SS
    for item in job["items"]:
        save(compose(item, c, k), item["out"], scale)
    color = tuple(int(job["ringColor"][i : i + 2], 16) for i in (1, 3, 5)) + (255,)
    save(ring(c, k, color), job["ringOut"], scale)
    print(f"{len(job['items'])} cards + ring")


if __name__ == "__main__":
    main()
