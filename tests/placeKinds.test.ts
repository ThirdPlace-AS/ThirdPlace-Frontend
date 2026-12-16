// Critique 2026-12-16, slice 6: Sted's «Flere kategorier» lists kinds of
// place from the catalogue's businesses and city spaces, not interests.
import { describe, expect, it } from "@jest/globals";

import { PLACE_CATEGORIES, placeKinds } from "@/features/add/placeKinds";
import { places } from "@/fixtures";

describe("placeKinds", () => {
  it("holds the six tiles and the catalogue's kinds of place, A–Å", () => {
    const kinds = placeKinds();
    for (const tile of PLACE_CATEGORIES) expect(kinds).toContain(tile);
    expect(kinds).toEqual(expect.arrayContaining(["Bakeri", "Torg", "Park"]));
    expect([...kinds].sort((a, b) => a.localeCompare(b, "nb"))).toEqual(kinds);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it("leaves out an organisation's kind (a club is not a place)", () => {
    const orgOnly = places
      .filter((p) => p.kind === "organisasjon")
      .map((p) => p.category)
      .filter(
        (c) =>
          !places.some((p) => p.kind !== "organisasjon" && p.category === c),
      );
    expect(orgOnly.length).toBeGreaterThan(0);
    for (const c of orgOnly) expect(placeKinds()).not.toContain(c);
  });
});
