// Pins appear as the map zooms in and go as it zooms out, the way Google Maps
// and Mapbox show places (user 2026-12-23: "more markers appear on zoom and
// disappear when zooming out"). There are no count bubbles: a pin shows when it
// has room, and otherwise draws nothing (while searching, a small dot:
// MapboxMap). How both apps do it, and why it is done this way here, is in
// docs/map/MAP_ARCHITECTURE.md "Pin reveal". In short:
//
// - Priority comes from the data, not from the screen. Pins come in tiers
//   (user 2026-12-24: "experiences at the top then places, organizations and
//   then business"): every experience (Arrangementer too), then city spaces,
//   organisations, businesses (`pinTier`). A tier is placed on every level
//   before the next tier starts, so a pin of a lower tier never takes room an
//   upper tier's pin gets on a later level; inside a tier all pins rank the
//   same, and the list order (`orderItems`: For deg, Trending, Vurdering …)
//   only decides who is tried first (`pinPriorities`). Nothing here scores a
//   pin by itself; real data can send the server's own order in the same
//   fields (BLOCKED_CONTRACT_GAP: no ranking contract yet).
// - Room is judged per pin: the pin and its name below it, as wide as the
//   name draws, must not overlap a pin already placed.
// - The levels are nested and fixed in world space. Going up the levels in
//   half zoom steps, a level keeps every pin placed below it and adds the ones
//   that now have room. So each pin has one number, `minLevel`, the level it
//   first shows at (Mapbox Streets' `filterrank` is the same idea): zooming in
//   only adds pins, zooming out removes the last ones added, and panning never
//   changes the set (Mapbox's screen placement can; it fades to hide it).
// - From LEAF_LEVEL every pin shows, overlapping if it must, so each one can
//   be reached on the map.
//
// Real data: the placement needs the candidates of the area (at least the view
// and a screen around it), each with its priority. Up to some thousands it runs
// here (tests/pinReveal.test.ts times 10,000); far past that the server should
// thin the points per area first, as Mapbox's tiling does (MAP_ARCHITECTURE).

import { REVEAL_BOX, REVEAL_CARD } from "../pinStyle";

/** Levels come every half zoom step. */
export const LEVEL_STEP = 0.5;
/** Below this the map shows the same pins as here (the county view). */
export const MIN_LEVEL = 4;
/** From here every pin shows. */
export const LEAF_LEVEL = 17;
/** The zoom must pass a level's edge by this much before the level changes,
 *  so a pinch resting on an edge does not add and drop pins over and over. */
export const LEVEL_HYSTERESIS = 0.1;

export type RevealPin = {
  id: string;
  lng: number;
  lat: number;
  /** Lower goes first and wins a collision (the list order). */
  priority: number;
  /** The pin's tier (`pinTier`); a lower tier is placed on every level
   *  before a higher one. Leave out for one tier. */
  tier?: number;
  /** The name drawn under the pin; its length sets the pin's room. */
  title: string;
  /** Drawn as an experience's photo card, which takes more room. */
  card?: boolean;
};

/** The pin tiers, top first (user 2026-12-24): experiences, then city
 *  spaces, organisations and businesses. A grouping, not a score. */
export const PIN_TIERS = [
  "experience",
  "byrom",
  "organisasjon",
  "bedrift",
] as const;

/** A marker's tier: every experience (an Arrangement too) is tier 0; a place
 *  by its kind; a place of no known kind goes with the businesses. */
export function pinTier(m: { kind: string; type?: string }): number {
  if (m.kind === "experience") return 0;
  const i = (PIN_TIERS as readonly string[]).indexOf(m.type ?? "");
  return i > 0 ? i : PIN_TIERS.length - 1;
}

/** Each pin's priority (lower goes first): tier by tier, each tier in list
 *  order. It also orders the names' collisions on the map. */
export function pinPriorities(tiers: readonly number[]): number[] {
  const order = tiers.map((_, i) => i);
  order.sort((a, b) => tiers[a]! - tiers[b]! || a - b);
  const out = new Array<number>(tiers.length);
  order.forEach((i, rank) => (out[i] = rank));
  return out;
}

