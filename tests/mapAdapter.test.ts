import { describe, expect, it } from "@jest/globals";

import {
  applyExperienceFilters,
  applyFilters,
  DEFAULT_FILTERS,
} from "@/components/map/services/mapFilters";
import {
  countResults,
  resultForMode,
} from "@/components/map/services/mapFixtureAdapter";
import { boundsOf } from "@/components/map/services/bounds";
import { liveMoment } from "@/components/map/services/liveNow";
import { markerId } from "@/components/map/types/mapPresentation";
import {
  experienceById,
  experiences,
  places,
  ratingOf,
  reviewsForExperience,
  sessionsFor,
} from "@/fixtures";

const base = { places, query: "", savedIds: [] as string[] };

// Live is what is on now or soon (M5), so its tests pin the moment: ten
// minutes into e1's next session («Morgenkaffe & prat», open).
const e1 = experienceById("e1")!;
const AT_E1 = new Date(sessionsFor(e1)[0]!.start.getTime() + 10 * 60_000);

describe("resultForMode", () => {
  it("explore returns every place and every bookable experience", () => {
    const r = resultForMode({ ...base, mode: "explore" });
    const live = experiences.filter((e) => e.status !== "cancelled");
    expect(r.items).toHaveLength(places.length + live.length);
    expect(r.items.filter((i) => i.kind === "place")).toHaveLength(
      places.length,
    );
    expect(r.items.filter((i) => i.kind === "experience")).toHaveLength(
      live.length,
    );
    expect(r.demo).toBe(false);
  });

  it("experience pins sit at their meeting point", () => {
    const r = resultForMode({ ...base, mode: "explore" });
    for (const e of experiences) {
      const item = r.items.find((i) => i.id === e.id);
      expect(item?.coord).toEqual(e.meetingPoint.coord);
    }
  });

  it.each(["forYou", "trending", "saved"] as const)(
    "%s can hold both places and experiences",
    (mode) => {
      const savedIds = [markerId("place", "p1"), markerId("experience", "e1")];
      const r = resultForMode({ ...base, mode, savedIds });
      expect(r.items.some((i) => i.kind === "place")).toBe(true);
      expect(r.items.some((i) => i.kind === "experience")).toBe(true);
    },
  );

  it("trending sorts places by mock review count desc", () => {
    const r = resultForMode({ ...base, mode: "trending" });
    // Counts are the lengths of each item's review list (no stored counts).
    const reviews = r.items.map((i) => i.reviewCount ?? 0);
    expect(reviews.every((n) => n > 0)).toBe(true);
    // Full experiences after the open items (user 2026-12-26), each part
    // most-reviewed first.
    const cut = r.items.findIndex((i) => i.full);
    const split =
      cut < 0 ? [reviews] : [reviews.slice(0, cut), reviews.slice(cut)];
    if (cut >= 0) expect(r.items.slice(cut).every((i) => i.full)).toBe(true);
    for (const part of split)
      expect([...part].sort((a, b) => b - a)).toEqual(part);
  });

  it("live returns only open/waitlist experiences", () => {
    const r = resultForMode({ ...base, mode: "live" });
    expect(r.items.every((i) => i.kind === "experience")).toBe(true);
    // e3 is "full" and must be excluded.
    expect(r.items.some((i) => i.id === "e3")).toBe(false);
  });

  it("forYou and friends are flagged as demo (shells)", () => {
    const forYou = resultForMode({ ...base, mode: "forYou" });
    const friends = resultForMode({ ...base, mode: "friends" });
    expect(forYou.demo).toBe(true);
    expect(friends.demo).toBe(true);
  });

  it("saved returns only items whose markerId is saved", () => {
    const r = resultForMode({
      ...base,
      mode: "saved",
      savedIds: ["place:p1"],
    });
    expect(r.items).toHaveLength(1);
    expect(r.items[0]?.markerId).toBe("place:p1");
  });

  it("saved is empty when nothing is saved", () => {
    const r = resultForMode({ ...base, mode: "saved" });
    expect(r.items).toHaveLength(0);
  });

  it("live respects the search query", () => {
    const all = resultForMode({ ...base, mode: "live", now: AT_E1 });
    const r = resultForMode({
      ...base,
      mode: "live",
      query: "morgenkaffe",
      now: AT_E1,
    });
    expect(
      r.items.every((i) => i.title.toLowerCase().includes("morgenkaffe")),
    ).toBe(true);
    expect(r.items.length).toBeGreaterThan(0);
    expect(r.items.length).toBeLessThan(all.items.length);
  });

  it("live matches experiences by host and tag, not just title", () => {
    // e1 "Morgenkaffe & prat" — host "Maria M.", tag "Sosialt". Title contains
    // neither term; the shared matcher must still find it.
    const byHost = resultForMode({
      ...base,
      mode: "live",
      query: "maria",
      now: AT_E1,
    });
    expect(byHost.items.some((i) => i.id === "e1")).toBe(true);
    const byTag = resultForMode({
      ...base,
      mode: "live",
      query: "sosialt",
      now: AT_E1,
    });
    expect(byTag.items.some((i) => i.id === "e1")).toBe(true);
  });

  it("live lists only what is on now or within the next hours (M5)", () => {
    const now = AT_E1;
    const r = resultForMode({ ...base, mode: "live", now });
    const e1Item = r.items.find((i) => i.id === "e1");
    // Running: the card and its label say the same thing.
    expect(e1Item?.when).toMatch(/^Pågår til \d\d\.\d\d$/);
    expect(e1Item?.subtitle.endsWith(e1Item.when!)).toBe(true);
    for (const i of r.items) {
      const e = experienceById(i.id)!;
      expect(liveMoment(e, now)).not.toBeNull();
      expect(e.status === "open" || e.status === "waitlist").toBe(true);
    }
    // Every open experience that is not on soon stays out.
    const open = experiences.filter(
      (e) => e.status === "open" || e.status === "waitlist",
    );
    expect(r.items.length).toBeLessThan(open.length);
  });

  it("other lists say the same day word on the card and in its label (M2)", () => {
    const r = resultForMode({ ...base, mode: "explore", now: AT_E1 });
    for (const i of r.items.filter((x) => x.kind === "experience"))
      expect(i.subtitle.endsWith(i.when!)).toBe(true);
  });

  it("Venner keeps every open experience and respects the time filter", () => {
    // Every TimeWindow is populated (fixtures spread across day values): "Helg"
    // holds the waitlist e2; "Denne uka" holds the open e1/e4 (the full e3 is
    // left out). The filter must keep each window's own items and no other
    // window's.
    const helg = resultForMode({ ...base, mode: "friends", time: "Helg" });
    expect(helg.items.some((i) => i.id === "e2")).toBe(true);
    expect(helg.items.some((i) => i.id === "e1")).toBe(false);

    const weekday = resultForMode({
      ...base,
      mode: "friends",
      time: "Denne uka",
    });
    expect(weekday.items.some((i) => i.id === "e1")).toBe(true);
    expect(weekday.items.some((i) => i.id === "e4")).toBe(true);
    expect(weekday.items.some((i) => i.id === "e2")).toBe(false);
    expect(weekday.items.some((i) => i.id === "e3")).toBe(false); // full
  });

  // Controls review 2026-12-24 item 18 (reverses 0104): Lagret goes through the
  // same search and filters as every other mode.
  it("saved shows every saved item when no search or filter is on", () => {
    const r = resultForMode({
      ...base,
      mode: "saved",
      savedIds: ["experience:e3", `place:${places[0]!.id}`],
    });
    const ids = r.items.map((i) => i.id);
    expect(ids).toContain("e3"); // status "full" still shows
    expect(ids).toContain(places[0]!.id);
    expect(r.hiddenBySearch).toBe(false);
  });

  it("saved narrows with the search and filters, and says why it is empty", () => {
    const savedIds = ["experience:e3", `place:${places[0]!.id}`];
    const hidden = resultForMode({
      ...base,
      mode: "saved",
      places: [], // the screen's filtered place list is empty
      query: "finnes-ikke",
      hasSpots: true,
      savedIds,
    });
    expect(hidden.items).toHaveLength(0);
    expect(hidden.hiddenBySearch).toBe(true);
    expect(hidden.emptyMessage).toBe(
      "Ingen av de lagrede passer søket eller filtrene.",
    );

    const spots = resultForMode({
      ...base,
      mode: "saved",
      hasSpots: true,
      savedIds,
    });
    const ids = spots.items.map((i) => i.id);
    expect(ids).not.toContain("e3"); // full: Ledige plasser drops it
    expect(ids).toContain(places[0]!.id);

    const none = resultForMode({ ...base, mode: "saved" });
    expect(none.hiddenBySearch).toBe(false);
    expect(none.emptyMessage).toBe("Du har ikke lagret noe ennå.");
  });
});

