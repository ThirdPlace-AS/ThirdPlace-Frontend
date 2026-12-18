import { describe, expect, it } from "@jest/globals";
import type { FeatureCollection, Point } from "geojson";
import {
  buildClusterIndex,
  createLevelStore,
  easeOut,
  fidOf,
  LEAF_LEVEL,
  levelFor,
  MAX_MOVERS,
  MAX_SLIDE_LEVELS,
  moversAt,
  newClusters,
  slidePlan,
  type PinFeature,
} from "@/components/map/services/clusterSlide";

const pin = (id: string, lng: number, lat: number): PinFeature => ({
  type: "Feature",
  id,
  properties: { markerId: id },
  geometry: { type: "Point", coordinates: [lng, lat] },
});
const fc = (features: PinFeature[]): FeatureCollection<Point> => ({
  type: "FeatureCollection",
  features,
});

// Two pins ~60 m apart in Oslo (one cluster until street level) and one far
// away in Lillestrøm.
const A = pin("a", 10.7522, 59.9139);
const B = pin("b", 10.7532, 59.9139);
const C = pin("c", 11.049, 59.956);
const shape = fc([A, B, C]);

describe("levelFor", () => {
  it("floors the zoom, capped at the leaf level", () => {
    expect(levelFor(13.6, null)).toBe(13);
    expect(levelFor(19, null)).toBe(LEAF_LEVEL);
    expect(levelFor(-1, null)).toBe(0);
  });
  it("holds the current level near its edges", () => {
    expect(levelFor(13.95, 12)).toBe(13);
    expect(levelFor(12.95, 13)).toBe(13);
    expect(levelFor(14.05, 13)).toBe(13);
    expect(levelFor(14.2, 13)).toBe(14);
    expect(levelFor(12.8, 13)).toBe(12);
    expect(levelFor(18, LEAF_LEVEL)).toBe(LEAF_LEVEL);
  });
});

describe("buildClusterIndex", () => {
  const index = buildClusterIndex(shape);
  it("clusters near pins far out and draws every pin past the last level", () => {
    const far = index.at(10);
    expect(far.filter((f) => f.properties?.cluster)).toHaveLength(1);
    expect(far).toHaveLength(2);
    expect(index.at(LEAF_LEVEL).map(fidOf).sort()).toEqual(["a", "b", "c"]);
  });
  it("names each pin's element and the zoom a cluster splits at", () => {
    const owners = index.owners(10);
    expect(owners.get("a")).toBe(owners.get("b"));
    expect(owners.get("c")).toBe("c");
    const cluster = index.at(13).find((f) => f.properties?.cluster)!;
    const z = index.expansionZoom(Number(cluster.properties!.cluster_id));
    expect(z).toBeGreaterThan(10);
    expect(index.expansionZoom(-1)).toBeUndefined();
  });
});

describe("slidePlan", () => {
  const index = buildClusterIndex(shape);
  const cluster = index.at(13).find((f) => f.properties?.cluster)!;
  const cFid = fidOf(cluster);
  const cCoord = cluster.geometry.coordinates;

  it("zoom in: the parts slide out of their cluster", () => {
    const plan = slidePlan(index, 13, LEAF_LEVEL, null, false);
    expect(plan.movers.map((m) => fidOf(m.feature)).sort()).toEqual(["a", "b"]);
    for (const m of plan.movers) {
      expect(m.from).toEqual(cCoord);
      expect(m.to).toEqual(m.feature.geometry.coordinates);
    }
    expect(plan.hidden.sort()).toEqual(["a", "b"]);
  });

  it("zoom out: the parts slide into the cluster, which waits", () => {
    const plan = slidePlan(index, LEAF_LEVEL, 13, null, false);
    expect(plan.movers.map((m) => fidOf(m.feature)).sort()).toEqual(["a", "b"]);
    for (const m of plan.movers) expect(m.to).toEqual(cCoord);
    expect(plan.hidden).toEqual([cFid]);
  });

  it("spans a few levels at once (a cluster tap), swaps a far jump", () => {
    const near = slidePlan(
      index,
      LEAF_LEVEL - MAX_SLIDE_LEVELS,
      LEAF_LEVEL,
      null,
      false,
    );
    expect(near.movers.length).toBeGreaterThan(0);
    expect(slidePlan(index, 3, LEAF_LEVEL, null, false).movers).toEqual([]);
  });

  it("does nothing with reduce motion or on the same level", () => {
    expect(slidePlan(index, 13, LEAF_LEVEL, null, true).movers).toEqual([]);
    expect(slidePlan(index, 12, 12, null, false).movers).toEqual([]);
  });

  it("slides only movers near the view", () => {
    const farAway = { west: 20, south: 40, east: 20.01, north: 40.01 };
    expect(slidePlan(index, 13, LEAF_LEVEL, farAway, false).movers).toEqual([]);
  });

  it("caps the movers", () => {
    const many: PinFeature[] = [];
    for (let i = 0; i < 400; i++)
      many.push(pin(`p${i}`, 10.7 + (i % 20) * 0.0003, 59.9 + i * 0.00002));
    const big = buildClusterIndex(fc(many));
    const plan = slidePlan(
      big,
      LEAF_LEVEL - MAX_SLIDE_LEVELS,
      LEAF_LEVEL,
      null,
      false,
    );
    expect(plan.movers.length).toBe(MAX_MOVERS);
  });
});

