import { describe, expect, it } from "@jest/globals";

import { deckForMode } from "@/components/swipe/deckItems";
import { DEFAULT_FILTERS } from "@/components/map/services/mapFilters";
import {
  orderItems,
  resultForMode,
} from "@/components/map/services/mapFixtureAdapter";
import type { DiscoveryItem } from "@/components/map/types/mapPresentation";
import { places } from "@/fixtures";
import { likedInterestIds } from "@/lib/likedInterests";

// D3 (founder 2026-11-29): For deg lists what matches a picked interest
// first, each group nearest first; nothing hidden, nothing scored.

const item = (id: string, distanceM: number, interestId?: string) =>
  ({
    markerId: `place:${id}`,
    kind: "place",
    id,
    coord: [0, 0],
    category: "x",
    title: id,
    subtitle: "",
    distanceM,
    interestId,
  }) as DiscoveryItem;

const items = [
  item("near-other", 100, "kaffe"),
  item("far-liked", 900, "klatring"),
  item("mid-liked", 500, "klatring"),
  item("no-interest", 50),
];
const liked = new Set(["klatring"]);

describe("interest-first order (D3)", () => {
  it("lists For deg matches first, each group nearest first", () => {
    expect(orderItems(items, "forYou", null, liked).map((i) => i.id)).toEqual([
      "mid-liked",
      "far-liked",
      "no-interest",
      "near-other",
    ]);
  });

  it("keeps nearest first without picks, in other modes and with a sort", () => {
    const nearest = ["no-interest", "near-other", "mid-liked", "far-liked"];
    expect(orderItems(items, "forYou", null).map((i) => i.id)).toEqual(nearest);
    expect(
      orderItems(items, "forYou", null, new Set()).map((i) => i.id),
    ).toEqual(nearest);
    expect(orderItems(items, "explore", null, liked).map((i) => i.id)).toEqual(
      nearest,
    );
    expect(
      orderItems(items, "forYou", "best", liked).map((i) => i.id).length,
    ).toBe(4);
  });

  it("resolves labels to catalogue ids, older labels too, unknown ignored", () => {
    const ids = likedInterestIds(["Kaffe", "ikke en interesse"]);
    expect([...ids]).toEqual(["kaffe"]);
    expect(likedInterestIds([]).size).toBe(0);
  });

  it("hides nothing and says why a match comes early", () => {
    const base = resultForMode({
      mode: "forYou",
      places,
      query: "",
      savedIds: [],
    });
    const picked = resultForMode({
      mode: "forYou",
      places,
      query: "",
      savedIds: [],
      liked: new Set(["kaffe"]),
    });
    expect(picked.items).toHaveLength(base.items.length);
    const firstUnmatched = picked.items.findIndex((i) => !i.reason);
    expect(firstUnmatched).toBeGreaterThan(0);
    expect(picked.items.slice(firstUnmatched).some((i) => i.reason)).toBe(
      false,
    );
    expect(picked.items[0]!.reason).toBe("Du valgte Kaffe");
    expect(base.items.some((i) => i.reason)).toBe(false);
  });

  it("puts the reason first on Sveip's For deg cards only", () => {
    const deck = deckForMode(
      "forYou",
      DEFAULT_FILTERS,
      [],
      undefined,
      new Set(["kaffe"]),
    );
    expect(deck.items[0]!.lines[0]!.text).toBe("Du valgte Kaffe");
    const explore = deckForMode(
      "explore",
      DEFAULT_FILTERS,
      [],
      undefined,
      new Set(["kaffe"]),
    );
    expect(
      explore.items.some((c) => c.lines[0]!.text.startsWith("Du valgte")),
    ).toBe(false);
  });
});
