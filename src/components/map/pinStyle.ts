// Map pin paint. Phase 7 (review M20) made pins calm: white places, ink
// experiences, ember only for the selection ring. Since 2026-11-11 (user: "the
// colors need to change too"; "familiar map colours") a pin's fill is its pin
// group, what it is (services/pinGroup.ts: a place by its kind, an experience
// by its activity; colours in tokens.js `mapPalette`, never pink or red); the
// ring tells the kind (places white, experiences ink, wrapped in a thin white
// edge so the ink ring shows on night maps); every pin has a soft dark edge so
// light fills stand off pale map areas; the selected pin keeps the pink ring.
// Pin titles turn light with a dark halo on dusk/night basemaps. Pure, so both
// renderers (Mapbox + SoftMap) and the tests share it.
import { mapPalette } from "@/theme";

import {
  PIN_GROUP_TONE,
  pinGroupFill,
  pinGroupFor,
  type PinGroup,
} from "./services/pinGroup";
import type { DiscoveryItem } from "./types/mapPresentation";

/** Category every experience marker carries (see mapFixtureAdapter). */
export const EXPERIENCE_CATEGORY = "Opplevelse";

export type PinPalette = { ink: string; surface: string; onInk: string };

export function isExperience(category: string): boolean {
  return category === EXPERIENCE_CATEGORY;
}

/** Per-marker paint: fill by pin group, ring by kind, glyph tone by
 *  contrast; `edge` is the experiences' white edge outside their ink ring. */
export function markerPaint(
  item: Pick<DiscoveryItem, "kind" | "id"> & { category?: string },
  p: PinPalette,
): {
  group: PinGroup;
  fill: string;
  ring: string;
  edge: string | null;
  glyph: string;
  glyphTone: "light" | "dark";
} {
  const group = pinGroupFor(item);
  const glyphTone = PIN_GROUP_TONE[group];
  const experience = item.kind === "experience";
  return {
    group,
    fill: pinGroupFill(group),
    ring: experience ? p.ink : p.surface,
    edge: experience ? p.surface : null,
    glyph: glyphTone === "light" ? p.surface : p.ink,
    glyphTone,
  };
}

/** The zoom levels the pin sizes below interpolate between: small dots
 *  across Akershus at 8, full pins from 11. */
export const PIN_ZOOMS = [8, 11] as const;

/** Glyphs and titles fade in across this zoom range as the pins reach full
 *  size, following the pinch frame by frame (they switched on at once at zoom
 *  11 before, 0967). */
export const PIN_DETAIL_ZOOMS = [10.5, 11] as const;

/** Pin sizes (dp) at PIN_ZOOMS: the circle, its ring, the experiences'
 *  white edge outside the ring, and the soft dark edge beyond that. A full
 *  pin is 26 dp across (user 2026-12-23 put 33 dp back after trying 15 dp,
 *  the basemap's icon size, in 0950; 2026-12-24 «a lil smaller» twice: 29,
 *  then 26). */
export const PIN_SIZE = {
  radius: [6, 10.5],
  ring: [1.5, 2.5],
  edge: [1, 1.5],
  shadow: [2.5, 3],
} as const;

/** A pin's glyph (dp) and the box it is drawn in. The box is the pin's
 *  collision box, which keeps titles off neighbouring pins, so it is as wide
 *  as the pin circle. */
export const PIN_GLYPH = { size: 12, box: 21 } as const;

/** How far under the pin's centre its title starts, in ems of its 13 dp
 *  text: just below the selection ring, so a title never sits on the
 *  selected pin. */
export const PIN_TITLE_OFFSET = 1.55;

/** The selected pin's ember ring at full size (its stroke is drawn outside
 *  its radius), outside both edges. */
export const PIN_SELECTED_RING = { radius: 15.5, width: 3 } as const;

/** The soft dark edge's look. */
export const PIN_SHADOW = { opacity: 0.25, blur: 0.35 } as const;

type Pair = readonly [number, number];
const sum = (...pairs: Pair[]): [number, number] => [
  pairs.reduce((s, v) => s + v[0], 0),
  pairs.reduce((s, v) => s + v[1], 0),
];

/** Radii (dp, at PIN_ZOOMS) of the two edge layers drawn under the pins:
 *  the white edge's circle reaches the ring's outside (its stroke is the
 *  edge), the shadow reaches past the white edge. */
