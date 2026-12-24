import { interestById } from "@/fixtures/catalog/interests";
import {
  findOrigin,
  STACK_SIZE,
  stackItems,
} from "@/features/onboarding/find/places";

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
