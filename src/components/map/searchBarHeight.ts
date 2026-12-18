// The map search bar's height: 48, or the body line at the phone's and the
// app's text size with 8 above and below once that is taller (HIG review
// MAP-12). A set number, never only a minimum: Filtre and the opener fill
// the bar with h-full, and a percentage of a bar without a set height made
// it about twice as tall and hid the mode pills (phone, 2026-12-18, 0858).

/** Body text's line height (tokens: body 16 / 24). */
const BODY_LINE = 24;
const MIN = 48;
/** py-2 above and below the line. */
const PAD = 16;

export function searchBarHeight(textSize: number): number {
  return Math.max(MIN, Math.ceil(BODY_LINE * textSize) + PAD);
}