export const PIN_EDGE_RADIUS: { edge: Pair; shadow: Pair } = {
  edge: sum(PIN_SIZE.radius, PIN_SIZE.ring),
  shadow: sum(PIN_SIZE.radius, PIN_SIZE.ring, PIN_SIZE.edge, PIN_SIZE.shadow),
};

/** The room a pin needs to show (services/pinReveal.ts), in dp around its
 *  centre: the pin itself (half its width with the white edge), its name
 *  below it at the title layer's size (13 dp text starting PIN_TITLE_OFFSET
 *  ems down, Mapbox's default 10 em wrap width), and a gap kept free around
 *  both. A name's width is estimated per character, so a long name takes more
 *  room than a short one. */
export const REVEAL_BOX = {
  pinHalf: 14.5,
  gap: 3,
  titleTop: 20,
  lineHeight: 16,
  charWidth: 6.5,
  maxTitleWidth: 130,
  maxLines: 2,
} as const;

/**
 * An experience's pin from street zoom (user 2026-12-24, after a picture of
 * an events map): its photo as a small card with a white border, two of its
 * other photos fanned behind it, its name under it; no count. The map draws
 * it as one image (dp): `width` × `height`, centred on the experience's
 * point and cut at the front card's shadow, so the front card (`card` square
 * with its border, its top `top` down) sits a little below the point and the
 * name right under the image (Mapbox keeps a name off its own icon's box,
 * transparent edges included); the cards behind are turned ±`tilt` degrees,
 * `spread` to each side and `lift` higher. On the selected card the white
 * border turns ember: a frame `ringWidth` wide laid over the border, so it
 * reaches `ringWidth - border` past it (user 2026-12-25: the ring outside a
 * white gap read clunky against the fanned cards). Drawn by
 * scripts/build-map-cards.js; an experience with no card keeps the round pin.
 */
export const EXP_CARD = {
  width: 64,
  height: 53,
  card: 42,
  top: 9,
  border: 2.5,
  radius: 9,
  tilt: 9,
  spread: 7,
  lift: 6,
  ringWidth: 3.5,
} as const;

/** The selected card (and its pin) is drawn this much larger, as Google Maps
 *  and Airbnb lift the pin you picked. */
export const SELECTED_SCALE = 1.15;

/** An experience card's size across PIN_ZOOMS: half size across Akershus,
 *  full from zoom 11 (as the round pins grow). */
export const EXP_CARD_SIZE = [0.5, 1] as const;

/** Where an experience card's name starts under its centre (dp): just below
 *  its image. */
const EXP_TITLE_TOP = EXP_CARD.height / 2 + 5;

/** The same in ems of the 13 dp title (Mapbox's text offset). */
export const EXP_TITLE_OFFSET = EXP_TITLE_TOP / 13;

/** The selected card's name, under its larger image. */
export const EXP_SELECTED_TITLE_OFFSET =
  ((EXP_CARD.height / 2) * SELECTED_SCALE + 5) / 13;

/** The room an experience card takes (services/pinReveal.ts): half its
 *  image's width, its top above the anchor, and where its name starts. */
export const REVEAL_CARD = {
  half: EXP_CARD.width / 2,
  top: EXP_CARD.height / 2,
  titleTop: EXP_TITLE_TOP,
} as const;

/** A search result with no room for its pin (services/pinReveal.ts) is a
 *  small dot in its pin group's colour with a white edge, as Google Maps
 *  draws its lesser results (dp). */
export const PIN_DOT = { radius: 3.5, edge: 1 } as const;

/** Mapbox style values (expressions where they depend on the feature). */
export function pinPaint(p: PinPalette, darkBasemap: boolean) {
  return {
    pointFill: ["get", "fill"] as unknown as string,
    pointStroke: ["get", "ring"] as unknown as string,
    edge: p.surface,
    shadow: mapPalette.pinShadow ?? p.ink,
    // Titles: ink on a white halo by day; light on a dark halo at dusk/night.
    labelText: darkBasemap ? (mapPalette.labelLight ?? p.surface) : p.ink,
    labelHalo: darkBasemap ? (mapPalette.labelHaloDark ?? p.ink) : p.surface,
  };
}
