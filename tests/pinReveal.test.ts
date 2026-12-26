import { describe, expect, it } from "@jest/globals";
import {
  allLevels,
  buildReveal,
  createLevelStore,
  LEAF_LEVEL,
  levelFor,
  MIN_LEVEL,
  pinPriorities,
  pinTier,
  projectAt,
  revealFor,
  roomFor,
  type RevealPin,
} from "@/components/map/services/pinReveal";

const pin = (
  id: string,
  lng: number,
  lat: number,
  priority: number,
  title = "Kafé",
): RevealPin => ({ id, lng, lat, priority, title });

// A repeatable spread of pins around Oslo (no Math.random: the same map on
// every run).
function spread(n: number, seed = 7): RevealPin[] {
  let s = seed;
  const rnd = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  return Array.from({ length: n }, (_, i) =>
    pin(
      `p${i}`,
      10.6 + rnd() * 0.35,
      59.85 + rnd() * 0.15,
      i,
      "Sted ".repeat(1 + Math.floor(rnd() * 4)).trim(),
    ),
  );
}

type Box = { x: number; y: number; r: ReturnType<typeof roomFor> };
function boxOf(p: RevealPin, level: number): Box {
  const { x, y } = projectAt(p.lng, p.lat, level);
  return { x, y, r: roomFor(p.title) };
}
function overlap(a: Box, b: Box): boolean {
  return (
    a.x - a.r.half < b.x + b.r.half &&
    b.x - b.r.half < a.x + a.r.half &&
    a.y - a.r.top < b.y + b.r.bottom &&
    b.y - b.r.top < a.y + a.r.bottom
  );
}

describe("levelFor", () => {
  it("steps by half a zoom, within the first and last level", () => {
    expect(levelFor(13.6, null)).toBe(13.5);
    expect(levelFor(13.4, null)).toBe(13);
    expect(levelFor(19, null)).toBe(LEAF_LEVEL);
    expect(levelFor(1, null)).toBe(MIN_LEVEL);
  });
  it("holds the current level near its edges", () => {
    expect(levelFor(13.45, 13.5)).toBe(13.5);
    expect(levelFor(14.05, 13.5)).toBe(13.5);
    expect(levelFor(14.15, 13.5)).toBe(14);
    expect(levelFor(13.35, 13.5)).toBe(13);
    expect(levelFor(18, LEAF_LEVEL)).toBe(LEAF_LEVEL);
    expect(levelFor(2, MIN_LEVEL)).toBe(MIN_LEVEL);
  });
});

