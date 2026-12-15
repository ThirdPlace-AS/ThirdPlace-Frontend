import { sessionsFor, type MockExperience } from "@/fixtures";
import { clock, shortSessionLabel } from "@/lib/dates";

// What the map's Live tab means (M5, phone review 2026-12-15): an experience
// whose session is running now or starts within the next few hours, not
// every open experience whatever its day (the tab led with tomorrow 09:00).
// Meetup's «I dag» is today; Luma groups by the hour. The window is a
// display choice for the tab, not a booking or ranking rule.
export const LIVE_SOON_MIN = 180;

export type LiveMoment = { start: Date; end: Date };

/** The session that makes this experience live now, or null. */
export function liveMoment(
  e: MockExperience,
  now: Date = new Date(),
): LiveMoment | null {
  const t = now.getTime();
  // Sessions counted from a moment one session-length ago, so one that
  // started earlier today and is still running counts (sessionsFor starts
  // from the next start after the date it is given), and from now.
  const back = new Date(t - e.durationMin * 60_000);
  const sessions = [...sessionsFor(e, back, 2), ...sessionsFor(e, now, 1)];
  let best: LiveMoment | null = null;
  for (const s of sessions) {
    if (s.end.getTime() <= t) continue;
    if (s.start.getTime() > t + LIVE_SOON_MIN * 60_000) continue;
    if (!best || s.start.getTime() < best.start.getTime())
      best = { start: s.start, end: s.end };
  }
  return best;
}

/** «Pågår til 11:30», «Om 40 min» or «I dag 14:00»: the card and its
 *  screen-reader label say the same. */
export function liveLabel(m: LiveMoment, now: Date = new Date()): string {
  const ms = m.start.getTime() - now.getTime();
  if (ms <= 0) return `Pågår til ${clock(m.end)}`;
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `Om ${min} min`;
  return shortSessionLabel(m.start, now);
}
