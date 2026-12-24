// The map's experience cards (user 2026-12-24): every fixture experience has
// its card drawn (scripts/build-map-cards.js), and a card takes more room in
// the pin reveal than a round pin.
import { roomFor } from "@/components/map/services/pinReveal";
import { experiences } from "@/fixtures";
import {
  MAP_CARD_RING_NAME,
  MAP_CARDS,
  mapCardImages,
  mapCardName,
} from "@/fixtures/mapCards";

describe("map cards", () => {
  it("has a card for every experience (re-run scripts/build-map-cards.js)", () => {
    const missing = experiences.filter((e) => !mapCardName(e.id));
    expect(missing.map((e) => e.id)).toEqual([]);
    expect(Object.keys(MAP_CARDS).sort()).toEqual(
      experiences.map((e) => e.id).sort(),
    );
  });

  it("registers every card and the ring under the names the layers use", () => {
    const images = mapCardImages();
    expect(images[MAP_CARD_RING_NAME]).toBeDefined();
    for (const e of experiences)
      expect(images[mapCardName(e.id)!]).toBeDefined();
    expect(Object.keys(images)).toHaveLength(experiences.length + 1);
  });

  it("has no card for an id it does not know", () => {
    expect(mapCardName("e-made-in-legg-til")).toBeUndefined();
    expect(mapCardName("toString")).toBeUndefined();
  });

  it("gives a card more room than a round pin, its name lower", () => {
    const pin = roomFor("Morgenkaffe");
    const card = roomFor("Morgenkaffe", true);
    expect(card.half).toBeGreaterThanOrEqual(pin.half);
    expect(card.top).toBeGreaterThan(pin.top);
    expect(card.bottom).toBeGreaterThan(pin.bottom);
  });
});
