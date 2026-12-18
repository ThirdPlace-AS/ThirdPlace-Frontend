// Clusters slide in and out of each other with the zoom (user 2026-11-29:
// "Make the clustering smoothly slide in or out of each other based on
// zoom"). Mapbox's own clustering swaps a cluster for its parts at once, so
// the pins are clustered here instead (Supercluster, the algorithm Mapbox uses
// natively, same radius and last cluster zoom) and the map draws the set for
// the current zoom level. When the level changes, the pins and clusters that
// split or merge are drawn by a small "moving" source for a moment:
//   zoom in:  a part slides out from the cluster it was in;
//   zoom out: a part slides into the cluster it joins.
// The main layers leave the moving ones out (zoom in: the parts; zoom out:
// the cluster they join) until the slide ends. Only movers in view slide, at
// most MAX_MOVERS; the rest swap at once. Reduce motion: everything swaps.
//
// Supercluster's levels are nested (a cluster at z is made of elements at
// z + 1), so each pin's element at two levels tells where a mover starts and
// ends, also across several levels (a cluster tap).

import Supercluster from "supercluster";
import type { Feature, FeatureCollection, Point } from "geojson";

/** Mapbox's clusterRadius (px at 512 px tiles) and clusterMaxZoomLevel. */
export const CLUSTER_RADIUS_PX = 24;
export const CLUSTER_MAX_ZOOM = 15;
/** The level past the last cluster: every pin on its own. */
export const LEAF_LEVEL = CLUSTER_MAX_ZOOM + 1;
/** The zoom must pass a level's edge by this much before the level changes,
 *  so a pinch resting on 13.0 does not split and merge over and over. */
export const LEVEL_HYSTERESIS = 0.1;
/** A cluster tap lands this far past the zoom its cluster splits at, beyond
 *  the hysteresis (landing on the edge itself kept the cluster whole). */
export const SPLIT_MARGIN = 2 * LEVEL_HYSTERESIS;
/** Slides at once; past this the rest swap. */
export const MAX_MOVERS = 60;
/** A slide starts from a still frame: the movers sit on their start while the
 *  new level's shape reaches the map (Mapbox parses it off the main thread). */
export const SLIDE_DELAY_MS = 40;
/** After landing, the main layers show the movers again; the movers clear
 *  this much later (an overlap, not a blink). */
export const SLIDE_SETTLE_MS = 80;
/** A jump over more levels than this swaps instead of sliding (from far out
 *  the clusters the parts would leave sit off screen). */
export const MAX_SLIDE_LEVELS = 3;

const WORLD: [number, number, number, number] = [-180, -85, 180, 85];

export type PinFeature = Feature<Point, Record<string, unknown>>;
type Coord = [number, number];
type Bounds = { west: number; south: number; east: number; north: number };

/** One drawn element at a level: a cluster or a pin on its own. */
type Element = { fid: string; feature: PinFeature };

export type ClusterIndex = {
  /** The features drawn at a level (cached per level). */
  at(level: number): PinFeature[];
  /** Each pin's element at a level: pin id -> element id. */
  owners(level: number): Map<string, string>;
  /** The zoom a cluster splits at (Mapbox's getClusterExpansionZoom). */
  expansionZoom(clusterId: number): number | undefined;
};

/** The id a drawn element goes by: the pin's own id, or c<cluster id>. */
export function fidOf(f: PinFeature): string {
  const p = f.properties ?? {};
  return p.cluster ? `c${String(p.cluster_id)}` : String(f.id);
}

/** The level for a zoom, held near the current level's edges. */
export function levelFor(zoom: number, current: number | null): number {
  const level = Math.max(0, Math.min(LEAF_LEVEL, Math.floor(zoom)));
  if (current === null) return level;
  const lo = current - LEVEL_HYSTERESIS;
  const hi = current + 1 + LEVEL_HYSTERESIS;
  // The leaf level has no upper edge.
  if (zoom >= lo && (current >= LEAF_LEVEL || zoom < hi)) return current;
  return level;
}

