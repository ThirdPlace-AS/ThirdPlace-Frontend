import { describe, expect, it } from "@jest/globals";

import {
  DONE,
  doneTokens,
  LAND_AT,
  landsAt,
  PAUSE,
  pauseTokens,
  type Rect,
  tokenFrame,
  tokenPath,
  type TokenWord,
} from "@/features/onboarding/motion/tokenPlan";

const view: Rect = { x: 0, y: 100, w: 400, h: 500 };
const at = (y: number, w = 60): Rect => ({ x: 20, y, w, h: 20 });
const word = (i: number, y: number): TokenWord => ({
  key: `k${i}`,
  label: `w${i}`,
  group: "int",
  rect: at(y),
});

describe("pause tokens", () => {
  it("flies at most 12 words, 40 ms apart, in order", () => {
    const words = Array.from({ length: 15 }, (_, i) => word(i, 120 + i * 10));
    const plan = pauseTokens(words, view);
    expect(plan).toHaveLength(PAUSE.max);
    expect(plan.map((t) => t.delay)).toEqual(
      Array.from({ length: 12 }, (_, i) => i * 40),
    );
    expect(plan.every((t) => t.dy === 32 && t.duration === 440)).toBe(true);
  });

  it("skips words out of view or unmeasured, without gaps in the run", () => {
    const words = [
      word(0, 50), // above the view
      word(1, 200),
      { ...word(2, 0), rect: null },
      word(3, 700), // below the view
      word(4, 300),
    ];
    const plan = pauseTokens(words, view);
    expect(plan.map((t) => t.key)).toEqual(["k1", "k4"]);
    expect(plan.map((t) => t.delay)).toEqual([0, 40]);
  });
});

describe("«Du er inne» tokens", () => {
  const tag = (k: string, y: number) => ({ key: k, label: k, rect: at(y) });

  it("takes rows in turn, up to six, and never «+N»", () => {
    const plan = doneTokens(
      [
        {
          group: "save",
          tags: [tag("a1", 150), tag("a2", 150), tag("+3", 150)],
        },
        {
          group: "int",
          tags: [tag("b1", 200), tag("b2", 200), tag("b3", 200)],
        },
        { group: "prof", tags: [tag("c1", 250)] },
        { group: "pref", tags: [tag("d1", 300), tag("d2", 300)] },
      ],
      view,
    );
    expect(plan.map((t) => t.key)).toEqual([
      "a1",
      "b1",
      "c1",
      "d1",
      "a2",
      "b2",
    ]);
    expect(plan[0]!.delay).toBe(DONE.start);
    expect(plan[5]!.delay).toBe(DONE.start + 5 * 40);
    expect(plan.every((t) => t.dy === 40 && t.duration === 400)).toBe(true);
  });

  it("leaves out tags below the fold (8 pt of slack)", () => {
    const plan = doneTokens(
      [{ group: "int", tags: [tag("in", 590), tag("edge", 595)] }],
      view,
    );
    expect(plan.map((t) => t.key)).toEqual(["in"]);
  });
});

describe("a token's path", () => {
  const spec = pauseTokens([word(0, 300)], view)[0]!;
  const p = tokenPath(spec, { w: 120, h: 28 }, { x: 0, y: 24 });

  it("starts 10 pt left and dy above, lands centred on its word", () => {
    expect(p.tx).toBe(20 + 30 - 60);
    expect(p.ty).toBe(300 + 10 - 24 - 14);
    expect(p.sx).toBe(p.tx - 10);
    expect(p.sy).toBe(p.ty - 32);
    expect(p.end).toBe(0.5); // 60 / 120
  });

  it("pops in, lands on its word at the end and is gone at 1", () => {
    const f0 = tokenFrame(p, 0);
    expect(f0.opacity).toBe(0);
    expect(f0.scale).toBeCloseTo(0.6);
    expect(tokenFrame(p, 0.12).scale).toBeCloseTo(1.08);
    const f1 = tokenFrame(p, 1);
    expect(f1.x).toBeCloseTo(p.tx);
    expect(f1.y).toBeCloseTo(p.ty);
    expect(f1.scale).toBeCloseTo(p.end);
    expect(f1.opacity).toBeCloseTo(0);
    expect(tokenFrame(p, 0.5).opacity).toBe(1);
  });

  it("shows its word at 84 % of its flight", () => {
    expect(landsAt(spec)).toBe(spec.delay + spec.duration * LAND_AT);
  });

  it("never shrinks below .45 or grows past 1 to fit its word", () => {
    expect(tokenPath(spec, { w: 1000, h: 28 }, { x: 0, y: 0 }).end).toBe(0.45);
    expect(tokenPath(spec, { w: 20, h: 28 }, { x: 0, y: 0 }).end).toBe(1);
  });
});