describe("countResults (Filtre footer = list, benchmark F11)", () => {
  const base = { allPlaces: places, query: "", savedIds: [] as string[] };

  it("Live follows Ledige plasser, which the old places-only count ignored", () => {
    const now = AT_E1;
    const all = countResults({
      ...base,
      mode: "live",
      filters: DEFAULT_FILTERS,
      now,
    });
    const withSpots = countResults({
      ...base,
      mode: "live",
      filters: { ...DEFAULT_FILTERS, hasSpots: true },
      now,
    });
    const expected = experiences.filter(
      (e) =>
        (e.status === "open" || e.status === "waitlist") &&
        e.capacity - e.going > 0 &&
        liveMoment(e, now) !== null,
    ).length;
    expect(expected).toBeGreaterThan(0);
    // The footer counts what the list shows.
    expect(all).toBe(
      resultForMode({ ...base, places, mode: "live", now }).items.length,
    );
    expect(withSpots).toBe(expected);
    expect(withSpots).toBeLessThanOrEqual(all);
  });

  it("For deg counts the filtered places plus the experiences", () => {
    // Experiences go through the same filters as places (H5c), so the
    // rating floor applies to them too, scored from their own reviews.
    const filters = { ...DEFAULT_FILTERS, minRating: 4.5 };
    const kept = applyExperienceFilters(experiences, "", filters).filter(
      (e) => e.status !== "cancelled",
    );
    expect(countResults({ ...base, mode: "forYou", filters })).toBe(
      applyFilters(places, "", filters).length + kept.length,
    );
    // An experience rated under the floor drops out of the count.
    const below = experiences.find((e) => {
      const { score, count } = ratingOf(reviewsForExperience(e.id));
      return e.status !== "cancelled" && count > 0 && score < 4.5;
    });
    expect(below).toBeDefined();
    expect(kept.map((e) => e.id)).not.toContain(below!.id);
  });

  it("equals the list the screen renders for every mode", () => {
    const filters = { ...DEFAULT_FILTERS, time: "I dag" as const };
    for (const mode of [
      "forYou",
      "trending",
      "live",
      "explore",
      "saved",
      "friends",
    ] as const) {
      const list = resultForMode({
        mode,
        places: applyFilters(places, "", filters),
        query: "",
        savedIds: [],
        time: filters.time,
        hasSpots: filters.hasSpots,
      }).items.length;
      expect(countResults({ ...base, mode, filters })).toBe(list);
    }
  });
});

describe("boundsOf (first map view fits every pin)", () => {
  it("spans every place and meeting point", () => {
    const r = resultForMode({ ...base, mode: "forYou" });
    const b = boundsOf(r.items.map((i) => i.coord))!;
    const [[maxLng, maxLat], [minLng, minLat]] = b;
    for (const i of r.items) {
      expect(i.coord[0]).toBeGreaterThanOrEqual(minLng);
      expect(i.coord[0]).toBeLessThanOrEqual(maxLng);
      expect(i.coord[1]).toBeGreaterThanOrEqual(minLat);
      expect(i.coord[1]).toBeLessThanOrEqual(maxLat);
    }
  });

  it("needs at least two points", () => {
    expect(boundsOf([[10.7, 59.9]])).toBeNull();
  });
});