export function buildClusterIndex(
  shape: FeatureCollection<Point>,
): ClusterIndex {
  const sc = new Supercluster<Record<string, unknown>, Record<string, unknown>>(
    {
      radius: CLUSTER_RADIUS_PX,
      extent: 512,
      maxZoom: CLUSTER_MAX_ZOOM,
    },
  );
  const points = shape.features as PinFeature[];
  sc.load(points);
  const drawn = new Map<number, PinFeature[]>();
  const owned = new Map<number, Map<string, string>>();
  const at = (level: number): PinFeature[] => {
    const l = Math.max(0, Math.min(LEAF_LEVEL, level));
    let fs = drawn.get(l);
    if (!fs) {
      fs =
        l >= LEAF_LEVEL
          ? points
          : (sc.getClusters(WORLD, l) as PinFeature[]).map((f) => {
              if (!f.properties?.cluster) return f as PinFeature;
              const leaves = sc.getLeaves(
                Number(f.properties.cluster_id),
                Infinity,
              ) as PinFeature[];
              return {
                ...f,
                id: fidOf(f),
                properties: {
                  ...f.properties,
                  // Cluster layers hide a waiting cluster by this.
                  fid: fidOf(f),
                  // The same pins make the same cluster, whatever its id
                  // (ids follow the input order): a filter switch keeps it.
                  sig: leaves
                    .map((leaf) => String(leaf.id))
                    .sort()
                    .join(","),
                },
              };
            });
      drawn.set(l, fs);
    }
    return fs;
  };
  const owners = (level: number): Map<string, string> => {
    const l = Math.max(0, Math.min(LEAF_LEVEL, level));
    let m = owned.get(l);
    if (!m) {
      m = new Map();
      for (const f of at(l)) {
        const fid = fidOf(f);
        if (f.properties?.cluster) {
          const leaves = sc.getLeaves(
            Number(f.properties.cluster_id),
            Infinity,
          ) as PinFeature[];
          for (const leaf of leaves) m.set(String(leaf.id), fid);
        } else m.set(fid, fid);
      }
      owned.set(l, m);
    }
    return m;
  };
  return {
    at,
    owners,
    expansionZoom(clusterId) {
      try {
        return sc.getClusterExpansionZoom(clusterId);
      } catch {
        return undefined;
      }
    },
  };
}

/** The clusters (by their pins, `sig`) drawn at a level in `next` and not in
 *  `prev`: the ones a filter switch adds. */
export function newClusters(
  prev: readonly PinFeature[] | null,
  next: readonly PinFeature[],
): string[] {
  const was = new Set<string>();
  for (const f of prev ?? [])
    if (f.properties?.cluster) was.add(String(f.properties.sig));
  const out: string[] = [];
  for (const f of next)
    if (f.properties?.cluster) {
      const sig = String(f.properties.sig);
      if (!was.has(sig)) out.push(sig);
    }
  return out;
}

/** One slide: a drawn element moving between two points. */
export type Mover = { feature: PinFeature; from: Coord; to: Coord };

export type SlidePlan = {
  movers: Mover[];
  /** Element ids the main layers leave out while the slide runs. */
  hidden: string[];
  /** Parts leave a cluster (zoom in) or join one (zoom out). */
  zoomIn: boolean;
};

const NO_SLIDE: SlidePlan = { movers: [], hidden: [], zoomIn: true };

function inView(c: Coord, b: Bounds | null): boolean {
  if (!b) return true;
  // A margin of half the view, so a mover entering from the edge slides too.
  const dx = (b.east - b.west) / 2;
  const dy = (b.north - b.south) / 2;
  return (
    c[0] >= b.west - dx &&
    c[0] <= b.east + dx &&
    c[1] >= b.south - dy &&
    c[1] <= b.north + dy
  );
}

function coordOf(f: PinFeature): Coord {
  const c = f.geometry.coordinates;
  return [c[0]!, c[1]!];
}

