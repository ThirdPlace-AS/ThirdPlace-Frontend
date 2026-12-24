// Pins pop in and out (user 2026-11-28, 0584: "the markers should smoothly
// pop up"; 0588: "when navigating between the map pills only the new markers
// should pop in or out"). A pin that stays in view never moves: a pin the map
// was not showing grows in, a pin that goes shrinks out first.
//
// Mapbox paints a layer as a whole and transitions only a layer's own values
// (a per-feature value snaps), so the moving pins are drawn by twin layers of
// the same source: the main layers leave them out by id, the twins
// draw only them at an opacity that transitions. A change runs in two steps:
//   out: the shown pins stay; the leaving ones fade to 0 over EXIT_MS
//        (skipped when nothing leaves);
//   in:  the new pins are drawn; the arriving ones fade in over POP_MS.
// Mapbox can apply two changes sent together a frame apart (0967), so each
// step goes in phases, one change at a time:
//   prep:  the twins, drawing nothing, take the start opacity; the main
//          layers leave the arriving pins out;
//   cover: the twins draw the step's pins, with the transition's length;
//          (in) the new shape is drawn, its arriving pins already left out
//          (sent with the shape, the filter reached the map frames later
//          and the new pins showed whole before they faded in); after an
//          "out" step the in step starts here, its pins left out during it;
//   move:  the opacity moves (out: the main layers let the pins go);
//   hand:  (in) the main layers take the new pins back from the twins.
// Leaving pins stay hidden until the "in" step settles: the old data can
// still be on screen for a moment after the swap (Mapbox parses a new shape
// off the main thread).
//
// The first view grows every pin (all are new) once the style has loaded. A
// set that only re-sorts (a GPS fix) stays still. The pins compared are the
// ones on screen at the zoom level (`shown`, services/pinReveal.ts): a pin the
// new set gives room grows in, one it takes room from shrinks out. A zoom's
// own changes fade in MapboxMap. Reduce motion: the set swaps at once.

/** How long arriving pins take to grow in. */
export const POP_MS = 320;
/** How long leaving pins take to shrink out (duration.fast). */
export const EXIT_MS = 150;
/** The start opacity reaches the map before a step's transition. */
export const POP_DELAY_MS = 40;
/** Slack after a transition before its step ends. */
export const SETTLE_MS = 60;

type Shape = { features: readonly { id?: string | number }[] };

/** The pins of a shape the map shows (default: all of them). */
export type ShownIds<S> = (shape: S) => string[];

export type PopStep = "idle" | "out" | "in";
export type PopPhase = "prep" | "cover" | "move" | "hand";

export type PinPop<S extends Shape> = {
  /** The shape the map draws (the new one from an "in" step's cover). */
  drawn: S;
  /** The newest shape the map was given (drawn once "out" ends). */
  latest: S;
  step: PopStep;
  /** Where the step is (see above); "move" while idle. */
  phase: PopPhase;
  /** Pins growing in ("in"). */
  enter: readonly string[];
  /** Pins shrinking out ("out"), hidden until "in" ends. During "out",
   *  `enter` holds the pins the newest shape will add, left out ahead. */
  leave: readonly string[];
};

export function idsOf(shape: Shape): string[] {
  return shape.features.map((f) => String(f.id));
}

/** The pins `next` adds to `prev`, and the ones it drops. */
export function pinDiff(
  prev: readonly string[],
  next: readonly string[],
): { enter: string[]; leave: string[] } {
  const was = new Set(prev);
  const now = new Set(next);
  return {
    enter: next.filter((id) => !was.has(id)),
    leave: prev.filter((id) => !now.has(id)),
  };
}

/** The first view: every pin grows in (held at 0 until the map is ready). */
export function firstPop<S extends Shape>(shape: S): PinPop<S> {
  return {
    drawn: shape,
    latest: shape,
    step: "in",
    phase: "move",
    enter: idsOf(shape),
    leave: [],
  };
}

