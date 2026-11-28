// 0584: pins pop up on another view or when pins the map was not showing
// arrive, never for a set that only shrinks or re-sorts.
import { describe, expect, it } from "@jest/globals";

import { hasNewPins, popSize, popsUp } from "@/components/map/services/pinPop";

describe("hasNewPins", () => {
  it("pops the first set", () => {
    expect(hasNewPins(null, ["place:p1"])).toBe(true);
    expect(hasNewPins(null, [])).toBe(false);
  });
  it("pops when a pin arrives", () => {
    expect(hasNewPins(new Set(["place:p1"]), ["place:p1", "place:p2"])).toBe(
      true,
    );
  });
  it("does not pop a set that only shrinks or re-sorts", () => {
    const prev = new Set(["place:p1", "place:p2"]);
    expect(hasNewPins(prev, ["place:p2"])).toBe(false);
    expect(hasNewPins(prev, ["place:p2", "place:p1"])).toBe(false);
  });
});

describe("popsUp", () => {
  const prev = new Set(["place:p1", "place:p2"]);
  it("pops another view even with the same pins", () => {
    expect(popsUp(prev, ["place:p2", "place:p1"], true)).toBe(true);
  });
  it("keeps a re-sorted set of the same view still", () => {
    expect(popsUp(prev, ["place:p2", "place:p1"], false)).toBe(false);
  });
  it("pops new pins in the same view", () => {
    expect(popsUp(prev, ["place:p3"], false)).toBe(true);
  });
});

describe("popSize", () => {
  it("scales both zoom stops", () => {
    expect(popSize([6, 14], 0)).toEqual([0, 0]);
    expect(popSize([6, 14], 1)).toEqual([6, 14]);
  });
});
