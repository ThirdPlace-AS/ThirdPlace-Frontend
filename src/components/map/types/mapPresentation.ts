// Map presentation models — a layer BETWEEN the MOCK domain fixtures and how the
// map renders them. Nothing here is a canonical contract; it exists so markers,
// clusters, the preview card, and the list all read from one shape.

import type { ItemType } from "../services/itemType";
import type { SheetKind } from "../sheetTypes";

// The six documented discovery modes, in the PDF p5 chip order (For deg ·
// Trending · Live · Utforsk · Lagret); Venner follows off-screen.
export const DISCOVERY_MODES = [
  "forYou",
  "trending",
  "live",
  "explore",
  "saved",
  "friends",
] as const;
export type DiscoveryMode = (typeof DISCOVERY_MODES)[number];

// Norwegian labels for the mode selector.
export const DISCOVERY_MODE_LABELS: Record<DiscoveryMode, string> = {
  forYou: "For deg",
  trending: "Trending",
  live: "Live",
  explore: "Utforsk",
  friends: "Venner",
  saved: "Lagret",
};

// Modes that are NON-PERSONALIZED shells pending a V2.2 contract. They never
// present invented personalization or real friend data (no UI marker since the
// founder decision of 2026-11-06). See docs/map/MAP_BLOCKERS.md (CB-1, CB-2).
export const DEMO_MODES: readonly DiscoveryMode[] = ["forYou", "friends"];

// A single discoverable item projected onto the map. `kind` + `id` decide which
// detail sheet opens; `markerId` is the stable key for selection/rendering.
export type DiscoveryItem = {
  markerId: string; // `${kind}:${id}`
  kind: SheetKind;
  id: string;
  coord: [number, number]; // [lng, lat] — MOCK demo point
  category: string; // drives pin color / icon
  title: string;
  subtitle: string; // distance or time
  meta?: string; // price tier / status / rating
  // Optional richer list fields (MOCK, from fixtures) — the browse list cards
  // surface these; markers/clusters ignore them. Not a canonical contract.
  rating?: number; // MOCK average rating (1–5)
  reviewCount?: number; // MOCK review count
  tags?: string[]; // MOCK vibe / tag chips
  // Phase 19: what the item is (Bedrift … Arrangement), its label ("Festival"
  // for a several-day event) and the named area it sits in.
  type?: ItemType;
  typeLabel?: string;
  area?: string;
  // The catalogue interest the place or experience is for (Phase 19). For
  // deg lists what matches a picked interest first (src/lib/likedInterests.ts).
  interestId?: string;
  // Why For deg lists it early: «Du valgte Klatring» when it matches an
  // interest the person picked (D3). Set only in For deg. Never shown on a
  // card (user 2026-12-18, 0859): the order says it.
  reason?: string;
  // Metres from the person (src/lib/origin.ts) to the place or the meeting
  // point; the lists are nearest first (Phase 19). A Bedrift's or Byrom's
  // browse card shows it after the type ("Bedrift · 1,2 km", 2026-11-09).
  distanceM?: number;
  // An experience's time as written on it ("Lør 12:00"); the browse card
  // shows it after the type (founder 2026-11-08: no area there).
  when?: string;
  // A place open right now (from its hours): the green / red badge on a
  // Bedrift or Byrom photo, an Organisasjon's type line ("· Åpent").
  openNow?: boolean;
  // An experience's price ("250 kr" or "Gratis"); places show none on the
  // browse card (founder 2026-11-08).
  price?: string;
  // An experience with no free spots: lists put it after the open ones,
  // each part in its own order (user 2026-12-26: «Full ones last»).
  full?: boolean;
};

// Result of resolving a discovery mode over the fixtures.
export type ModeResult = {
  items: DiscoveryItem[];
  demo: boolean; // non-personalized shell (DEMO_MODES); no UI marker (2026-11-06)
  note?: string;
  emptyMessage: string;
  /** Lagret: things are saved, but the search or filters hide them all. */
  hiddenBySearch?: boolean;
};

export function markerId(kind: SheetKind, id: string): string {
  return `${kind}:${id}`;
}
