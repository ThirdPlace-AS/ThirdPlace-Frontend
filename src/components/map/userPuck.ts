// The user's location marker (Phase 11 G8, founder 2026-11-06: "the user's
// icon needs to look the same even when the map changes"; restyled
// 2026-12-25 after the user's reference shot, matched to it in our colour
// 2026-12-26): an ember dot in a white ring a quarter of the marker's radius
// wide and, when a heading is known, a small cap just off the ring that turns
// with the phone: ember inside a white outline, a hair of map between it and
// the ring (PuckWedge). Fixed colours (never the app theme or the basemap
// preset); the native layers are fully emissive so dawn/day/dusk/night
// presets cannot dim them.
import { palette } from "@/theme";

const light = palette.light as unknown as Record<
  "surface" | "scrim" | "ember",
  string
>;

export const USER_PUCK = {
  // Our colour (user 2026-12-26: «in our color»): ember, the text-less pink.
  dot: light.ember,
  ring: light.surface,
  /** A faint dark edge under the ring, so the white reads on a light map
   *  (on a dark map it does not show, as in the reference). */
  edge: light.scrim,
  edgeOpacity: 0.18,
  dotRadius: 8.5,
  ringWidth: 3,
  /** The heading image's square box (dp), centred on the dot. */
  wedgeBox: 44,
  /** Zoom the locate button flies to (street level). */
  locateZoom: 15,
} as const;

/** The ring's outer radius. */
export const PUCK_OUTER = USER_PUCK.dotRadius + USER_PUCK.ringWidth;
