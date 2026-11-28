// Pins pop up instead of appearing at once (user 2026-11-28, 0584: "the
// markers should smoothly pop up"). Mapbox draws the pins as layers, so the
// pop is a paint transition over the whole pin set: sizes go to 0 with no
// transition, then back to full over POP_MS, glyphs, titles and clusters
// fading in alongside. It runs on the first view (once the style has loaded,
// so it is seen), on another view (the discovery mode) and when pins the map
// was not showing arrive (a filter or search that adds pins), never for a set
// that only shrinks or re-sorts (a GPS fix re-sorts it), so pins already in
// view do not blink. Cluster splits while zooming are placed by Mapbox per
// tile and are not covered (no per-feature animation for circle layers).

/** How long the pins take to grow in. */
export const POP_MS = 320;
/** The zero-size frame reaches the map before the grow starts. */
export const POP_DELAY_MS = 40;

/** Whether `next` holds a pin that `prev` (the ids last shown) did not;
 *  the first set (no `prev`) always pops. */
export function hasNewPins(
  prev: ReadonlySet<string> | null,
  next: readonly string[],
): boolean {
  if (!prev) return next.length > 0;
  return next.some((id) => !prev.has(id));
}

/** Whether a new pin set pops: another view always, else only new pins. */
export function popsUp(
  prev: ReadonlySet<string> | null,
  next: readonly string[],
  viewChanged: boolean,
): boolean {
  return viewChanged || hasNewPins(prev, next);
}

/** A [far, near] pin size scaled by the pop (0 hidden, 1 full). */
export function popSize(
  v: readonly [number, number],
  pop: number,
): [number, number] {
  return [v[0] * pop, v[1] * pop];
}
