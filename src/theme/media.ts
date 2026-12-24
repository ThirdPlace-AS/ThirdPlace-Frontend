// Media palette (docs/design/DESIGN_SYSTEM.md §3) — colours for UI that sits
// ON photos/video (swipe deck, photo viewer, full-bleed cards). Deliberately
// scheme-independent: a dark glass button over a photo looks the same in light
// and dark mode. Use these instead of rgba()/hex literals in media surfaces.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { palette } = require("./tokens.js") as {
  palette: { light: { ink: string; ember: string } };
};

export const media = {
  /** Solid dark base behind media (expanded card, photo viewer). */
  base: "#141618",
  /** Sveip's deck and the card's solid foot under the action row (measured
   *  on the reference, 2026-11-18). */
  deck: "#0E0F12",
  /** Photo placeholder while an image loads. */
  placeholder: "#3A3A3A",
  /** Dark sheet floating over media. */
  sheet: "rgba(14,16,18,0.96)",
  /** Translucent dark glass control (resting / pressed). */
  glass: "rgba(20,22,24,0.55)",
  glassPressed: "rgba(20,22,24,0.72)",
  /** Opaque action disc on the swipe card's dark footer (resting / pressed). */
  disc: "#2A2C2F",
  discPressed: "#36393D",
  /** Black scrims for legibility over photos. */
  scrimSoft: "rgba(0,0,0,0.35)",
  scrim: "rgba(0,0,0,0.5)",
  scrimStrong: "rgba(0,0,0,0.6)",
  /** Text shadow for labels over photos. */
  textShadow: "rgba(0,0,0,0.45)",
  /** Light fills/hairlines over dark media. */
  fillSubtle: "rgba(255,255,255,0.12)",
  hairline: "rgba(255,255,255,0.12)",
  hairlineStrong: "rgba(255,255,255,0.25)",
  /** Light surface over media (e.g. a committed "save" disc). */
  surface: "rgba(255,255,255,0.92)",
  /** Content over media. */
  onMedia: "#FFFFFF",
  onMediaMuted: "rgba(255,255,255,0.4)",
  /** A glyph that can't be used right now (Sveip's rewind with nothing to
   *  undo): ~#716A6C on the disc, as measured on the reference. */
  onMediaDisabled: "rgba(255,255,255,0.3)",
  /** Dark glyph when the control sits on a light fill. */
  inkOnLight: palette.light.ink,
  /** Brand ember (like/join) — same in every scheme. */
  ember: palette.light.ember,
  /** Flash overlays (swipe commit wash). */
  black: "#000000",
  white: "#FFFFFF",
  /** Behind the status bar on the map, so its clock and icons read over
   *  streets and labels (0598): a white fade on the day map (dark icons), a
   *  black one on the night map (light icons). */
  statusFadeDay: ["rgba(255,255,255,0.85)", "rgba(255,255,255,0)"] as const,
  statusFadeNight: ["rgba(0,0,0,0.5)", "rgba(0,0,0,0)"] as const,
  /** A profile cover's top, under the status bar and the page's white bar
   *  (← @handle •••), so they read over a bright photo (design review
   *  2026-12-19, 0885): dark through the bar, clear below it. */
  coverTopFade: [
    "rgba(0,0,0,0.6)",
    "rgba(0,0,0,0.45)",
    "rgba(0,0,0,0)",
  ] as const,
  /** Where coverTopFade's stops sit: dark down to the bar's foot (white
   *  over a white photo still reaches 3 : 1 at 0.45), then clear. */
  coverTopFadeAt: [0, 0.75, 1] as const,
  /** A photo card's foot, so white text reads over any photo (Profil's
   *  Neste plan, 2026-12-19): clear at the top, dark under the words. */
  photoFoot: ["rgba(0,0,0,0)", "rgba(0,0,0,0.2)", "rgba(0,0,0,0.7)"] as const,
  /** The onboarding stack card's name over its photo: darker than photoFoot,
   *  the name is large and sits low (0983, was literals in StackDeck). */
  nameFoot: ["rgba(0,0,0,0)", "rgba(0,0,0,0.45)", "rgba(0,0,0,0.75)"] as const,
  /** A light shade from a photo's top edge, under pills drawn there. */
  topFade: ["rgba(0,0,0,0.3)", "rgba(0,0,0,0)"] as const,
  /** An interest tile's foot in the onboarding prototype's warm photo ink
   *  (26, 15, 8), so its label reads over any photo. */
  tileFoot: ["rgba(26,15,8,0)", "rgba(26,15,8,0.76)"] as const,
  /** Swipe card foot: the photo fades into `deck`, which then stays solid
   *  down behind the action row (the shadow is the card's, not a panel's). */
  gradientFoot: [
    "rgba(14,15,18,0)",
    "rgba(14,15,18,0.3)",
    "rgba(14,15,18,0.7)",
    "#0E0F12",
    "#0E0F12",
  ] as const,
} as const;

/** How much of the photo's brightness the head band keeps (the reference
 *  measured 0.56–0.63 per channel on three photos, 2026-11-18; lightened to
 *  0.78 at the user's word, 2026-11-21, so more of the photo shows). */
const HEAD_BAND_KEEP = 0.78;

/** The brightest the head band may be: white text on it stays at 4.5:1
 *  (HIG review PHONE-06, 0839: the Sveip tabs read about 3:1 on a light
 *  brown photo top). Darker photos keep their own colour. */
const HEAD_BAND_MAX_LUMINANCE = 1.05 / 4.5 - 0.05;

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an sRGB colour (0–255 channels). */
export function luminanceOf(r: number, g: number, b: number) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Swipe card head band: solid in the shown photo's own colour, darkened,
 *  behind the status bar and the filter bar, then fading into the photo
 *  (user 2026-11-18). `tint` is the photo's top colour (#rrggbb); without one
 *  the band takes the deck colour. Three stops: solid, solid, clear. */
export function headBandColors(
  tint: string | undefined,
): readonly [string, string, string] {
  const m = tint
    ? /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(tint)
    : null;
  let [r, g, b] = m
    ? [m[1], m[2], m[3]].map((h) =>
        Math.round(parseInt(h ?? "0", 16) * HEAD_BAND_KEEP),
      )
    : [14, 15, 18];
  // Darken a bright band step by step until white reads on it.
  let k = 1;
  while (
    luminanceOf((r ?? 0) * k, (g ?? 0) * k, (b ?? 0) * k) >
    HEAD_BAND_MAX_LUMINANCE
  )
    k -= 0.02;
  [r, g, b] = [r, g, b].map((v) => Math.round((v ?? 0) * k));
  const solid = `rgb(${r},${g},${b})`;
  return [solid, solid, `rgba(${r},${g},${b},0)`] as const;
}
