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

/** Pin sizes (dp) at PIN_ZOOMS: the circle, its ring, the experiences'
 *  white edge outside the ring, and the soft dark edge beyond that. A full
 *  pin is 15 dp across, the size of the basemap's own icons (its transit
 *  badges are about 14 dp; user 2026-12-23, "the same size as the markers
 *  for the mapbox"). It was 33 dp. */
export const PIN_SIZE = {
  radius: [3.5, 6],
  ring: [1, 1.5],
  edge: [0.75, 1],
  shadow: [1.5, 1.5],
} as const;

/** A pin's glyph (dp) and the box it is drawn in. The box is the pin's
 *  collision box, which keeps titles off neighbouring pins, so it is as wide
 *  as the pin with its ring. */
export const PIN_GLYPH = { size: 10, box: 15 } as const;

/** How far under the pin's centre its title starts, in ems of its 13 dp
 *  text: just below the selection ring, so a title never sits on the
 *  selected pin. */
export const PIN_TITLE_OFFSET = 1.1;

/** The selected pin's ember ring at full size (its stroke is drawn outside
 *  its radius), outside both edges. */
export const PIN_SELECTED_RING = { radius: 10, width: 2.5 } as const;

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
 *  centre: the pin itself (half its full width with both edges), its name
 *  below it at the title layer's size (13 dp text starting PIN_TITLE_OFFSET
 *  ems down, Mapbox's default 10 em wrap width), and a gap kept free around
 *  both. A name's width is estimated per character, so a long name takes more
 *  room than a short one. */
export const REVEAL_BOX = {
  pinHalf: 9,
  gap: 3,
  titleTop: 14,
  lineHeight: 16,
  charWidth: 6.5,
  maxTitleWidth: 130,
  maxLines: 2,
} as const;

/** Cluster bubble radius (dp) by how many pins it holds: grows smoothly
 *  with the count instead of stepping (user 2026-11-29, "smoother and more
 *  premium"). */
export const CLUSTER_RADIUS = [
  [2, 11],
  [10, 13],
  [50, 16],
  [200, 20],
] as const;

/** The count inside a cluster bubble (sp) and the bubble's white edge (dp),
 *  scaled with the bubbles when the pins went to the basemap's icon size. */
export const CLUSTER_TEXT = { size: 12, stroke: 2 } as const;

/** Around the bubble: a soft dark shadow like the pins' edge, no halo (user
 *  2026-11-29: "remove the gray around the cluster circle"). Extra radius in
 *  dp. */
export const CLUSTER_SHADOW = { extra: 3, opacity: 0.22, blur: 0.5 } as const;

/** Mapbox style values (expressions where they depend on the feature). */
export function pinPaint(p: PinPalette, darkBasemap: boolean) {
  return {
    pointFill: ["get", "fill"] as unknown as string,
    pointStroke: ["get", "ring"] as unknown as string,
    edge: p.surface,
    shadow: mapPalette.pinShadow ?? p.ink,
    clusterFill: darkBasemap ? p.surface : p.ink,
    clusterStroke: darkBasemap ? p.ink : p.surface,
    clusterText: darkBasemap ? p.ink : p.onInk,
    // Titles: ink on a white halo by day; light on a dark halo at dusk/night.
    labelText: darkBasemap ? (mapPalette.labelLight ?? p.surface) : p.ink,
    labelHalo: darkBasemap ? (mapPalette.labelHaloDark ?? p.ink) : p.surface,
  };
}