export type Reveal = {
  /** The level each pin first shows at (MIN_LEVEL … LEAF_LEVEL). */
  minLevel: ReadonlyMap<string, number>;
  /** The pins shown at a level, in priority order. With a pin selected it
   *  always shows, and the shown pins whose room it overlaps are left out
   *  (`suppressed`): Google's "required and hides optional". */
  visibleAt(
    level: number,
    selected?: string | null,
  ): { ids: string[]; suppressed: string[] };
};

/** The level for a zoom, held near the current level's edges. */
export function levelFor(zoom: number, current: number | null): number {
  const stepped = Math.floor(zoom / LEVEL_STEP) * LEVEL_STEP;
  const level = Math.max(MIN_LEVEL, Math.min(LEAF_LEVEL, stepped));
  if (current === null) return level;
  const lo = current - LEVEL_HYSTERESIS;
  const hi = current + LEVEL_STEP + LEVEL_HYSTERESIS;
  // The first and last levels have no outer edge.
  if (
    (zoom >= lo || current <= MIN_LEVEL) &&
    (current >= LEAF_LEVEL || zoom < hi)
  )
    return current;
  return level;
}

/** Every level, low to high. */
export function allLevels(): number[] {
  const out: number[] = [];
  for (let l = MIN_LEVEL; l <= LEAF_LEVEL; l += LEVEL_STEP) out.push(l);
  return out;
}

// A pin's room around its anchor, in dp: the pin, and its name below it.
type Room = { half: number; top: number; bottom: number };

/** The room a pin with this name takes (dp, relative to the pin's centre);
 *  an experience's photo card (`card`) is bigger than a pin. */
export function roomFor(title: string, card = false): Room {
  const b = REVEAL_BOX;
  const chars = [...title].length;
  const wide = chars * b.charWidth;
  const width = Math.min(wide, b.maxTitleWidth);
  const lines = Math.min(
    b.maxLines,
    Math.max(1, Math.ceil(wide / b.maxTitleWidth)),
  );
  const half = card ? REVEAL_CARD.half : b.pinHalf;
  const top = card ? REVEAL_CARD.top : b.pinHalf;
  const titleTop = card ? REVEAL_CARD.titleTop : b.titleTop;
  return {
    half: Math.max(half, width / 2) + b.gap,
    top: top + b.gap,
    bottom: chars === 0 ? top + b.gap : titleTop + lines * b.lineHeight + b.gap,
  };
}

// Web mercator, 0..1 on both axes (y down), as Mapbox's tiles.
function mercX(lng: number): number {
  return (lng + 180) / 360;
}
function mercY(lat: number): number {
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  const s = Math.sin((clamped * Math.PI) / 180);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
}

// The world in dp at a zoom: 512 dp per tile, as Mapbox's zoom counts.
const worldSize = (level: number) => 512 * Math.pow(2, level);

/** A point's place on the world at a level, in dp. */
export function projectAt(
  lng: number,
  lat: number,
  level: number,
): { x: number; y: number } {
  const size = worldSize(level);
  return { x: mercX(lng) * size, y: mercY(lat) * size };
}

const CELL = 64;

type Placed = { x: number; y: number; room: Room };

function overlaps(a: Placed, b: Placed): boolean {
  return (
    a.x - a.room.half < b.x + b.room.half &&
    b.x - b.room.half < a.x + a.room.half &&
    a.y - a.room.top < b.y + b.room.bottom &&
    b.y - b.room.top < a.y + a.room.bottom
  );
}

