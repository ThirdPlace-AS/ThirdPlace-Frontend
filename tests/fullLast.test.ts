// User 2026-12-26 («Full ones last»): experiences with no free spots come
// after the open ones in the map list, Søk and Sveip, each part in its own
// order. Nothing is hidden.
import { describe, expect, it } from "@jest/globals";

import { DEFAULT_FILTERS } from "@/components/map/services/mapFilters";
import { orderItems } from "@/components/map/services/mapFixtureAdapter";
import { searchFixtures } from "@/components/map/services/mapSearch";
import type { DiscoveryItem } from "@/components/map/types/mapPresentation";
import { deckFor } from "@/components/swipe/deckItems";
import { experienceById, experiences } from "@/fixtures";
import { isFull } from "@/lib/going";

const item = (
  id: string,
  distanceM: number,
  full?: boolean,
): DiscoveryItem => ({
  markerId: `experience:${id}`,
  kind: "experience",
  id,
  coord: [10.75, 59.91],
  category: "Opplevelse",
  title: id,
  subtitle: "",
  distanceM,
  full,
});

/** True when no full experience comes before an open one. */
function fullAfterOpen(ids: readonly string[]): boolean {
  let seenFull = false;
  for (const id of ids) {
    const e = experienceById(id);
    if (!e) continue;
    if (isFull(e)) seenFull = true;
    else if (seenFull) return false;
  }
  return true;
}

describe("full experiences last", () => {
  it("isFull reads free spots", () => {
    expect(isFull({ capacity: 10, going: 10 })).toBe(true);
    expect(isFull({ capacity: 10, going: 9 })).toBe(false);
  });

  it("orderItems puts full ones after open ones, nearest first in each", () => {
    const out = orderItems(
      [
        item("a", 100, true),
        item("b", 300),
        item("c", 50, true),
        item("d", 200),
      ],
      "forYou",
      null,
    );
    expect(out.map((i) => i.id)).toEqual(["d", "b", "c", "a"]);
  });

  it("does so under a rating sort too", () => {
    const a = { ...item("a", 100, true), rating: 5 };
    const b = { ...item("b", 100), rating: 3 };
    expect(orderItems([a, b], "forYou", "best").map((i) => i.id)).toEqual([
      "b",
      "a",
    ]);
  });

  it("the fixtures have full and open experiences", () => {
    expect(experiences.some(isFull)).toBe(true);
    expect(experiences.some((e) => !isFull(e))).toBe(true);
  });

  it("Søk lists full experiences after open ones", () => {
    let sawFull = false;
    // A full one's own interest word brings it and its open neighbours in.
    const fullOnes = experiences.filter(isFull).slice(0, 5);
    const words = fullOnes.map((e) => e.title.split(" ")[0]!);
    for (const q of ["kaffe", "tur", "kurs", ...words]) {
      const ids = searchFixtures(q).experiences.map((r) => r.id);
      expect(fullAfterOpen(ids)).toBe(true);
      if (ids.some((id) => isFull(experienceById(id)!))) sawFull = true;
    }
    // At least one query reaches a full one, so the order is tested.
    expect(sawFull).toBe(true);
  });

  it("Sveip's experience deck puts full ones last", () => {
    const deck = deckFor(false, DEFAULT_FILTERS);
    const ids = deck.map((d) => d.id);
    expect(fullAfterOpen(ids)).toBe(true);
    expect(ids.some((id) => isFull(experienceById(id)!))).toBe(true);
  });
});
