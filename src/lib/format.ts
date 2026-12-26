// Number formatting for display (nb-NO style: decimal comma). Founder
// decision 2026-11-06: ratings and distances read "4,8" and "1,1 km", not
// "4.8". Deterministic on purpose (no Intl dependency on Hermes); the design
// guard keeps `toFixed(` in this file only.

/** 4.8 → "4,8"; digits defaults to 1. */
export function formatDecimal(n: number, digits = 1): string {
  return n.toFixed(digits).replace(".", ",");
}

/** Star rating with one decimal: 4.75 → "4,8". */
export function formatRating(n: number): string {
  return formatDecimal(n, 1);
}

/** Below this many reviews a score says «Ny» instead of stars (user
 *  2026-12-26, D1: «5,0 · 1» claimed more than one review can carry). */
export const NEW_RATING_BELOW = 2;

/** Whether a score is shown: at least NEW_RATING_BELOW reviews. */
export function hasScore(count: number): boolean {
  return count >= NEW_RATING_BELOW;
}

/** The score as shown: «4,5», «Ny» with too few reviews, null with none. */
export function ratingShort(score: number, count: number): string | null {
  if (count <= 0) return null;
  return hasScore(count) ? formatRating(score) : "Ny";
}

/** The score as read aloud: «4,5 av 5», «Ny», null with none. */
export function ratingSpoken(score: number, count: number): string | null {
  if (count <= 0) return null;
  return hasScore(count) ? `${formatRating(score)} av 5` : "Ny";
}

/** A compact tag for a meta line: «★ 4,5», «Ny», null with none. */
export function ratingTag(score: number, count: number): string | null {
  if (count <= 0) return null;
  return hasScore(count) ? `★ ${formatRating(score)}` : "Ny";
}

/** "1 vurdering", "3 vurderinger" (whole-app review 2026-12-19, Detail #5). */
export function reviewCountLabel(n: number): string {
  return `${n} ${n === 1 ? "vurdering" : "vurderinger"}`;
}

/** "1 sted", "4 steder". */
export function placeCountLabel(n: number): string {
  return `${n} ${n === 1 ? "sted" : "steder"}`;
}

/** Threshold label for rating filters: 4 → "4", 4.5 → "4,5". */
export function formatThreshold(n: number): string {
  return Number.isInteger(n) ? String(n) : formatDecimal(n, 1);
}

/** "1 medlem", "34 medlemmer". */
export function membersLabel(n: number): string {
  return n === 1 ? "1 medlem" : `${n} medlemmer`;
}

/** A menu price (minor units plus currency, MASTER_SPEC's venue menus
 *  contract): 5400 → "54 kr", 14950 → "149,50 kr", 109500 → "1 095 kr"
 *  (thousands with a no-break space, so a price never wraps). Only NOK exists
 *  in the fixtures. */
export function formatMoney(m: {
  amountMinor: number;
  currency: "NOK";
}): string {
  const whole = Math.trunc(m.amountMinor / 100);
  const ore = Math.abs(m.amountMinor % 100);
  const NBSP = String.fromCharCode(0xa0);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return ore === 0
    ? `${grouped} kr`
    : `${grouped},${String(ore).padStart(2, "0")} kr`;
}

/** «18.52»: the time a message was sent or a chat made this session
 *  (review 2026-12-19, Chat #14: sends said «Nå» forever). */
export function clockLabel(at: Date = new Date()): string {
  const hh = String(at.getHours()).padStart(2, "0");
  const mm = String(at.getMinutes()).padStart(2, "0");
  return `${hh}.${mm}`;
}
