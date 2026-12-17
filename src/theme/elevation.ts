// Elevation — the only place shadows are defined (docs/design/DESIGN_SYSTEM.md §3).
// Uses the cross-platform `boxShadow` style (RN ≥ 0.76, new architecture), so iOS
// and Android render the same layered soft shadow. Read it with `useElevation()`
// (the tier follows the theme) and spread the level into `style`.
import type { ViewStyle } from "react-native";

import { useScheme, type Scheme } from "./scheme";

export type ElevationLevel = "e0" | "card" | "e1" | "e2" | "e3";
export type Elevation = Record<ElevationLevel, Pick<ViewStyle, "boxShadow">>;

// One shadow tier, shadcn.io's Airbnb DESIGN.md (user 2026-11-15): a hairline
// ring, a soft near shadow and a slightly deeper one. The e1–e3 names stay so
// callers keep their meaning; they all render the same tier.
const LIGHT_TIER: Pick<ViewStyle, "boxShadow"> = {
  boxShadow:
    "0px 0px 0px 1px rgba(0, 0, 0, 0.02), 0px 2px 6px rgba(0, 0, 0, 0.04), 0px 4px 8px rgba(0, 0, 0, 0.1)",
};

// Dark mode has no shadows (user 2026-12-13, 0745: "Remove the shadow from
// dark mode"), over 0558/0597/0599's dark tier: every level is flat there and
// a raised surface keeps its `line` hairline (useRaisedEdge) as its edge.
const FLAT: Pick<ViewStyle, "boxShadow"> = {};

// In light a card inside a page or sheet keeps its lift like the floating
// levels; the separate `card` level stays so callers keep their meaning.
function tiers(
  tier: Pick<ViewStyle, "boxShadow">,
  card: Pick<ViewStyle, "boxShadow">,
): Elevation {
  return {
    /** Flat — most content on the background. */
    e0: {},
    /** A card or control inside a page or sheet (Filtre's cards, the host
     *  card, a slider thumb): lifted in light, flat in dark. */
    card,
    /** Cards floating on imagery or the map. */
    e1: tier,
    /** Floating controls: search pill, map buttons, FAB. */
    e2: tier,
    /** Sheets, modals, toasts. */
    e3: tier,
  };
}

const ELEVATION: Record<Scheme, Elevation> = {
  light: tiers(LIGHT_TIER, LIGHT_TIER),
  dark: tiers(FLAT, FLAT),
};

/** The shadows for a scheme (outside React, e.g. a test). */
export function elevationFor(scheme: Scheme): Elevation {
  return ELEVATION[scheme];
}

/** The shadows for the active theme. Stable objects per scheme. */
export function useElevation(): Elevation {
  return ELEVATION[useScheme()];
}

/** A soft dark halo for small marks drawn on a photo (the gallery's dots),
 *  so a white dot shows on a bright picture too (HIG review PAGES-10). The
 *  photo is the same in both themes, so the halo is too. */
export const ON_MEDIA_HALO: Pick<ViewStyle, "boxShadow"> = {
  boxShadow: "0px 0px 3px rgba(0, 0, 0, 0.45)",
};

/**
 * The edge of a raised card (Airbnb light frames, 2026-11-26): in light the
 * shadow alone lifts it, so no border; dark has no shadows (0745), so the
 * hairline border is the card's edge there.
 * Pair with `useElevation().e1`/`e2`.
 */
export function useRaisedEdge(): string {
  return useScheme() === "dark" ? "border border-line" : "";
}
