import { sessionsFor, type MockExperience } from "@/fixtures";
import { addDays, clock, shortSessionLabel } from "@/lib/dates";

const WEEKDAY = ["Søn", "Man", "Tir", "Ons", "Tor", "Fre", "Lør"];

/**
 * When an experience next happens, as a list row says it: the same day word
 * as its page (review 2026-11-18 JR1: the list said "Ons 17:30" while the
 * page said "I dag 17:30"). Today and tomorrow read "I dag 17:30" and
 * "I morgen 09:00" like the page; later this week the short label
 * ("Ons 17:30"); further out the page's dated label ("ons. 26. nov. 09:00").
 */
export function whenLabel(e: MockExperience, now: Date = new Date()): string {
  const start = sessionsFor(e, now, 1)[0]?.start;
  if (!start) return e.when;
  const label = shortSessionLabel(start, now);
  if (label.startsWith("I dag") || label.startsWith("I morgen")) return label;
  const days = (start.getTime() - now.getTime()) / 86_400_000;
  return days < 6 ? `${WEEKDAY[start.getDay()]} ${clock(start)}` : label;
}

/**
 * The session someone went to about `daysAgo` days back: the experience's own
 * weekday and time, on or before that day (emulator walk 2026-12-26: the
 * profile said «Deltok 13. des.», a Sunday, for a Thursday tasting, and
 * Tidligere said only «Tor 19.00»). Both read this one date.
 */
export function pastSessionStart(
  e: MockExperience,
  daysAgo: number,
  now: Date = new Date(),
): Date {
  const target = addDays(now, -daysAgo);
  const next = sessionsFor(e, now, 1)[0]?.start;
  if (!next) return target;
  // Back by the experience's own rhythm, as sessionsFor steps forward: a day
  // for an Arrangement, 28 days for «Månedlig», a week otherwise. A one-off
  // has only its one time: that, if it is far enough back, else the day.
  const isEvent = e.format === "event";
  if (!isEvent && e.repeat === "Gjentas ikke")
    return next.getTime() <= target.getTime() ? next : target;
  const step = isEvent ? 1 : e.repeat === "Månedlig" ? 28 : 7;
  let d = next;
  while (d.getTime() > target.getTime()) d = addDays(d, -step);
  return d;
}

/** «tor. 17. des. 19.00»: a past session as a dated label. */
export function pastSessionLabel(
  e: MockExperience,
  daysAgo: number,
  now: Date = new Date(),
): string {
  return shortSessionLabel(pastSessionStart(e, daysAgo, now), addDays(now, 30));
}