// A uniform grid over one level's screen space.
class Grid {
  private cells = new Map<number, number[]>();
  constructor(private readonly boxes: Placed[]) {}
  private key(cx: number, cy: number) {
    return cx * 4194304 + cy;
  }
  private span(p: Placed) {
    return {
      x0: Math.floor((p.x - p.room.half) / CELL),
      x1: Math.floor((p.x + p.room.half) / CELL),
      y0: Math.floor((p.y - p.room.top) / CELL),
      y1: Math.floor((p.y + p.room.bottom) / CELL),
    };
  }
  /** Adds a box at the end of the list and files it. */
  add(p: Placed) {
    this.boxes.push(p);
    this.insert(this.boxes.length - 1);
  }
  insert(i: number) {
    const s = this.span(this.boxes[i]!);
    for (let cx = s.x0; cx <= s.x1; cx++)
      for (let cy = s.y0; cy <= s.y1; cy++) {
        const k = this.key(cx, cy);
        const list = this.cells.get(k);
        if (list) list.push(i);
        else this.cells.set(k, [i]);
      }
  }
  hits(p: Placed): boolean {
    const s = this.span(p);
    for (let cx = s.x0; cx <= s.x1; cx++)
      for (let cy = s.y0; cy <= s.y1; cy++) {
        const list = this.cells.get(this.key(cx, cy));
        if (!list) continue;
        for (const i of list) if (overlaps(p, this.boxes[i]!)) return true;
      }
    return false;
  }
}

/** Places the pins on every level (pure; see the top of the file). */
export function buildReveal(pins: readonly RevealPin[]): Reveal {
  // Tier, priority, then id: the same input always gives the same map.
  const order = [...pins].sort((a, b) =>
    (a.tier ?? 0) !== (b.tier ?? 0)
      ? (a.tier ?? 0) - (b.tier ?? 0)
      : a.priority !== b.priority
        ? a.priority - b.priority
        : a.id < b.id
          ? -1
          : a.id > b.id
            ? 1
            : 0,
  );
  const mx = order.map((p) => mercX(p.lng));
  const my = order.map((p) => mercY(p.lat));
  const rooms = order.map((p) => roomFor(p.title, p.card));
  const min = new Float64Array(order.length).fill(Infinity);
  // `order` is sorted by tier: each tier is a run [start, end).
  const runs: [number, number][] = [];
  order.forEach((p, i) => {
    const last = runs[runs.length - 1];
    if (last && (order[last[0]]!.tier ?? 0) === (p.tier ?? 0)) last[1] = i + 1;
    else runs.push([i, i + 1]);
  });
  const levels = allLevels().filter((l) => l < LEAF_LEVEL);
  const boxAt = (i: number, level: number): Placed => {
    const size = worldSize(level);
    return { x: mx[i]! * size, y: my[i]! * size, room: rooms[i]! };
  };
  // One tier at a time over every level: an upper tier's pins have all their
  // places before a lower tier looks for room around them.
  for (const [start, end] of runs) {
    // The upper tiers' pins by the level they first show at, each set at its
    // own level's scale: a lower pin must leave room for one that shows only
    // later, or the two would overlap from that level on. (Checked where the
    // upper pin first shows: going up, pins only move apart.)
    const later = new Map<number, Grid>();
    for (let j = 0; j < start; j++) {
      const m = min[j]!;
      if (m === Infinity) continue;
      let g = later.get(m);
      if (!g) {
        g = new Grid([]);
        later.set(m, g);
      }
      g.add(boxAt(j, m));
    }
    const laterLevels = [...later.keys()].sort((a, b) => a - b);
    for (const level of levels) {
      const boxes: Placed[] = [];
      const grid = new Grid(boxes);
      const at = (i: number): Placed => boxAt(i, level);
      // The pins placed below stay; they only move apart going up. Upper
      // tiers' pins count from the level they show at.
      for (let i = 0; i < end; i++) {
        if (min[i]! <= level) {
          boxes.push(at(i));
          grid.insert(boxes.length - 1);
        }
      }
      for (let i = start; i < end; i++) {
        if (min[i] !== Infinity) continue;
        const box = at(i);
        if (grid.hits(box)) continue;
        if (
          laterLevels.some((m) => m > level && later.get(m)!.hits(boxAt(i, m)))
        )
          continue;
        min[i] = level;
        boxes.push(box);
        grid.insert(boxes.length - 1);
      }
    }
  }
  const minLevel = new Map<string, number>();
  order.forEach((p, i) =>
    minLevel.set(p.id, min[i] === Infinity ? LEAF_LEVEL : min[i]!),
  );
  const indexOf = new Map(order.map((p, i) => [p.id, i] as const));

  return {
    minLevel,
    visibleAt(level, selected) {
      const ids: string[] = [];
      const suppressed: string[] = [];
      const sel = selected != null ? indexOf.get(selected) : undefined;
      const size = worldSize(level);
      const selBox =
        sel === undefined
          ? null
          : { x: mx[sel]! * size, y: my[sel]! * size, room: rooms[sel]! };
      order.forEach((p, i) => {
        const shows = i === sel || minLevel.get(p.id)! <= level;
        if (!shows) return;
        if (
          selBox &&
          i !== sel &&
          overlaps(selBox, {
            x: mx[i]! * size,
            y: my[i]! * size,
            room: rooms[i]!,
          })
        ) {
          suppressed.push(p.id);
          return;
        }
        ids.push(p.id);
      });
      return { ids, suppressed };
    },
  };
}