/** New pins arrive (another mode, a filter, a GPS re-sort). */
export function popNewPins<S extends Shape>(
  s: PinPop<S>,
  shape: S,
  reduced: boolean,
  shown: ShownIds<S> = idsOf,
): PinPop<S> {
  if (reduced)
    return {
      drawn: shape,
      latest: shape,
      step: "idle",
      phase: "move",
      enter: [],
      leave: [],
    };
  const { enter, leave } = pinDiff(shown(s.drawn), shown(shape));
  // Leaving pins are fading: the swap picks up the newest shape.
  if (s.step === "out") return { ...s, latest: shape, enter };
  // Same pins (a re-sort): drawn at once, a running pop goes on.
  if (enter.length === 0 && leave.length === 0)
    return { ...s, drawn: shape, latest: shape };
  if (leave.length > 0)
    return {
      ...s,
      latest: shape,
      step: "out",
      phase: "prep",
      enter,
      leave,
    };
  return {
    drawn: s.drawn,
    latest: shape,
    step: "in",
    phase: "prep",
    enter,
    leave: [],
  };
}

/** The start opacity has reached the map: the twins draw the step's pins. */
export function popCover<S extends Shape>(s: PinPop<S>): PinPop<S> {
  if (s.step === "idle" || s.phase !== "prep") return s;
  return s.step === "in"
    ? { ...s, phase: "cover", drawn: s.latest }
    : { ...s, phase: "cover" };
}

/** The twins draw the pins: start the step's transition. */
export function popMove<S extends Shape>(s: PinPop<S>): PinPop<S> {
  return s.step === "idle" ? s : { ...s, phase: "move" };
}

/** The arriving pins are in: the main layers take them back. */
export function popHand<S extends Shape>(s: PinPop<S>): PinPop<S> {
  return s.step === "in" && s.phase === "move" ? { ...s, phase: "hand" } : s;
}

/** A step's transition is done: "out" goes on to "in" (which swaps to the
 *  newest shape), "in" ends. */
export function popSettle<S extends Shape>(
  s: PinPop<S>,
  shown: ShownIds<S> = idsOf,
): PinPop<S> {
  if (s.step === "out") {
    const { enter, leave } = pinDiff(shown(s.drawn), shown(s.latest));
    const now = new Set(shown(s.latest));
    // A shrunk pin the newest shape brings back grows in again.
    const back = s.leave.filter((id) => now.has(id));
    // The twins are at 0 already and the arriving pins were left out ahead
    // (popHidden): the new shape is drawn at once.
    return {
      drawn: s.latest,
      latest: s.latest,
      step: "in",
      phase: "cover",
      enter: [...enter, ...back],
      leave,
    };
  }
  return { ...s, step: "idle", phase: "move", enter: [], leave: [] };
}

/** The pins the twin layers draw, and their size and transition length. */
export function popTwin<S extends Shape>(
  s: PinPop<S>,
  ready: boolean,
): { ids: readonly string[]; size: number; duration: number } {
  if (s.step === "idle") return { ids: [], size: 1, duration: 0 };
  const out = s.step === "out";
  if (s.phase === "prep") return { ids: [], size: out ? 1 : 0, duration: 0 };
  const ids = out ? s.leave : s.enter;
  if (s.phase === "cover")
    return { ids, size: out ? 1 : 0, duration: out ? EXIT_MS : POP_MS };
  if (out) return { ids, size: 0, duration: EXIT_MS };
  // The first view holds its pins at 0 until the style has loaded.
  return ready || s.phase === "hand"
    ? { ids, size: 1, duration: POP_MS }
    : { ids, size: 0, duration: 0 };
}

/** The pins the main layers leave out: the moving ones and the gone ones,
 *  each only while the twins draw it alike or it is gone. */
export function popHidden<S extends Shape>(s: PinPop<S>): readonly string[] {
  if (s.step === "idle") return [];
  if (s.step === "out")
    return s.phase === "move" ? [...s.enter, ...s.leave] : s.enter;
  return s.phase === "hand" ? s.leave : [...s.enter, ...s.leave];
}

/** A [far, near] pin size scaled by the pop (0 hidden, 1 full). */
export function popSize(
  v: readonly [number, number],
  pop: number,
): [number, number] {
  return [v[0] * pop, v[1] * pop];
}
