// 0584/0588: pins pop in and out; a pin that stays in view never moves.
import { describe, expect, it } from "@jest/globals";

import {
  EXIT_MS,
  POP_MS,
  firstPop,
  pinDiff,
  popHidden,
  popMove,
  popNewPins,
  popSettle,
  popSize,
  popTwin,
} from "@/components/map/services/pinPop";

const shape = (...ids: string[]) => ({ features: ids.map((id) => ({ id })) });

// A finished pop over `ids`.
function settled(...ids: string[]) {
  return popSettle(popMove(firstPop(shape(...ids))));
}

describe("pinDiff", () => {
  it("names the pins that arrive and the ones that go", () => {
    expect(pinDiff(["a", "b"], ["b", "c"])).toEqual({
      enter: ["c"],
      leave: ["a"],
    });
  });
});

describe("first view", () => {
  it("grows every pin once the map is ready", () => {
    const s = firstPop(shape("a", "b"));
    expect(popTwin(s, false)).toMatchObject({ ids: ["a", "b"], size: 0 });
    expect(popTwin(s, true)).toEqual({
      ids: ["a", "b"],
      size: 1,
      duration: POP_MS,
    });
    expect(popHidden(s)).toEqual(["a", "b"]);
  });

  it("leaves nothing moving once settled", () => {
    const s = settled("a", "b");
    expect(s.step).toBe("idle");
    expect(popHidden(s)).toEqual([]);
    expect(popTwin(s, true).ids).toEqual([]);
  });
});

describe("another set", () => {
  it("keeps staying pins out of the pop", () => {
    const s = popNewPins(settled("a", "b"), shape("b", "c"), false);
    // Out first: only the leaving pin shrinks; the shape is still the old one.
    expect(s.step).toBe("out");
    expect(s.drawn.features.map((f) => f.id)).toEqual(["a", "b"]);
    expect(popTwin(s, true)).toEqual({ ids: ["a"], size: 1, duration: 0 });
    expect(popTwin(popMove(s), true)).toEqual({
      ids: ["a"],
      size: 0,
      duration: EXIT_MS,
    });
    expect(popHidden(s)).not.toContain("b");
    // Then in: the new shape, only the arriving pin grows.
    const inn = popSettle(popMove(s));
    expect(inn.step).toBe("in");
    expect(inn.drawn.features.map((f) => f.id)).toEqual(["b", "c"]);
    expect(popTwin(inn, true)).toMatchObject({ ids: ["c"], size: 0 });
    expect(popTwin(popMove(inn), true)).toEqual({
      ids: ["c"],
      size: 1,
      duration: POP_MS,
    });
    // The gone pin stays hidden until the pop ends (old data on screen).
    expect(popHidden(inn)).toEqual(["c", "a"]);
    expect(popHidden(inn)).not.toContain("b");
  });

  it("only grows when nothing leaves", () => {
    const s = popNewPins(settled("a"), shape("a", "b"), false);
    expect(s.step).toBe("in");
    expect(s.enter).toEqual(["b"]);
  });

  it("keeps a re-sort still", () => {
    const before = settled("a", "b");
    const s = popNewPins(before, shape("b", "a"), false);
    expect(s.step).toBe("idle");
    expect(s.drawn.features.map((f) => f.id)).toEqual(["b", "a"]);
  });

  it("swaps to the newest set given while pins shrink", () => {
    let s = popNewPins(settled("a", "b"), shape("b"), false);
    s = popNewPins(popMove(s), shape("a", "c"), false);
    s = popSettle(s);
    expect(s.drawn.features.map((f) => f.id)).toEqual(["a", "c"]);
    // "a" shrank and comes back: it grows in again, with "c".
    expect([...s.enter].sort()).toEqual(["a", "c"]);
    expect(s.leave).toEqual(["b"]);
  });

  it("swaps at once under reduced motion", () => {
    const s = popNewPins(settled("a"), shape("b"), true);
    expect(s.step).toBe("idle");
    expect(s.drawn.features.map((f) => f.id)).toEqual(["b"]);
    expect(popHidden(s)).toEqual([]);
  });
});

describe("popSize", () => {
  it("scales both zoom stops", () => {
    expect(popSize([6, 14], 0)).toEqual([0, 0]);
    expect(popSize([6, 14], 1)).toEqual([6, 14]);
  });
});