describe("moversAt", () => {
  it("eases each mover from its start to its end", () => {
    const m = {
      feature: A,
      from: [0, 0] as [number, number],
      to: [10, 20] as [number, number],
    };
    expect(moversAt([m], 0).features[0]!.geometry.coordinates).toEqual([0, 0]);
    expect(moversAt([m], 1).features[0]!.geometry.coordinates).toEqual([
      10, 20,
    ]);
    expect(easeOut(0.5)).toBeCloseTo(0.875);
  });
});

describe("counts fade and clusters match by their pins", () => {
  const m = {
    feature: A,
    from: [0, 0] as [number, number],
    to: [1, 1] as [number, number],
  };
  it("fades a mover's count in on zoom in and out on zoom out", () => {
    expect(moversAt([m], 0, true).features[0]!.properties!.countOpacity).toBe(
      0,
    );
    expect(moversAt([m], 1, true).features[0]!.properties!.countOpacity).toBe(
      1,
    );
    expect(moversAt([m], 1, false).features[0]!.properties!.countOpacity).toBe(
      0,
    );
    // Full by half way (eased), so a slide cut short still shows its counts.
    const mid = moversAt([m], 0.5, true).features[0]!.properties!
      .countOpacity as number;
    expect(mid).toBe(1);
    expect(
      moversAt([m], 0.5, false).features[0]!.properties!.countOpacity,
    ).toBe(0);
    expect(
      slidePlan(buildClusterIndex(shape), LEAF_LEVEL, 13, null, false).zoomIn,
    ).toBe(false);
  });
  it("names a cluster by its pins, whatever the input order", () => {
    const one = buildClusterIndex(fc([A, B, C])).at(10);
    const two = buildClusterIndex(fc([C, B, A])).at(10);
    const sig = (fs: PinFeature[]) =>
      fs.find((f) => f.properties?.cluster)!.properties!.sig;
    expect(sig(one)).toBe("a,b");
    expect(sig(two)).toBe("a,b");
    expect(newClusters(one, two)).toEqual([]);
    expect(newClusters(null, one)).toEqual(["a,b"]);
    expect(newClusters(one, buildClusterIndex(fc([A, C])).at(10))).toEqual([]);
  });
});

describe("createLevelStore", () => {
  it("follows the zoom a level at a time", () => {
    const s = createLevelStore(9.5);
    const seen: number[] = [];
    s.subscribe(() => seen.push(s.get()));
    for (const z of [10.5, 11.5, 12.5]) s.update(z, null);
    expect(seen).toEqual([10, 11, 12]);
  });
  it("skips the levels on the way to an aimed zoom", () => {
    const s = createLevelStore(7.2);
    const seen: number[] = [];
    s.subscribe(() => seen.push(s.get()));
    s.aim(15.5);
    for (const z of [8.5, 10.5, 12.5, 14.5, 14.95, 15.2]) s.update(z, null);
    expect(seen).toEqual([15]);
  });
  it("a touch or rest ends the aim where the camera is", () => {
    const s = createLevelStore(7.2);
    s.aim(15.5);
    s.update(11.4, null);
    expect(s.get()).toBe(7);
    s.release();
    expect(s.get()).toBe(11);
    s.update(12.5, null);
    expect(s.get()).toBe(12);
  });
  it("aiming at the current level holds nothing", () => {
    const s = createLevelStore(13.3);
    s.aim(13.6);
    s.update(14.5, null);
    expect(s.get()).toBe(14);
  });
});