describe("buildReveal", () => {
  const pins = spread(600);
  const reveal = buildReveal(pins);
  const byId = new Map(pins.map((p) => [p.id, p]));

  it("only adds pins going up the levels", () => {
    let before = new Set<string>();
    for (const level of allLevels()) {
      const now = new Set(reveal.visibleAt(level).ids);
      for (const id of before) expect(now.has(id)).toBe(true);
      expect(now.size).toBeGreaterThanOrEqual(before.size);
      before = now;
    }
  });

  it("never lets two shown pins share room below the last level", () => {
    for (const level of [9, 11, 12.5, 14, 16.5]) {
      const shown = reveal.visibleAt(level).ids.map((id) => byId.get(id)!);
      const boxes = shown.map((p) => boxOf(p, level));
      let clashes = 0;
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++)
          if (overlap(boxes[i]!, boxes[j]!)) clashes++;
      expect(clashes).toBe(0);
    }
  });

  it("shows few pins far out, more near, and every pin at the last level", () => {
    const far = reveal.visibleAt(10).ids.length;
    const near = reveal.visibleAt(14).ids.length;
    expect(far).toBeGreaterThan(0);
    expect(near).toBeGreaterThan(far);
    expect(reveal.visibleAt(LEAF_LEVEL).ids).toHaveLength(pins.length);
    for (const l of reveal.minLevel.values()) {
      expect(l).toBeGreaterThanOrEqual(MIN_LEVEL);
      expect(l).toBeLessThanOrEqual(LEAF_LEVEL);
    }
  });

  it("gives the room to the higher priority", () => {
    const r = buildReveal([
      pin("low", 10.75, 59.91, 5),
      pin("high", 10.7501, 59.91, 1),
    ]);
    expect(r.minLevel.get("high")).toBe(MIN_LEVEL);
    expect(r.visibleAt(12).ids).toEqual(["high"]);
  });

  it("breaks ties by id, whatever the input order", () => {
    const a = pin("a", 10.75, 59.91, 0);
    const b = pin("b", 10.75, 59.91, 0);
    expect(buildReveal([b, a]).visibleAt(15).ids).toEqual(["a"]);
    expect(buildReveal([a, b]).visibleAt(15).ids).toEqual(["a"]);
  });

  it("makes room for a longer name", () => {
    // ~110 dp apart east-west at zoom 14.
    const dLng = 110 / ((512 * Math.pow(2, 14)) / 360);
    const short = buildReveal([
      pin("a", 10.75, 59.91, 0, "Bar"),
      pin("b", 10.75 + dLng, 59.91, 1, "Bar"),
    ]);
    const long = buildReveal([
      pin("a", 10.75, 59.91, 0, "Det lange navnet på kafeen"),
      pin("b", 10.75 + dLng, 59.91, 1, "Det lange navnet på kafeen"),
    ]);
    expect(short.visibleAt(14).ids).toHaveLength(2);
    expect(long.visibleAt(14).ids).toEqual(["a"]);
  });

  it("stacks pins on the very same spot in priority order at the last level", () => {
    const r = buildReveal([
      pin("c", 10.75, 59.91, 2),
      pin("a", 10.75, 59.91, 0),
      pin("b", 10.75, 59.91, 1),
    ]);
    expect(r.minLevel.get("b")).toBe(LEAF_LEVEL);
    expect(r.visibleAt(LEAF_LEVEL).ids).toEqual(["a", "b", "c"]);
  });

  it("always shows the selected pin and leaves out those in its room", () => {
    const r = buildReveal([
      pin("top", 10.75, 59.91, 0),
      pin("near", 10.7502, 59.9101, 1),
      pin("far", 10.9, 59.95, 2),
    ]);
    const { ids, suppressed } = r.visibleAt(12, "near");
    expect(ids).toContain("near");
    expect(ids).toContain("far");
    expect(suppressed).toEqual(["top"]);
    expect(r.visibleAt(12, null).ids).toEqual(["top", "far"]);
  });

  it("leaves the rest of the pins for the search dots", () => {
    const shown = new Set(reveal.visibleAt(11).ids);
    const rest = pins.filter((p) => !shown.has(p.id));
    expect(shown.size + rest.length).toBe(pins.length);
    expect(rest.length).toBeGreaterThan(0);
  });
});

describe("pinTier", () => {
  it("ranks experiences, then city spaces, organisations, businesses", () => {
    expect(pinTier({ kind: "experience", type: "arrangement" })).toBe(0);
    expect(pinTier({ kind: "experience", type: "opplevelse" })).toBe(0);
    expect(pinTier({ kind: "experience" })).toBe(0);
    expect(pinTier({ kind: "place", type: "byrom" })).toBe(1);
    expect(pinTier({ kind: "place", type: "organisasjon" })).toBe(2);
    expect(pinTier({ kind: "place", type: "bedrift" })).toBe(3);
    // A place of no known kind goes with the businesses.
    expect(pinTier({ kind: "place" })).toBe(3);
  });
});

describe("pinPriorities", () => {
  it("orders tier by tier, each tier in list order", () => {
    expect(pinPriorities([3, 0, 1, 0, 2, 1])).toEqual([5, 0, 2, 1, 4, 3]);
    expect(pinPriorities([])).toEqual([]);
  });

  it("gives an experience the room over a place listed before it", () => {
    const tiers = [3, 0];
    const [placeRank = 0, expRank = 0] = pinPriorities(tiers);
    const r = buildReveal([
      { ...pin("a-place", 10.75, 59.92, placeRank), tier: 3 },
      { ...pin("b-exp", 10.75, 59.92, expRank), tier: 0 },
    ]);
    expect(r.minLevel.get("b-exp")).toBe(MIN_LEVEL);
    expect(r.minLevel.get("a-place")).toBeGreaterThan(MIN_LEVEL);
  });
});

