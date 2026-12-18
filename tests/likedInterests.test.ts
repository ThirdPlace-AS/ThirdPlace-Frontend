import { describe, expect, it } from "@jest/globals";
import fs from "fs";
import path from "path";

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

  it("never says why on a card (user 2026-12-18, 0859)", () => {
    for (const mode of ["forYou", "explore"] as const) {
      const deck = deckForMode(
        mode,
        DEFAULT_FILTERS,
        [],
        undefined,
        new Set(["kaffe"]),
      );
      expect(deck.items.length).toBeGreaterThan(0);
      expect(
        deck.items.some((c) => c.lines.some((l) => /Du valgte/.test(l.text))),
      ).toBe(false);
    }
    const root = path.join(__dirname, "..");
    for (const f of [
      "src/components/map/MapBrowseSheet.tsx",
      "src/features/onboarding/steps/findSteps.tsx",
    ]) {
      const src = fs.readFileSync(path.join(root, f), "utf8");
      expect(src).not.toMatch(/item\.reason|Du valgte/);
    }
  });
});
