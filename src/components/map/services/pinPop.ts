// Pins pop in and out (user 2026-11-28, 0584: "the markers should smoothly
// pop up"; 0588: "when navigating between the map pills only the new markers
// should pop in or out"). A pin that stays in view never moves: a pin the map
// was not showing grows in, a pin that goes shrinks out first.
//
// Mapbox paints a layer as a whole and transitions only a layer's own values
// (a per-feature value snaps), so the moving pins are drawn by twin layers of
// the same clustered source: the main layers leave them out by id, the twins
// draw only them at a size that transitions. A change runs in two steps:
//   out: the shown pins stay; the leaving ones shrink to 0 over EXIT_MS
//        (skipped when nothing leaves);
//   in:  the new pins are drawn; the arriving ones grow from 0 over POP_MS.
// Both steps start from a still frame (POP_DELAY_MS) so the start size
// reaches the map before the transition. Leaving pins stay hidden until the
// "in" step settles: the old data can still be on screen for a moment after
// the swap (Mapbox parses a new shape off the main thread).
//
// The first view grows every pin (all are new) once the style has loaded. A
// set that only re-sorts (a GPS fix) stays still. Clusters do not pop: a
// bubble's count changes with the data and Mapbox cannot animate it, so on a
// switch they swap with the pins, and only fade in on the first view. Reduce
// motion: the set swaps at once.
//
// Since 0605 (user 2026-11-29: the markers "need to instantly update when a
// pill is clicked") the map uses the out/in steps only for the first view:
// MapboxMap swaps any new set at once (as for Reduce motion) once the
// first grow has settled, so a mode pill, a filter or a search swaps the
// pins in one frame.

/** How long arriving pins take to grow in. */
export const POP_MS = 320;
/** How long leaving pins take to shrink out (duration.fast). */
export const EXIT_MS = 150;
/** The start size reaches the map before a step's transition. */
export const POP_DELAY_MS = 40;
/** Slack after a transition before its step ends. */
export const SETTLE_MS = 60;

type Shape = { features: readonly { id?: string | number }[] };

export type PopStep = "idle" | "out" | "in";

export type PinPop<S extends Shape> = {
  /** The shape the map draws. */
  drawn: S;
  /** The newest shape the map was given (drawn once "out" ends). */
  latest: S;
  step: PopStep;
  /** false: the step's start size (out 1, in 0); true: moving to its end. */
  moving: boolean;
  /** Pins growing in ("in"). */
  enter: readonly string[];
  /** Pins shrinking out ("out"), hidden until "in" ends. */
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
    moving: true,
    enter: idsOf(shape),
    leave: [],
  };
}

/** New pins arrive (another mode, a filter, a GPS re-sort). */
export function popNewPins<S extends Shape>(
  s: PinPop<S>,
  shape: S,
  reduced: boolean,
): PinPop<S> {
  if (reduced)
    return {
      drawn: shape,
      latest: shape,
      step: "idle",
      moving: false,
      enter: [],
      leave: [],
    };
  // Leaving pins are shrinking: the swap picks up the newest shape.
  if (s.step === "out") return { ...s, latest: shape };
  const { enter, leave } = pinDiff(idsOf(s.drawn), idsOf(shape));
  // Same pins (a re-sort): drawn at once, a running pop goes on.
  if (enter.length === 0 && leave.length === 0)
    return { ...s, drawn: shape, latest: shape };
  if (leave.length > 0)
    return {
      ...s,
      latest: shape,
      step: "out",
      moving: false,
      enter: [],
      leave,
    };
  return {
    drawn: shape,
    latest: shape,
    step: "in",
    moving: false,
    enter,
    leave: [],
  };
}

/** A step's still frame has reached the map: start its transition. */
export function popMove<S extends Shape>(s: PinPop<S>): PinPop<S> {
  return s.step === "idle" ? s : { ...s, moving: true };
}

/** A step's transition is done: "out" swaps to the newest shape, "in" ends. */
export function popSettle<S extends Shape>(s: PinPop<S>): PinPop<S> {
  if (s.step === "out") {
    const { enter, leave } = pinDiff(idsOf(s.drawn), idsOf(s.latest));
    const now = new Set(idsOf(s.latest));
    // A shrunk pin the newest shape brings back grows in again.
    const back = s.leave.filter((id) => now.has(id));
    return {
      drawn: s.latest,
      latest: s.latest,
      step: "in",
      moving: false,
      enter: [...enter, ...back],
      leave,
    };
  }
  return { ...s, step: "idle", moving: false, enter: [], leave: [] };
}

/** The pins the twin layers draw, and their size and transition length. */
export function popTwin<S extends Shape>(
  s: PinPop<S>,
  ready: boolean,
): { ids: readonly string[]; size: number; duration: number } {
  if (s.step === "out")
    return {
      ids: s.leave,
      size: s.moving ? 0 : 1,
      duration: s.moving ? EXIT_MS : 0,
    };
  if (s.step === "in") {
    const size = ready && s.moving ? 1 : 0;
    return { ids: s.enter, size, duration: size === 1 ? POP_MS : 0 };
  }
  return { ids: [], size: 1, duration: 0 };
}

/** The pins the main layers leave out: the moving ones and the gone ones. */
export function popHidden<S extends Shape>(s: PinPop<S>): readonly string[] {
  return s.step === "idle" ? [] : [...s.enter, ...s.leave];
}

/** A [far, near] pin size scaled by the pop (0 hidden, 1 full). */
export function popSize(
  v: readonly [number, number],
  pop: number,
): [number, number] {
  return [v[0] * pop, v[1] * pop];
}
