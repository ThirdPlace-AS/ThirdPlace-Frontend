import { describe, expect, it } from "@jest/globals";

import {
  after,
  bez,
  DEC,
  INOUT,
  keys,
} from "@/features/onboarding/motion/curves";

// R3 (ledger 0656): the step change's curves and keyframes, as the prototype's
// stepSwap times them (index.html, v69).
function slow([x1, y1, x2, y2]: readonly number[], t: number) {
  let lo = 0;
  let hi = 1;
  const at = (u: number, a: number, b: number) =>
    3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
  for (let i = 0; i < 60; i++) {
    const u = (lo + hi) / 2;
    if (at(u, x1!, x2!) < t) lo = u;
    else hi = u;
  }
  return at((lo + hi) / 2, y1!, y2!);
}
describe("onboarding motion curves", () => {
  it("bez solves a CSS cubic-bezier: ends fixed, monotone, matches known points", () => {
    for (const c of [DEC, INOUT]) {
      expect(bez(c, 0)).toBe(0);
      expect(bez(c, 1)).toBe(1);
      let prev = 0;
      for (let i = 1; i <= 20; i++) {
        const v = bez(c, i / 20);
        expect(v).toBeGreaterThanOrEqual(prev - 1e-6);
        prev = v;
      }
    }
    // against a slow bisection of the same curve
    for (const c of [DEC, INOUT])
      for (let t = 0.05; t < 1; t += 0.05)
        expect(bez(c, t)).toBeCloseTo(slow(c, t), 3);
    // linear curve is the identity
    expect(bez([0.25, 0.25, 0.75, 0.75], 0.3)).toBeCloseTo(0.3, 3);
  });

  it("after holds until its offset, then eases to 1", () => {
    expect(after(DEC, 0.2, 0.35)).toBe(0);
    expect(after(DEC, 0.35, 0.35)).toBe(0);
    expect(after(DEC, 1, 0.35)).toBe(1);
    expect(after(DEC, 0.6, 0.35)).toBeGreaterThan(0.5);
  });

  it("keys interpolates piecewise and clamps at the ends", () => {
    const walker = [
      [0, 0],
      [0.28, 0],
      [0.38, 1],
      [0.62, 1],
      [0.72, 0],
      [1, 0],
    ] as const;
    expect(keys(-1, walker)).toBe(0);
    expect(keys(0.2, walker)).toBe(0);
    expect(keys(0.33, walker)).toBeCloseTo(0.5, 5);
    expect(keys(0.5, walker)).toBe(1);
    expect(keys(0.67, walker)).toBeCloseTo(0.5, 5);
    expect(keys(2, walker)).toBe(0);
  });
});