describe("tiers", () => {
  // Three pins on a line: the middle one sits between the other two. Placed
  // in one pass, the outer business (first in the list) took room at a level
  // where the experience next to it did not fit yet, and kept the experience
  // out a step longer. Tier by tier, every experience is placed first.
  const exp = { ...pin("exp", 10.75, 59.92, 1), tier: 0 };
  const near = { ...pin("biz", 10.7503, 59.92, 0), tier: 3 };

  it("a lower tier never shows before an upper tier's pin it blocks", () => {
    const r = buildReveal([near, exp]);
    expect(r.minLevel.get("exp")).toBe(MIN_LEVEL);
    expect(r.minLevel.get("biz")!).toBeGreaterThan(MIN_LEVEL);
  });

  it("all experiences rank the same: list order only breaks ties", () => {
    const a = { ...pin("a", 10.75, 59.92, 0), tier: 0 };
    const b = { ...pin("b", 10.75, 59.92, 1), tier: 0 };
    const r = buildReveal([b, a]);
    // Same spot: the first in the list wins, whatever else is near.
    expect(r.minLevel.get("a")).toBe(MIN_LEVEL);
    expect(r.minLevel.get("b")!).toBeGreaterThan(MIN_LEVEL);
  });

  it("never lets two shown pins share room, across tiers", () => {
    const pins = spread(600, 11).map((p, i) => ({ ...p, tier: i % 4 }));
    const r = buildReveal(pins);
    const byId = new Map(pins.map((p) => [p.id, p]));
    for (const level of allLevels()) {
      if (level >= LEAF_LEVEL) break;
      const boxes = r
        .visibleAt(level)
        .ids.map((id) => boxOf(byId.get(id)!, level));
      let clashes = 0;
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++)
          if (overlap(boxes[i]!, boxes[j]!)) clashes++;
      expect([level, clashes]).toEqual([level, 0]);
    }
  });

  it("each level still holds every pin of the level below", () => {
    const pins = Array.from({ length: 60 }, (_, i) => ({
      ...pin(
        `p${i}`,
        10.7 + (i % 10) * 0.004,
        59.9 + Math.floor(i / 10) * 0.003,
        i,
      ),
      tier: i % 4,
    }));
    const r = buildReveal(pins);
    let prev = new Set<string>();
    for (let l = MIN_LEVEL; l <= 17; l += 0.5) {
      const now = new Set(r.visibleAt(l).ids);
      for (const id of prev) expect(now.has(id)).toBe(true);
      prev = now;
    }
  });
});

describe("revealFor", () => {
  it("reuses the placement for the same pins and redoes it when the order changes", () => {
    const pins = spread(40);
    const first = revealFor(pins);
    expect(revealFor(pins.map((p) => ({ ...p })))).toBe(first);
    const reordered = pins.map((p, i) => ({ ...p, priority: pins.length - i }));
    expect(revealFor(reordered)).not.toBe(first);
  });

  it("places 10,000 pins fast enough for real data", () => {
    const pins = spread(10000, 3);
    const t = Date.now();
    const r = buildReveal(pins);
    const ms = Date.now() - t;
    expect(r.minLevel.size).toBe(10000);
    // Generous for a shared CI runner; the phone figure is in the ledger.
    expect(ms).toBeLessThan(3000);
  });

  it("places 10,000 pins in four tiers fast enough too", () => {
    const pins = spread(10000, 3).map((p, i) => ({ ...p, tier: i % 4 }));
    const t = Date.now();
    const r = buildReveal(pins);
    const ms = Date.now() - t;
    expect(r.minLevel.size).toBe(10000);
    expect(ms).toBeLessThan(3000);
  });
});

describe("createLevelStore", () => {
  it("follows the zoom a level at a time", () => {
    const s = createLevelStore(9.7);
    const seen: number[] = [];
    s.subscribe(() => seen.push(s.get()));
    for (const z of [10.2, 10.7, 11.2]) s.update(z);
    expect(seen).toEqual([10, 10.5, 11]);
  });
  it("skips the levels on the way to an aimed zoom", () => {
    const s = createLevelStore(7.2);
    const seen: number[] = [];
    s.subscribe(() => seen.push(s.get()));
    s.aim(15.6);
    for (const z of [8.5, 10.5, 12.5, 14.5, 15.4, 15.6]) s.update(z);
    expect(seen).toEqual([15.5]);
  });
  it("a touch or rest ends the aim where the camera is", () => {
    const s = createLevelStore(7.2);
    s.aim(15.6);
    s.update(11.4);
    expect(s.get()).toBe(7);
    s.release();
    expect(s.get()).toBe(11);
    s.update(12.6);
    expect(s.get()).toBe(12.5);
  });
  it("at rest the level is the zoom's own, without hysteresis", () => {
    const s = createLevelStore(15.6);
    s.aim(12);
    s.release();
    // A flight frame skipped past 12 to just below it, then rested at 12.
    s.update(11.95);
    s.update(12);
    expect(s.get()).toBe(11.5);
    s.settle(12);
    expect(s.get()).toBe(12);
    s.settle(11.97);
    expect(s.get()).toBe(11.5);
  });
  it("aiming at the current level holds nothing", () => {
    const s = createLevelStore(13.3);
    s.aim(13.4);
    s.update(14.6);
    expect(s.get()).toBe(14.5);
  });
});
