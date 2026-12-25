// The user's location marker (Phase 11 G8, founder 2026-11-06: "the user's
// icon needs to look the same even when the map changes"; restyled
// 2026-12-25 after the user's reference shot): a blue dot in a thick white
// ring over a soft dark edge and, when a heading is known, a small white cap on
// the ring's edge that turns with the phone (PuckWedge). Fixed colours
// (never the app theme or the basemap preset); the native layers are fully
// emissive so dawn/day/dusk/night presets cannot dim them.
import { palette } from "@/theme";

const light = palette.light as unknown as Record<"surface" | "scrim", string>;

export const USER_PUCK = {
  // The familiar location blue of map apps, kept out of the app palette:
  // it marks only you on the map. hex-ok: the puck's own fixed colour.
  dot: "#1A5CFF",
  ring: light.surface,
  /** A soft dark edge under the ring, so the white reads on a light map. */
  edge: light.scrim,
  edgeOpacity: 0.28,
  dotRadius: 8,
  ringWidth: 3.5,
  /** The heading image's square box (dp), centred on the dot. */
  wedgeBox: 44,
  /** Zoom the locate button flies to (street level). */
  locateZoom: 15,
} as const;

/** The ring's outer radius. */
export const PUCK_OUTER = USER_PUCK.dotRadius + USER_PUCK.ringWidth;
