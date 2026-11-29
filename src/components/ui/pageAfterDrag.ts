// Where a horizontal photo drag lands: the browse card's pager and the photo
// viewer both page on a short drag or a light flick (user 2026-11-29: "Make
// it easier to slide the images"; Android's own paging wanted half the width).

/** A drag past this share of the width turns the page. */
export const PAGE_TURN_SHARE = 0.15;
/** Or a flick at least this fast (px per ms), however short. */
export const PAGE_TURN_SPEED = 0.3;

/** The page a drag lands on: one page on from where it started when it went
 *  far or fast enough that way, else back where it was. */
export function pageAfterDrag(
  start: number,
  dx: number,
  vx: number,
  width: number,
  count: number,
): number {
  const far = Math.abs(dx) >= width * PAGE_TURN_SHARE;
  const fast = Math.abs(vx) >= PAGE_TURN_SPEED;
  // The way it went is the drag's own (a flick's speed only says how hard).
  let page = start;
  if (dx !== 0 && (far || fast)) page = start + (dx > 0 ? 1 : -1);
  return Math.max(0, Math.min(count - 1, page));
}