/** What slides when the level goes from `from` to `to`. */
export function slidePlan(
  index: ClusterIndex,
  from: number,
  to: number,
  view: Bounds | null,
  reduced: boolean,
): SlidePlan {
  if (reduced || from === to || Math.abs(to - from) > MAX_SLIDE_LEVELS)
    return NO_SLIDE;
  const zoomIn = to > from;
  // Zoom in: the new level's elements leave the old ones; zoom out: the old
  // level's elements join the new ones.
  const moving = zoomIn ? index.at(to) : index.at(from);
  const target = zoomIn ? index.at(from) : index.at(to);
  const movingOwners = zoomIn ? index.owners(to) : index.owners(from);
  const targetOwners = zoomIn ? index.owners(from) : index.owners(to);
  const targetById = new Map<string, Element>();
  for (const f of target)
    targetById.set(fidOf(f), { fid: fidOf(f), feature: f });
  // Any pin of a moving element names the target element it maps to.
  const pinOf = new Map<string, string>();
  movingOwners.forEach((fid, pin) => {
    if (!pinOf.has(fid)) pinOf.set(fid, pin);
  });
  const movers: Mover[] = [];
  const hidden = new Set<string>();
  for (const f of moving) {
    const fid = fidOf(f);
    const pin = pinOf.get(fid);
    const otherFid = pin === undefined ? undefined : targetOwners.get(pin);
    if (otherFid === undefined || otherFid === fid) continue;
    const other = targetById.get(otherFid);
    if (!other) continue;
    const here = coordOf(f);
    const there = coordOf(other.feature);
    if (!inView(here, view) && !inView(there, view)) continue;
    if (movers.length >= MAX_MOVERS) break;
    movers.push(
      zoomIn
        ? { feature: f, from: there, to: here }
        : { feature: f, from: here, to: there },
    );
    hidden.add(zoomIn ? fid : otherFid);
  }
  return { movers, hidden: [...hidden], zoomIn };
}

/** The camera's level and view, written on every camera change (no render)
 *  and read by the pins, which render only when the level changes.
 *
 *  A camera move made by the app (a pin tap, a pick from the list, a cluster
 *  tap, Posisjon) names its zoom first (`aim`): the levels it passes on the
 *  way are skipped and the level changes once, when the camera reaches the
 *  one it aims at (user 2026-11-29: "the clustering is slow when you go from
 *  a really zoomed out map to a specific marker": every level on the way sent
 *  the whole set to Mapbox and started a slide the next one cut short). A
 *  touch or the camera coming to rest (`release`) ends the aim. A pinch
 *  never aims, so it keeps a level per step. */
export type LevelStore = {
  get(): number;
  view(): Bounds | null;
  subscribe(listener: () => void): () => void;
  update(zoom: number, view: Bounds | null): void;
  aim(zoom: number): void;
  release(): void;
};

export function createLevelStore(zoom: number): LevelStore {
  let level = levelFor(zoom, null);
  let bounds: Bounds | null = null;
  let aimed: number | null = null;
  let last = zoom;
  const listeners = new Set<() => void>();
  const follow = () => {
    if (!Number.isFinite(last)) return;
    const next = levelFor(last, level);
    if (next === level) return;
    level = next;
    listeners.forEach((l) => l());
  };
  return {
    get: () => level,
    view: () => bounds,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(z, v) {
      if (v) bounds = v;
      if (!Number.isFinite(z)) return;
      last = z;
      if (aimed !== null) {
        // On the way: hold until the camera is at the aimed level, then
        // draw that level (a step from here would floor 14.9 to 14 first).
        const target = aimed;
        if (levelFor(z, target) !== target) return;
        aimed = null;
        if (target === level) return;
        level = target;
        listeners.forEach((l) => l());
        return;
      }
      follow();
    },
    aim(z) {
      if (!Number.isFinite(z)) return;
      const target = levelFor(z, null);
      aimed = target === level ? null : target;
    },
    release() {
      if (aimed === null) return;
      aimed = null;
      follow();
    },
  };
}

/** Ease out (cubic): fast start, soft landing. */
export function easeOut(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  return 1 - Math.pow(1 - t, 3);
}

/** The movers at a point of the slide (k 0..1), as a FeatureCollection. */
export function moversAt(
  movers: readonly Mover[],
  k: number,
  zoomIn = true,
): FeatureCollection<Point> {
  const e = easeOut(k);
  // A cluster count shows only while its bubble is apart: it fades in as the
  // parts leave and out as they join (stacked counts read as one number).
  // The fade takes the first half of the slide only: a fast pinch cuts each
  // slide short, and with the full slide the split bubbles went without
  // numbers until the zoom stopped (0631).
  const half = Math.min(1, 2 * e);
  const countOpacity = zoomIn ? half : 1 - half;
  return {
    type: "FeatureCollection",
    features: movers.map((m) => ({
      ...m.feature,
      properties: { ...m.feature.properties, countOpacity },
      geometry: {
        type: "Point",
        coordinates: [
          m.from[0] + (m.to[0] - m.from[0]) * e,
          m.from[1] + (m.to[1] - m.from[1]) * e,
        ],
      },
    })),
  };
}
