import { places } from "@/fixtures";
import { interestById } from "@/fixtures/catalog/interests";
import { coverForPlace } from "@/fixtures/images";
import {
  findOrigin,
  KINDS,
  payoff,
  STACK_SIZE,
  stackItems,
} from "@/features/onboarding/find/places";
import { distanceFromOrigin } from "@/lib/origin";

const kindOf = (interestId: string) => interestById(interestId)?.category;

describe("onboarding stack (spec O68)", () => {
  const origin = findOrigin("Grünerløkka");

  it("takes every card from the kinds picked when they hold five", () => {
    const picked = ["kafe", "natur"];
    const items = stackItems(picked, origin);
    expect(items).toHaveLength(STACK_SIZE);
    for (const p of items) expect(picked).toContain(kindOf(p.interestId));
  });

  it("goes round the kinds picked in the order picked", () => {
    const items = stackItems(["natur", "kafe"], origin);
    expect(items.map((p) => kindOf(p.interestId)).slice(0, 2)).toEqual([
      "natur",
      "kafe",
    ]);
  });

  it("fills from the other kinds with nothing picked", () => {
    const items = stackItems([], origin);
    expect(items).toHaveLength(STACK_SIZE);
    expect(new Set(items.map((p) => kindOf(p.interestId))).size).toBe(
      STACK_SIZE,
    );
  });
});

describe("«Her er noen steder» (emulator walk 2026-12-26)", () => {
  const origin = findOrigin("Grünerløkka");
  const kinds = ["kafe", "natur"];
  const picks = [
    "bakst",
    "kaffe",
    "friluftsliv",
    "matlaging",
    "vin",
    "brettspill",
    "yoga",
  ];

  it("lists the nearest five picks, nearest first, one row per interest", () => {
    const rows = payoff(picks, kinds, origin);
    expect(rows).toHaveLength(5);
    const d = rows.map((r) => distanceFromOrigin(r.place.coord, origin));
    expect(d).toEqual([...d].sort((a, b) => a - b));
    const ids = rows.map((r) => r.interest.id);
    expect(new Set(ids).size).toBe(ids.length);
    const stack = new Set(stackItems(kinds, origin).map((p) => p.id));
    for (const r of rows) expect(stack.has(r.place.id)).toBe(false);
  });

  it("gives each kind tile a photo no place has as its cover", () => {
    // Walk 2026-12-26: the tiles' photos came back under places' names.
    const covers = new Set(places.map((p) => coverForPlace(p)));
    for (const k of KINDS) expect(covers.has(k.photo)).toBe(false);
  });
});