// The last placement, reused while the pins, their order, places and names
// stay the same: a new array of the same items (a render, a GPS re-sort that
// keeps the order) does not place them again.
let last: { sig: string; reveal: Reveal } | null = null;

function signature(pins: readonly RevealPin[]): string {
  let s = "";
  for (const p of pins)
    s += `${p.id}|${p.tier ?? 0}|${p.priority}|${p.lng}|${p.lat}|${p.title}|${p.card ? 1 : 0}\n`;
  return s;
}

/** buildReveal, cached for the same input. */
export function revealFor(pins: readonly RevealPin[]): Reveal {
  const sig = signature(pins);
  if (last && last.sig === sig) return last.reveal;
  const reveal = buildReveal(pins);
  last = { sig, reveal };
  return reveal;
}

/** A level change's fade: the pins first shown above `lo` and up to `hi`
 *  grow in (zooming in) or shrink out (zooming out); the rest stay still.
 *  `moving`: false for the start frame, true once the transition runs. */
export type LevelFade = {
  lo: number;
  hi: number;
  dir: "in" | "out";
  moving: boolean;
};

export function levelFade(from: number, to: number): LevelFade | null {
  if (from === to) return null;
  return {
    lo: Math.min(from, to),
    hi: Math.max(from, to),
    dir: to > from ? "in" : "out",
    moving: false,
  };
}

/** The camera's level, written on every camera change (no render) and read by
 *  the pins, which render only when the level changes.
 *
 *  A camera move made by the app (a pin tap, a pick from the list, Posisjon)
 *  names its zoom first (`aim`): the levels it passes on the way are skipped
 *  and the level changes once, when the camera reaches the one it aims at
 *  (user 2026-11-29: flying in from far out redrew every level on the way). A
 *  touch or the camera coming to rest (`release`) ends the aim. A pinch never
 *  aims, so it keeps a level per step. */
export type LevelStore = {
  get(): number;
  subscribe(listener: () => void): () => void;
  update(zoom: number): void;
  aim(zoom: number): void;
  release(): void;
  /** The camera at rest: the level its zoom gives, no hysteresis. */
  settle(zoom: number): void;
};

export function createLevelStore(zoom: number): LevelStore {
  let level = levelFor(zoom, null);
  let aimed: number | null = null;
  let last = zoom;
  const listeners = new Set<() => void>();
  const set = (next: number) => {
    if (next === level) return;
    level = next;
    listeners.forEach((l) => l());
  };
  const follow = () => {
    if (Number.isFinite(last)) set(levelFor(last, level));
  };
  return {
    get: () => level,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(z) {
      if (!Number.isFinite(z)) return;
      last = z;
      if (aimed !== null) {
        // On the way: hold until the camera is at the aimed level.
        const target = aimed;
        if (levelFor(z, target) !== target) return;
        aimed = null;
        set(target);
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
    // Hysteresis is for a moving camera (no flicker at a boundary). At rest
    // the level is the zoom's own: a flight that skipped a frame past a
    // boundary held the level below, and a camera framed to rest at zoom 12
    // left out the pins that first show at 12 (phone 2026-12-24).
    settle(z) {
      if (!Number.isFinite(z)) return;
      aimed = null;
      last = z;
      set(levelFor(z, null));
    },
  };
}
