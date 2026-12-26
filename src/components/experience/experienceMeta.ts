// Pure helpers for the experience page (Phase 11 G5, Phase 12 H4): host,
// area and nearby experiences, all derived from MOCK fixture fields.
import {
  areaFor as nearestArea,
  experiences,
  personById,
  sessionsFor,
  type MockExperience,
  type MockPerson,
  type MockPlace,
} from "@/fixtures";
import { addDays, monthShort, timeRange, weekdayShort } from "@/lib/dates";
import { NEARBY_M, distanceMeters } from "@/lib/distance";
import { isFull } from "@/lib/going";

import { experienceKindLabel, placeTypeLabel } from "../map/services/itemType";

/** The fixture person who hosts this experience (`hostId`, never by name).
 *  An Arrangement is hosted by its organiser's contact person. */
export function hostPerson(
  exp: Pick<MockExperience, "hostId">,
): MockPerson | undefined {
  return personById(exp.hostId);
}

/** Name of the nearest named area (Oslo or Akershus) to a coordinate. */
export function areaFor(coord: [number, number]): string {
  return nearestArea(coord).name;
}

/** Small caption for the page top bar: the activity and where ("Klatring ·
 *  Kolsås", a festival "Klatring · Festival · Kolsås"; user 2026-11-09). */
export function experienceCaption(exp: MockExperience): string {
  return `${experienceKindLabel(exp)} · ${areaFor(exp.meetingPoint.coord)}`;
}

/** The same caption for a place: what it is and where ("Bedrift ·
 *  Grünerløkka"; a city space by its own kind, "Klatrefelt · Kolsås",
 *  2026-11-09). The /place page and the map's page sheet both use it. */
export function placeCaption(
  p: Pick<MockPlace, "kind" | "category" | "coord">,
): string {
  return `${placeTypeLabel(p)} · ${areaFor(p.coord)}`;
}

/** Other experiences to suggest, nearest meeting point first, within
 *  NEARBY_M (cancelled ones left out); full ones last, as on the map list,
 *  Søk and Sveip (user 2026-12-26: «Full ones last»; info walk A4). */
export function moreExperiences(exp: MockExperience, n = 6): MockExperience[] {
  const here = exp.meetingPoint.coord;
  return experiences
    .filter((e) => e.id !== exp.id && e.status !== "cancelled")
    .map((e) => ({ e, d: distanceMeters(e.meetingPoint.coord, here) }))
    .filter((x) => x.d <= NEARBY_M)
    .sort((a, b) => Number(isFull(a.e)) - Number(isFull(b.e)) || a.d - b.d)
    .slice(0, n)
    .map((x) => x.e);
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** «I dag» / «I morgen» / «lør. 2. jan.» */
function dayWord(d: Date, now: Date): string {
  if (sameDay(d, now)) return "I dag";
  if (sameDay(d, addDays(now, 1))) return "I morgen";
  return `${weekdayShort(d)} ${d.getDate()}. ${monthShort(d)}`;
}

/**
 * When it is, for the first fact row under the title (info walk B1: the
 * date showed only halfway down; Meetup and Eventbrite put it first).
 * «lør. 2. jan. · 11.00–13.00»; an Arrangement over several days gives its
 * dates, «lør. 2.–søn. 3. jan.», and its daily hours as `hours`. Null when
 * no time is ahead.
 */
export function nextTimeLabel(
  exp: MockExperience,
  now: Date = new Date(),
): { title: string; hours?: string } | null {
  const first = sessionsFor(exp, now, 1)[0];
  if (!first) return null;
  const hours = timeRange(first.start, first.end);
  if (exp.format === "event" && (exp.days ?? 1) > 1) {
    const last = addDays(first.start, (exp.days ?? 1) - 1);
    const sameMonth = last.getMonth() === first.start.getMonth();
    const from = `${weekdayShort(first.start)} ${first.start.getDate()}.${
      sameMonth ? "" : ` ${monthShort(first.start)}`
    }`;
    const to = `${weekdayShort(last)} ${last.getDate()}. ${monthShort(last)}`;
    return { title: `${from}–${to}`, hours: `${hours} hver dag` };
  }
  return { title: `${dayWord(first.start, now)} · ${hours}` };
}
