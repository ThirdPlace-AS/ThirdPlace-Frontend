// An experience's map pin as a photo card (user 2026-12-24): drawn ahead of
// time from its photos (scripts/build-map-cards.js), since Mapbox cannot round
// or frame a photo. MOCK demo art.
//
// BLOCKED_CONTRACT_GAP: real experiences need their card from the server (a
// small framed thumbnail per experience, or its cover URL for the app to
// frame), and no media contract names one yet. An experience with no card,
// such as one made in Legg til, keeps the round pin.

import { MAP_CARD_RING, MAP_CARD_SCALE, MAP_CARDS } from "./mapCards.generated";

/** The map image name of an experience's card, or undefined if it has none. */
export function mapCardName(experienceId: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(MAP_CARDS, experienceId)
    ? `card:${experienceId}`
    : undefined;
}

/** The selected card's ember ring. */
export const MAP_CARD_RING_NAME = "card-ring";

/** Every card and the ring, keyed by map image name, for Mapbox's Images. */
export function mapCardImages(): Record<
  string,
  { image: number; scale: number }
> {
  const out: Record<string, { image: number; scale: number }> = {
    [MAP_CARD_RING_NAME]: { image: MAP_CARD_RING, scale: MAP_CARD_SCALE },
  };
  for (const [id, image] of Object.entries(MAP_CARDS))
    out[`card:${id}`] = { image, scale: MAP_CARD_SCALE };
  return out;
}

export { MAP_CARDS };
